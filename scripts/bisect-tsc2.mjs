// Split-half bisect: temukan himpunan file src/domain minimal yang memicu
// crash tsc "Debug Failure". Sinyal: munculnya 'Debug Failure' di output.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'

const ROOT = '/home/z/simadin/packages/domain'
const base = JSON.parse(readFileSync(`${ROOT}/tsconfig.json`, 'utf8'))
const all = execSync('ls src/*.ts src/**/*.ts', { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map(s => s.trim()).filter(Boolean)

function crashes(files) {
  const cfg = {
    ...base,
    compilerOptions: { ...base['compilerOptions'], noEmit: true, skipLibCheck: true },
    include: files,
  }
  writeFileSync(`${ROOT}/tsconfig.bisect.json`, JSON.stringify(cfg))
  let out = ''
  try {
    out = execSync('npx tsc --noEmit -p tsconfig.bisect.json 2>&1', { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  } catch (e) {
    out = String(e.stdout || '') + String(e.stderr || '')
  }
  return /Debug Failure/.test(out)
}

// semua: pastikan crash
if (!crashes(all)) { console.log('all tidak crash?? stop'); process.exit(1) }
let set = all
while (set.length > 1) {
  const half = [...set].sort().slice(0, Math.ceil(set.length / 2))
  if (crashes(half)) { set = half; console.log('crash di', set.length, 'file') }
  else {
    // cek paruh kedua
    const other = [...set].sort().slice(Math.ceil(set.length / 2))
    if (crashes(other)) { set = other; console.log('crash di', set.length, 'file') }
    else { console.log('crash hanya terjadi pada KOMBINASI paruh'); break }
  }
}
console.log('HIMPUNAN AKHIR:')
console.log(set.join('\n'))
try { unlinkSync(`${ROOT}/tsconfig.bisect.json`) } catch {}
