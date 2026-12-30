import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * POST /api/ppdb
 *
 * Public endpoint for submitting PPDB (student registration) form.
 * No auth required — anyone can submit.
 *
 * Tahan banting (pelajaran dari "server error" saat konfirmasi):
 *  1. Semua teks dipotong sesuai lebar kolom VARCHAR — kiriman panjang
 *     tidak pernah menabrak "value too long" yang berujung 500.
 *  2. Tanggal di luar rentang wajar ditolak 400 dengan kalimat ramah, bukan
 *     error Prisma mentah.
 *  3. Pembuatan baris berjenjang: bila database produksi belum punya kolom
 *     perluasan (NISN/wali/tempat tinggal) atau kolom berkas (kkUrl dst.),
 *     kiriman tetap disimpan dengan kolom yang ada — data inti tidak pernah
 *     gagal tersimpan hanya karena skema kolom belum di-upgrade. Pesan
 *     peringatan muncul di log server agar admin tahu harus menjalankan
 *     /api/admin/migrate-ppdb.
 */

/** Batas lebar kolom sesuai prisma/schema.prisma (VARCHAR). */
const LIMITS = {
  name: 100,
  nik: 20,
  nisn: 15,
  nokk: 20,
  birthPlace: 100,
  gender: 15,
  previousSchool: 255,
  schoolClass: 20,
  fatherName: 100,
  fatherStatus: 15,
  fatherNik: 20,
  fatherBirthPlace: 100,
  fatherEducation: 50,
  fatherJob: 100,
  fatherPhone: 20,
  motherName: 100,
  motherStatus: 15,
  motherNik: 20,
  motherBirthPlace: 100,
  motherEducation: 50,
  motherJob: 100,
  motherPhone: 20,
  guardianName: 100,
  guardianNik: 20,
  guardianBirthPlace: 100,
  guardianEducation: 50,
  guardianJob: 100,
  housingStatus: 20,
  livingWith: 20,
  contactPhone: 20,
  parentName: 100,
  parentPhone: 20,
} as const

/** Potong string mentah menjadi null bila kosong — aman untuk semua kolom. */
function text(body: Record<string, unknown>, key: keyof typeof LIMITS): string | null {
  const raw = body[key]
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  return trimmed.slice(0, LIMITS[key])
}

function digits(body: Record<string, unknown>, key: 'nik' | 'nisn' | 'nokk' | 'fatherNik' | 'motherNik' | 'guardianNik', max: number): string | null {
  const raw = text(body, key)
  return raw ? raw.replace(/\D/g, '').slice(0, max) || null : null
}

/** Tanggal dari isian YYYY-MM-DD (atau ekuivalen) — null bila tidak sah. */
function parseDate(val: string | undefined | null): Date | null {
  if (!val) return null
  const d = new Date(val)
  return isNaN(d.getTime()) ? null : d
}

