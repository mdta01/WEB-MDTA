import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/ppdb/ocr — pembacaan otomatis (OCR) dokumen KK / Akta Kelahiran.
 *
 * Dipakai formulir PPDB madinmu.my.id: pendaftar memotret dokumen, hasil
 * foto dikirim ke sini, model vision membaca teksnya, dan kolom formulir
 * terisi otomatis (pendaftar tetap memeriksa & mengoreksi).
 *
 * Dua lingkungan, satu kontrak:
 *  - hosting dengan akses model vision (sandbox/dev): foto dibaca model,
 *    hasil JSON ketat dipetakan ke kolom formulir;
 *  - hosting publik tanpa akses model (Vercel): jawaban tetap 200 dengan
 *    `available: false` — formulir lalu memutar pembacaan ke peramban
 *    (Tesseract, lihat `src/lib/ocr-client.ts`). Tidak pernah ada 500 yang
 *    membuat pendaftar menyangka pendaftarannya gagal.
 *
 * Privasi: foto TIDAK disimpan di mana pun — diproses di memori lalu buang.
 * Yang tersimpan di database hanya data formulir yang dikirim pengguna.
 *
 * Proteksi (endpoint publik):
 *  - maks 5 MB per foto, hanya JPEG/PNG/WebP (tipe kosong dikenali dari isi);
 *  - rate limit 10 bacaan per jam per IP (model vision berbiaya);
 *  - jawaban model dipaksa JSON ketat — bila gagal, kiriman tetap bisa
 *    lanjut manual (OCR hanya kenyamanan, bukan keharusan).
 */

const MAX_BYTES = 5 * 1024 * 1024
const OCR_RATE_LIMIT = 10
const OCR_WINDOW_MS = 60 * 60 * 1000

const ocrHits = new Map<string, { count: number; resetAt: number }>()

function ocrRateLimited(ip: string, now = Date.now()): boolean {
  if (ocrHits.size > 512) {
    for (const [key, value] of ocrHits) if (value.resetAt <= now) ocrHits.delete(key)
  }
  const entry = ocrHits.get(ip)
  if (!entry || entry.resetAt <= now) {
    ocrHits.set(ip, { count: 1, resetAt: now + OCR_WINDOW_MS })
    return false
  }
  entry.count += 1
  return entry.count > OCR_RATE_LIMIT
}

/** Tipe gambar dari isi berkas — peramban HP kadang mengirim tipe kosong. */
function sniffImageMime(bytes: Uint8Array, fallback: string): string | null {
  if (bytes.length < 12) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  ) {
    return 'image/png'
  }
  const ascii = Array.from(bytes.slice(0, 12), (b) => String.fromCharCode(b)).join('')
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp'
  if (ascii.startsWith('%PDF')) return 'application/pdf' // pendaftar salah lampir — ditolak di bawah.
  return /image\/(jpeg|png|webp)/.test(fallback) ? fallback : null
}

/** JSON ketat dari jawaban model — buang pagar markdown bila ada. */
function extractJson(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json/gi, '```').trim()
  const fenced = cleaned.match(/```([\s\S]*?)```/)
  const candidate = (fenced ? fenced[1] : cleaned).trim()
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1))
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function str(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length ? trimmed : null
}

/** Normalkan tanggal dari berbagai format cetak dokumen ke YYYY-MM-DD. */
function normalizeDate(value: unknown): string | null {
  const raw = str(value)
  if (!raw) return null
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = raw.match(/^(\d{1,2})[-/\s.](\d{1,2})[-/\s.](\d{4})$/)
  if (dmy) {
    const day = dmy[1].padStart(2, '0')
    const month = dmy[2].padStart(2, '0')
    return `${dmy[3]}-${month}-${day}`
  }
  const monthNames: Record<string, string> = {
    JANUARI: '01', FEBRUARI: '02', PEBRUARI: '02', MARET: '03', APRIL: '04',
    MEI: '05', JUNI: '06', JULI: '07', AGUSTUS: '08', SEPTEMBER: '09',
    OKTOBER: '10', NOVEMBER: '11', DESEMBER: '12',
  }
  const named = raw.match(/^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/)
  if (named) {
    const month = monthNames[named[2].toUpperCase()]
    if (month) return `${named[3]}-${month}-${named[1].padStart(2, '0')}`
  }
  const parsed = new Date(raw)
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10)
  }
  return null
}

function digits(value: unknown, max = 20): string | null {
  const raw = str(value)
  if (!raw) return null
  const only = raw.replace(/\D/g, '')
  return only.length ? only.slice(0, max) : null
}

type OcrKind = 'kk' | 'akta'

