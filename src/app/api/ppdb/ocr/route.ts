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
 * Privasi: foto TIDAK disimpan di mana pun — diproses di memori lalu buang.
 * Yang tersimpan di database hanya data formulir yang dikirim pengguna.
 *
 * Proteksi (endpoint publik):
 *  - maks 5 MB per foto, hanya JPEG/PNG/WebP;
 *  - rate limit 10 bacaan per jam per IP (model vision berbiaya);
 *  - jawaban model dipaksa JSON ketat — bila gagal, kiriman tetap bisa
 *    lanjut manual (OCR hanya kenyamanan, bukan keharusan).
 */

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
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
  kk: `Kamu petugas input data yang teliti. Foto ini adalah halaman "Kartu Keluarga" (KK) Indonesia.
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
  akta: `Kamu petugas input data yang teliti. Foto ini adalah halaman "Akta Kelahiran" (akta kelahiran / surat kelahiran) Indonesia atas nama seorang anak.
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
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: 'Foto harus JPG, PNG, atau WebP.' }, { status: 422 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    const dataUrl = `data:${file.type};base64,${bytes.toString('base64')}`

    const { default: ZAI } = await import('z-ai-web-dev-sdk')
    const zai = await ZAI.create()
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
        { data: { kind, fields: null, message: 'Dokumen tidak dapat dibaca otomatis. Silakan isi manual.' } },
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

    return NextResponse.json({ data: { kind, fields } }, { status: 200 })
  } catch (error) {
    console.error('[ppdb/ocr] error:', error)
    return NextResponse.json(
      { error: 'Layanan pembacaan dokumen sedang sibuk. Silakan isi manual atau coba lagi.' },
      { status: 502 },
    )
  }
}
