#!/usr/bin/env node
/**
 * Ekspor PPDB dari Neon (madinmu.my.id) ke JSON — dijalankan SEKALI.
 *
 * Pemakaian (kredensial Neon ada di Vercel → Project → Settings → Env):
 *   DATABASE_URL="postgresql://user:pass@ep-xxx/neondb" node scripts/export-ppdb-neon.mjs
 *   → menghasilkan ppdb-export.json di root repo ini (--out untuk nama lain).
 *
 * JSON itu kemudian diimpor ke D1 SIMADIN lewat
 * scripts/ppdb-import.mjs di repo simadin. Tidak ada data yang diubah —
 * hanya SELECT (baca-saja); PPDB lama di madinmu tetap utuh sampai Anda
 * yakin migrasinya berhasil.
 *
 * Kenapa tidak pakai Prisma: klien Prisma di repo ini bisa saja sedang
 * ter-generate untuk SQLite (jalankan `bun run db:local`) sehingga nyambung
 * ke Neon gagal dengan pesan yang menyesatkan. Driver
 * @neondatabase/serverless bicara SQL lewat HTTP ke Neon langsung — tanpa
 * generate, tanpa file schema, cukup kredensial. Kuerinya murni SELECT.
 */
import { writeFileSync } from 'node:fs'

const outIndex = process.argv.indexOf('--out')
const outputFile = outIndex >= 0 ? process.argv[outIndex + 1] : 'ppdb-export.json'

const url = process.env.DATABASE_URL ?? ''
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.error('DATABASE_URL wajib berupa connection string Neon (postgresql://...).')
  console.error('Ambil dari Vercel → Project → Settings → Environment Variables.')
  process.exit(1)
}

let host = '(tidak diketahui)'
try {
  host = new URL(url).host
} catch {
  /* biarkan default */
}

const { neon } = await import('@neondatabase/serverless')
const sql = neon(url)

try {
  console.log(`Menyambung ke Neon (${host}) — hanya SELECT, data tidak diubah…`)

  const registrations = await sql`SELECT * FROM "PPDBRegistration" ORDER BY "createdAt" ASC`
  const schedules = await sql`SELECT * FROM "PPDBSchedule" ORDER BY "order" ASC`

  /* Ringkasan supaya operator bisa sanity-check sebelum lanjut impor. */
  const byStatus = {}
  for (const row of registrations) {
    const key = String(row.status ?? '(kosong)')
    byStatus[key] = (byStatus[key] ?? 0) + 1
  }
  const withFiles = registrations.filter((r) => r.kkUrl || r.aktaUrl || r.fotoUrl).length
  const first = registrations[0]?.createdAt ?? '-'
  const last = registrations.at(-1)?.createdAt ?? '-'

  console.log('')
  console.log(`Pendaftaran : ${registrations.length}`)
  for (const [status, n] of Object.entries(byStatus).sort()) {
    console.log(`  - ${status}: ${n}`)
  }
  console.log(`  - punya berkas (KK/akta/foto): ${withFiles}`)
  console.log(`  - rentang masuk: ${first} … ${last}`)
  console.log(`Jadwal      : ${schedules.length}`)

  writeFileSync(
    outputFile,
    JSON.stringify({ exportedAt: new Date().toISOString(), registrations, schedules }, null, 2),
    'utf8',
  )
  console.log('')
  console.log(`Ekspor selesai → ${outputFile}`)
  console.log('Langkah berikutnya (di repo simadin):')
  console.log(`  node scripts/ppdb-import.mjs ${outputFile} --out ppdb-import.sql`)
  console.log('  # staging :')
  console.log('  cd apps/api && CLOUDFLARE_API_TOKEN=… npx wrangler d1 execute simadin-db-staging --remote -c wrangler.staging.toml --file=../ppdb-import.sql')
  console.log('  # produksi (setelah staging tervalidasi):')
  console.log('  cd apps/api && CLOUDFLARE_API_TOKEN=… npx wrangler d1 execute simadin-db --remote --file=../ppdb-import.sql')
} catch (err) {
  console.error('Ekspor gagal:', err?.message ?? err)
  console.error('Periksa kembali DATABASE_URL — harus connection string Neon yang aktif dan bisa diakses.')
  process.exit(1)
}
