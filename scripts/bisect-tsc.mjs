// Bisect penyebab crash tsc "Parameter symbol already has a cached type"
// di packages/domain dengan mengecualikan satu file kandidat per iterasi.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { execSync } from 'node:child_process'

const ROOT = '/home/z/simadin/packages/domain'
const base = JSON.parse(readFileSync(`${ROOT}/tsconfig.json`, 'utf8'))

const candidates = [
  'src/services/ppdb.ts',
  'src/services/removal.ts',
  'src/services/student-history.ts',
  'src/services/inventory.ts',
  'src/services/staff-accounts.ts',
  'src/services/photos.ts',
  'src/services/report-card.ts',
  'src/services/rollover.ts',
  'src/services/documents-pdf.ts',
  'src/services/student-import.ts',
]

function run(exclude) {
  const cfg = {
    ...base,
    compilerOptions: { ...base.compilerOptions, noEmit: true, skipLibCheck: true },
    include: ['src/**/*.ts'],
    exclude: base.exclude ? [...base.exclude, ...exclude] : exclude,
  }
  writeFileSync(`${ROOT}/tsconfig.bisect.json`, JSON.stringify(cfg))
  let out = ''
  try {
    out = execSync('npx tsc --noEmit -p tsconfig.bisect.json 2>&1', { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  } catch (e) {
    out = String(e.stdout || '') + String(e.stderr || '')
  }
  const crash = /Debug Failure/.test(out)
  return crash
}

console.log('baseline (tanpa exclude):', run([]) ? 'CRASH' : 'tidak crash')
for (const f of candidates) {
  const crash = run([f])
  console.log(`exclude ${f}: ${crash ? 'masih crash' : 'TIDAK CRASH <== pelakunya di sini'}`)
}
try { unlinkSync(`${ROOT}/tsconfig.bisect.json`) } catch {}
