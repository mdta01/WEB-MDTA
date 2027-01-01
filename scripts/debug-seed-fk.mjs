import { readFileSync } from 'node:fs'
import { Miniflare } from '/home/z/simadin/node_modules/miniflare/dist/src/index.js'

const MIGRATION_NAMES = [
  '0001_init.sql', '0002_file_blobs.sql', '0003_push_notifications.sql', '0004_billing.sql',
  '0005_schedule_versions.sql', '0006_guardian_accounts.sql', '0007_staff_accounts.sql',
  '0008_materials.sql', '0009_absence_requests.sql', '0010_ppdb.sql', '0011_ppdb_perluasan.sql',
  '0012_ppdb_activation.sql', '0013_push_outbox.sql', '0014_activation_guard.sql',
  '0015_temp_password_expiry.sql', '0016_user_roles.sql', '0017_invoice_unique.sql',
  '0018_performance_indexes.sql', '0019_audit_retensi.sql', '0020_penjaga_nilai_uang_skor.sql',
]

function splitStatements(sql) {
  const cleaned = sql.replace(/\/\*[\s\S]*?\*\//g, '')
  const statements = []
  let buffer = []
  let insideTrigger = false
  for (const rawLine of cleaned.split('\n')) {
    const line = rawLine.replace(/--.*$/, '')
    const trimmed = line.trim()
    if (!trimmed) continue
    if (/^PRAGMA\b/i.test(trimmed) && !/^PRAGMA\s+(foreign_keys|defer_foreign_keys)/i.test(trimmed)) continue
    buffer.push(line)
    if (/^CREATE\s+TRIGGER/i.test(trimmed)) insideTrigger = true
    if (insideTrigger) {
      if (/^END;?$/i.test(trimmed)) {
        insideTrigger = false
        statements.push(buffer.join('\n').trim())
        buffer = []
      }
      continue
    }
    if (trimmed.endsWith(';')) {
      statements.push(buffer.join('\n').trim())
      buffer = []
    }
  }
  if (buffer.join('\n').trim()) statements.push(buffer.join('\n').trim())
  return statements.filter(Boolean)
}

const mf = new Miniflare({
  modules: true,
  script: 'export default { async fetch() { return new Response("ok") } }',
  d1Databases: ['DB'],
})
const d1 = await mf.getD1Database('DB')

for (const name of MIGRATION_NAMES) {
  const sql = readFileSync(`/home/z/simadin/db/migrations/${name}`, 'utf8')
  for (const statement of splitStatements(sql)) await d1.prepare(statement).run()
}
console.log('migrasi: ok')

const seedSql = readFileSync('/home/z/simadin/apps/api/seed.sql', 'utf8')
const statements = splitStatements(seedSql)
console.log(`seed statements: ${statements.length}`)

async function runSeedOnce(label) {
  for (let i = 0; i < statements.length; i++) {
    try {
      await d1.prepare(statements[i]).run()
    } catch (error) {
      console.error(`[${label}] GAGAL di pernyataan #${i}:`)
      console.error(statements[i].slice(0, 300))
      console.error(error.message)
      return false
    }
  }
  console.log(`[${label}] ok`)
  return true
}

const first = await runSeedOnce('jalan-1')
if (first) {
  await runSeedOnce('jalan-2')
}
await mf.dispose()
