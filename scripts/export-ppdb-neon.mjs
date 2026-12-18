#!/usr/bin/env node
/**
 * Ekspor PPDB dari Neon (madinmu.my.id) ke JSON — dijalankan SEKALI.
 *
 * Pemakaian (kredensial Neon ada di Vercel → Project → Settings → Env):
 *   DATABASE_URL="postgresql://user:pass@ep-xxx/neondb" node scripts/export-ppdb-neon.mjs
 *   → menghasilkan ppdb-export.json di root repo ini.
 *
 * JSON itu kemudian diimpor ke D1 SIMADIN lewat
 * scripts/ppdb-import.mjs di repo simadin. Tidak ada data yang diubah —
 * baca-saja; PPDB lama di madinmu tetap utuh sampai Anda yakin migrasinya
 * berhasil.
 */
import { writeFileSync } from 'node:fs'

const url = process.env.DATABASE_URL ?? ''
if (!url.startsWith('postgresql://')) {
  console.error('DATABASE_URL wajib berupa connection string Neon (postgresql://...).')
  console.error('Ambil dari Vercel → Project → Settings → Environment Variables.')
  process.exit(1)
}

const { PrismaClient } = await import('@prisma/client')
const db = new PrismaClient({
  datasources: { db: { url } },
})

try {
  const [registrations, schedules] = await Promise.all([
    db.pPDBRegistration.findMany({ orderBy: { createdAt: 'asc' } }),
    db.pPDBSchedule.findMany({ orderBy: { order: 'asc' } }),
  ])
  writeFileSync(
    'ppdb-export.json',
    JSON.stringify({ exportedAt: new Date().toISOString(), registrations, schedules }, null, 2),
    'utf8',
  )
  console.log(`Ekspor selesai: ${registrations.length} pendaftaran, ${schedules.length} jadwal → ppdb-export.json`)
  console.log('Langkah berikutnya (di repo simadin):')
  console.log('  node scripts/ppdb-import.mjs ppdb-export.json --out ppdb-import.sql')
  console.log('  cd apps/api && npx wrangler d1 execute simadin-db --remote --file=../ppdb-import.sql')
} finally {
  await db.$disconnect()
}