const PROMPTS: Record<OcrKind, string> = {
  kk: `Kamu petugas input data yang teliti. Foto ini adalah halaman "Kartu Keluarga" (KK) Indonesia. Foto mungkin miring, kurang terang, atau diambil dari atas — bacalah sebaik mungkin.
Baca teks pada foto dan kembalikan HANYA JSON valid (tanpa penjelasan) dengan bentuk:
{
  "nomorKk": "16 digit nomor kartu keluarga, atau null",
  "alamat": "alamat lengkap keluarga di kartu (Jalan..., RT/RW, Desa/Kelurahan, Kecamatan, Kabupaten), atau null",
  "kepalaKeluarga": {"nama": "string atau null", "nik": "16 digit atau null"},
  "istri": {"nama": "string atau null", "nik": "16 digit atau null"}
}
Aturan:
- Gunakan null untuk nilai yang tidak terbaca atau tidak ada. Jangan mengarang.
- Salin nama persis seperti tertulis (huruf kapital diperbolehkan).
- "istri" adalah pasangan kepala keluarga (biasanya bertanda hubungan "ISTRI").
- Nomor KK biasanya di bawah judul, 16 digit.`,
  akta: `Kamu petugas input data yang teliti. Foto ini adalah halaman "Akta Kelahiran" (akta kelahiran / surat kelahiran) Indonesia atas nama seorang anak. Foto mungkin miring, kurang terang, atau diambil dari atas — bacalah sebaik mungkin.
Baca teks pada foto dan kembalikan HANYA JSON valid (tanpa penjelasan) dengan bentuk:
{
  "namaAnak": "nama lengkap anak, atau null",
  "nikAnak": "16 digit NIK anak bila tercantum, atau null",
  "tempatLahir": "kota/kabupaten tempat kelahiran anak, atau null",
  "tanggalLahir": "tanggal lahir anak, atau null",
  "jenisKelamin": "LAKI-LAKI | PEREMPUAN | null",
  "namaAyah": "nama lengkap ayah, atau null",
  "namaIbu": "nama lengkap ibu, atau null",
  "nomorAkta": "nomor akta kelahiran, atau null"
}
Aturan:
- Gunakan null untuk nilai yang tidak terbaca atau tidak ada. Jangan mengarang.
- tanggalLahir kembalikan apa adanya sesuai tertulis (mis. "12 Mei 2019" atau "12-05-2019").
- Nama anak biasanya setelah kata "nama" / "NAMA LENGKAP"; jangan tertukar dengan nama orang tua.`,
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('cf-connecting-ip') ??
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      'lokal'
    if (ocrRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan pembacaan dokumen. Coba lagi dalam satu jam.' },
        { status: 429 },
      )
    }

    const form = await request.formData().catch(() => null)
    if (!form) {
      return NextResponse.json({ error: 'Kiriman tidak terbaca.' }, { status: 422 })
    }

    const kindRaw = form.get('kind')
    const kind: OcrKind = kindRaw === 'akta' ? 'akta' : 'kk'
    const file = form.get('file')
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Foto dokumen tidak dikirim.' }, { status: 422 })
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Ukuran foto maksimal 5 MB.' }, { status: 422 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    // Tipe dari isi berkas lebih jujur daripada klaim peramban.
    const mime = sniffImageMime(new Uint8Array(bytes), file.type)
    if (!mime || mime === 'application/pdf') {
      return NextResponse.json(
        { error: 'Foto harus JPG, PNG, atau WebP (isi berkas tidak dikenali sebagai foto).' },
        { status: 422 },
      )
    }

    /** Vision hanya tersedia bila konfigurasi model ada di lingkungan ini. */
    let zai: Awaited<ReturnType<(typeof import('z-ai-web-dev-sdk'))['default']['create']>> | null = null
    try {
      const { default: ZAI } = await import('z-ai-web-dev-sdk')
      zai = await ZAI.create()
    } catch {
      // Hosting publik tanpa konfigurasi model — bukan galat: formulir akan
      // membaca dokumen di peramban (ocr-client.ts). Jawab rapi, bukan 500.
      return NextResponse.json(
        {
          data: {
            kind,
            fields: null,
            available: false,
            message: 'Pembacaan lanjut di perangkat Anda…',
          },
        },
        { status: 200 },
      )
    }

    const dataUrl = `data:${mime};base64,${bytes.toString('base64')}`
    const response = await zai.chat.completions.createVision({
      model: 'glm-4.5v',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: PROMPTS[kind] },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
      thinking: { type: 'disabled' },
    })

    const content: string =
      (response as { choices?: { message?: { content?: unknown } }[] })
        ?.choices?.[0]?.message?.content?.toString() ?? ''

    const parsed = extractJson(content)
    if (!parsed) {
      // OCR gagal membaca — formulir tetap bisa diisi manual.
      return NextResponse.json(
        { data: { kind, fields: null, available: true, message: 'Dokumen tidak dapat dibaca otomatis. Silakan isi manual.' } },
        { status: 200 },
      )
    }

    // Petakan hasil bacaan ke nama kolom formulir — pendaftar tetap bisa
    // mengoreksi sebelum mengirim.
    const fields =
      kind === 'kk'
        ? {
            nokk: digits(parsed.nomorKk, 16),
            address: str(parsed.alamat),
            fatherName: str((parsed.kepalaKeluarga as Record<string, unknown> | undefined)?.nama),
            fatherNik: digits((parsed.kepalaKeluarga as Record<string, unknown> | undefined)?.nik, 16),
            motherName: str((parsed.istri as Record<string, unknown> | undefined)?.nama),
            motherNik: digits((parsed.istri as Record<string, unknown> | undefined)?.nik, 16),
          }
        : {
            name: str(parsed.namaAnak),
            nik: digits(parsed.nikAnak, 16),
            birthPlace: str(parsed.tempatLahir),
            birthDate: normalizeDate(parsed.tanggalLahir),
            gender:
              str(parsed.jenisKelamin)?.toUpperCase().startsWith('L')
                ? 'laki-laki'
                : str(parsed.jenisKelamin)?.toUpperCase().startsWith('PEREM')
                  ? 'perempuan'
                  : null,
            fatherName: str(parsed.namaAyah),
            motherName: str(parsed.namaIbu),
          }

    return NextResponse.json({ data: { kind, fields, available: true } }, { status: 200 })
  } catch (error) {
    console.error('[ppdb/ocr] error:', error)
    return NextResponse.json(
      { data: { kind: null, fields: null, available: false, message: 'Pembacaan lanjut di perangkat Anda…' } },
      { status: 200 },
    )
  }
}
