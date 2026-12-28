#!/usr/bin/env bash
# Probe read-only produksi: login admin, beberapa SELECT via /api/sql,
# dan kecocokan bundel Pages staging vs produksi. Tidak ada tulisan data.
set -euo pipefail
API="https://simadin-api.mdtamiftahululum001.workers.dev"

echo "== health =="
curl -s "$API/api/health"; echo

echo "== app-version (identitas) =="
curl -s "$API/api/app-version" | python3 -c "import json,sys; d=json.load(sys.stdin)['data']; print(d['latest'], '|', d['institution'].get('name') or '(nama belum diisi)', '|', d['institution'].get('academicYear'), d['institution'].get('semester'))"

echo "== login admin (satu sesi, read-only setelahnya) =="
TOKEN=$(curl -s -X POST "$API/api/auth/login" -H 'content-type: application/json' \
  -d '{"username":"simadin","password":"madinmu01"}' \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('data',{}).get('token') or d.get('token') or '')")
if [ -z "$TOKEN" ]; then echo "LOGIN GAGAL — jangan lanjut"; exit 1; fi
echo "token ok (${#TOKEN} char)"

sql() {
  curl -s -X POST "$API/api/sql" -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
    -d "{\"operations\":[{\"sql\":\"$1\",\"params\":[]}]}" \
    | python3 -c "import json,sys; d=json.load(sys.stdin); print(json.dumps(d.get('data',{}).get('results',[{}])[0].get('rows', d), ensure_ascii=False))"
}

echo "== users per peran =="
sql "SELECT role, COUNT(*) AS n FROM users GROUP BY role ORDER BY role" | python3 -m json.tool | head -30

echo "== audit_logs per jenis entitas (bahan filter baru) =="
sql "SELECT entity_type, COUNT(*) AS n FROM audit_logs GROUP BY entity_type ORDER BY n DESC" | python3 -m json.tool | head -30

echo "== audit_logs total =="
sql "SELECT COUNT(*) AS n FROM audit_logs"

echo "== bundel Pages staging vs produksi =="
for URL in https://simadin-admin-staging.pages.dev/ https://simadin.pages.dev/; do
  echo -n "$URL -> "; curl -s "$URL" | rg -o 'index-[A-Za-z0-9_-]+\.js' | head -1
done
