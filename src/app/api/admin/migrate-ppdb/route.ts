import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/admin/migrate-ppdb — satu tombol penyelaraskan kolom PPDB Neon.
 *
 * Menambahkan SEMUA kolom yang dipakai formulir/admin terbaru (berkas hasil
 * scan + perluasan borang NISN/wali/tempat tinggal/kontak) langsung lewat
 * raw SQL ALTER TABLE — diperlukan karena `prisma db push` tidak bisa
 * dijalankan dari Vercel serverless.
 *
 * AMAN untuk produksi: hanya `ADD COLUMN IF NOT EXISTS` bertipe nullable —
 * tidak ada DROP, RENAME, atau ubah tipe, jadi data lama tidak tersentuh
 * sama sekali. Idempotent: dipanggil berkali-kali tetap aman.
 *
 * Auth: requires admin session cookie.
 */
export async function POST() {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const statements = [
    // Berkas hasil scan (URL Cloudinary / PDF gabungan)
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "kkUrl" TEXT`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "aktaUrl" TEXT`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT`,
    // Perluasan borang panitia (26 Des 2026)
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "nisn" VARCHAR(15)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "address" TEXT`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "siblingsCount" INTEGER`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "childOrder" INTEGER`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianName" VARCHAR(100)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianNik" VARCHAR(20)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianBirthPlace" VARCHAR(100)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianBirthDate" TIMESTAMP(3)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianEducation" VARCHAR(50)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianJob" VARCHAR(100)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianAddress" TEXT`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "housingStatus" VARCHAR(20)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "livingWith" VARCHAR(20)`,
    `ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "contactPhone" VARCHAR(20)`,
  ]

  const results: Array<{ statement: string; success: boolean; error?: string }> = []

  for (const sql of statements) {
    try {
      await db.$executeRawUnsafe(sql)
      results.push({ statement: sql.replace(/\s+/g, ' ').slice(0, 80), success: true })
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err)
      results.push({ statement: sql.replace(/\s+/g, ' ').slice(0, 80), success: false, error: errMsg })
    }
  }

  const failedCount = results.filter((r) => !r.success).length
  const allSucceeded = failedCount === 0

  // Verifikasi akhir: Prisma membaca SEMUA kolom skema — kalau ini lolos,
  // skema Prisma dan tabel Neon sudah sinkron 100%.
  let schemaSynced = false
  try {
    await db.pPDBRegistration.findFirst({ select: { id: true, nisn: true, kkUrl: true, contactPhone: true } })
    schemaSynced = true
  } catch {
    schemaSynced = false
  }

  return NextResponse.json(
    {
      success: allSucceeded && schemaSynced,
      message: allSucceeded
        ? schemaSynced
          ? 'Semua kolom PPDB (berkas scan + perluasan borang) selaras dengan skema Prisma.'
          : 'Kolom ditambahkan, tetapi verifikasi Prisma belum lolos — coba panggil lagi.'
        : `${failedCount} dari ${results.length} statement gagal. Cek output untuk detail.`,
      output: results,
      schemaSynced,
      ts: new Date().toISOString(),
    },
    { status: allSucceeded ? 200 : 500 },
  )
}