function intOrNull(value: unknown, min: number, fallbackMax = 30): number | null {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || !Number.isFinite(n)) return null
  const int = Math.floor(n)
  if (int < min || int > fallbackMax) return null
  return int
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) {
      return NextResponse.json({ error: 'Kiriman tidak terbaca. Silakan coba lagi.' }, { status: 422 })
    }

    // Required fields: name, birthPlace, birthDate
    const name = text(body, 'name')
    const birthPlace = text(body, 'birthPlace')
    if (!name || !birthPlace) {
      return NextResponse.json(
        { error: 'Nama dan tempat lahir harus diisi' },
        { status: 400 }
      )
    }
    const birthDate = parseDate(typeof body.birthDate === 'string' ? body.birthDate : null)
    if (!birthDate) {
      return NextResponse.json(
        { error: 'Tanggal lahir tidak valid. Silakan pilih tanggal lahir pada formulir.' },
        { status: 400 }
      )
    }
    if (birthDate.getTime() > Date.now()) {
      return NextResponse.json(
        { error: 'Tanggal lahir tidak boleh di masa depan.' },
        { status: 400 }
      )
    }

    /** Kolom inti — ada sejak tabel pertama kali dibuat. */
    const baseData = {
      name,
      nik: digits(body, 'nik', 20),
      nokk: digits(body, 'nokk', 20),
      birthPlace,
      birthDate,
      gender: text(body, 'gender'),
      // B. Asal Sekolah
      previousSchool: text(body, 'previousSchool'),
      schoolClass: text(body, 'schoolClass'),
      schoolAddress: typeof body.schoolAddress === 'string' ? body.schoolAddress.trim().slice(0, 5000) || null : null,
      // C. Data Ayah
      fatherName: text(body, 'fatherName'),
      fatherStatus: text(body, 'fatherStatus'),
      fatherNik: digits(body, 'fatherNik', 20),
      fatherBirthPlace: text(body, 'fatherBirthPlace'),
      fatherBirthDate: parseDate(typeof body.fatherBirthDate === 'string' ? body.fatherBirthDate : null),
      fatherEducation: text(body, 'fatherEducation'),
      fatherJob: text(body, 'fatherJob'),
      fatherAddress: typeof body.fatherAddress === 'string' ? body.fatherAddress.trim().slice(0, 5000) || null : null,
      fatherPhone: text(body, 'fatherPhone'),
      // D. Data Ibu
      motherName: text(body, 'motherName'),
      motherStatus: text(body, 'motherStatus'),
      motherNik: digits(body, 'motherNik', 20),
      motherBirthPlace: text(body, 'motherBirthPlace'),
      motherBirthDate: parseDate(typeof body.motherBirthDate === 'string' ? body.motherBirthDate : null),
      motherEducation: text(body, 'motherEducation'),
      motherJob: text(body, 'motherJob'),
      motherAddress: typeof body.motherAddress === 'string' ? body.motherAddress.trim().slice(0, 5000) || null : null,
      motherPhone: text(body, 'motherPhone'),
      // Legacy (backward compat — map father phone/name to parent fields)
      parentName: text(body, 'fatherName') ?? text(body, 'motherName'),
      parentPhone: text(body, 'contactPhone') ?? text(body, 'fatherPhone') ?? text(body, 'motherPhone'),
      address: typeof body.address === 'string' ? body.address.trim().slice(0, 5000) || null : null,
    }

    /** Kolom perluasan borang (26 Des 2026) — boleh belum ada di DB. */
    const expandedData = {
      nisn: digits(body, 'nisn', 15),
      siblingsCount: intOrNull(body.siblingsCount, 0),
      childOrder: intOrNull(body.childOrder, 1),
      guardianName: text(body, 'guardianName'),
      guardianNik: digits(body, 'guardianNik', 20),
      guardianBirthPlace: text(body, 'guardianBirthPlace'),
      guardianBirthDate: parseDate(typeof body.guardianBirthDate === 'string' ? body.guardianBirthDate : null),
      guardianEducation: text(body, 'guardianEducation'),
      guardianJob: text(body, 'guardianJob'),
      guardianAddress: typeof body.guardianAddress === 'string' ? body.guardianAddress.trim().slice(0, 5000) || null : null,
      housingStatus: text(body, 'housingStatus'),
      livingWith: text(body, 'livingWith'),
      contactPhone: text(body, 'contactPhone'),
    }

    /** Berkas hasil scan (URL Cloudinary / PDF) — boleh belum ada di DB. */
    const fileData = {
      kkUrl: typeof body.kkUrl === 'string' && body.kkUrl ? body.kkUrl.slice(0, 500) : null,
      aktaUrl: typeof body.aktaUrl === 'string' && body.aktaUrl ? body.aktaUrl.slice(0, 500) : null,
      fotoUrl: typeof body.fotoUrl === 'string' && body.fotoUrl ? body.fotoUrl.slice(0, 500) : null,
    }

    /** Galat yang menunjukkan kolom belum ada — pantik ke tingkat berikutnya. */
    const isColumnError = (error: unknown): boolean => {
      const message = error instanceof Error ? error.message : String(error)
      return (
        message.includes('column') ||
        message.includes('does not exist') ||
        message.includes('Unknown arg') ||
        message.includes('Invalid `prisma') && /nisn|siblingsCount|childOrder|guardian|housingStatus|livingWith|contactPhone|kkUrl|aktaUrl|fotoUrl/.test(message)
      )
    }

    let registration
    try {
      // Tingkat 1: lengkap (int + perluasan + berkas).
      registration = await db.pPDBRegistration.create({
        data: { ...baseData, ...expandedData, ...fileData },
      })
    } catch (firstError) {
      if (!isColumnError(firstError)) {
        console.error('PPDB registration create error:', firstError)
        return NextResponse.json(
          { error: 'Terjadi kesalahan server saat menyimpan. Silakan coba lagi atau hubungi panitia.' },
          { status: 500 }
        )
      }
      console.warn('PPDB: kolom berkas/perluasan belum lengkap — mencoba tingkat berikutnya. Jalankan /api/admin/migrate-ppdb.')
      try {
        // Tingkat 2: tanpa URL berkas.
        registration = await db.pPDBRegistration.create({
          data: { ...baseData, ...expandedData },
        })
      } catch (secondError) {
        if (!isColumnError(secondError)) {
          console.error('PPDB registration create error (level 2):', secondError)
          return NextResponse.json(
            { error: 'Terjadi kesalahan server saat menyimpan. Silakan coba lagi atau hubungi panitia.' },
            { status: 500 }
          )
        }
        console.warn('PPDB: kolom perluasan juga belum ada — menyimpan data inti saja. WAJIB jalankan /api/admin/migrate-ppdb.')
        // Tingkat 3: data inti saja — kiriman tetap sah untuk panitia.
        // Pelajaran 30 Des 2026: tingkat ini dulu TIDAK dibungkus try sendiri,
        // sehingga kegagalan kolom dasar (mis. `address` belum ada) jatuh ke
        // catch umum dan pendaftar hanya melihat "Terjadi kesalahan server"
        // tanpa jejak di log yang jelas. Kini dibungkus — pesan ramah + log.
        try {
          registration = await db.pPDBRegistration.create({ data: baseData })
        } catch (thirdError) {
          console.error('PPDB registration create error (level 3, kolom inti):', thirdError)
          return NextResponse.json(
            { error: 'Terjadi kesalahan server saat menyimpan. Silakan coba lagi atau hubungi panitia.' },
            { status: 500 }
          )
        }
      }
    }

    return NextResponse.json(registration, { status: 201 })
  } catch (error) {
    console.error('PPDB registration create error (luar):', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    )
  }
}
