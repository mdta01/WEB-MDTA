# OPS Runbook — WEB-MDTA (MDTA Miftahul Ulum Tawangsari)

Panduan operasional: backup database, uptime monitoring, cron sitemap,
keamanan, dan migrasi skema. Situs produksi: https://mdta-tawangsari.vercel.app

---

## 1. Ringkasan Infrastruktur

| Komponen | Penjelasan |
| --- | --- |
| WEB-MDTA (repo ini) | Next.js 16 di Vercel (https://mdta-tawangsari.vercel.app), database Neon PostgreSQL. Deployment otomatis dari branch utama. |
| SIMADIN (mobile/fullstack) | APK Android + backend dengan Cloudflare D1. Dipelihara di repo/proyek terpisah. |

> PERINGATAN PENTING:
> Jangan pernah menjalankan `prisma db push` / `prisma migrate` ke database
> SIMADIN (Cloudflare D1). D1 bukan PostgreSQL dan tidak dikelola dari repo ini.
> `prisma/schema.prisma` di repo ini HANYA untuk Neon PostgreSQL. Pastikan
> `DATABASE_URL` / `DIRECT_URL` di mesin lokal selalu menunjuk ke Neon
> sebelum menjalankan perintah Prisma apa pun.

Koneksi Neon:
- `DATABASE_URL` di Vercel = URL **pooled** (host mengandung `-pooler`) — dipakai runtime serverless.
- `DIRECT_URL` di Vercel = URL **direct** (non-pooled, tanpa `-pooler`) — dipakai migrasi/diagnostic.
- Backup GitHub Actions (bagian 2) memakai URL **direct**.

---

## 2. Backup Mingguan Neon (GitHub Actions)

Workflow: `.github/workflows/backup-neon.yml` — `pg_dump --format=custom`,
hasil diunggah sebagai artifact GitHub dengan retensi **90 hari**.

### a. Set secret GitHub (sekali saja)

1. Ambil **DIRECT** connection string dari Neon Console
   (Connection Details, pilih host **tanpa** `-pooler`), format:
   `postgresql://user:pass@ep-xxxx-xxxx.neon.tech/neondb?sslmode=require`
2. Di GitHub repo `mdta01/WEB-MDTA`: **Settings > Secrets and variables > Actions > New repository secret**.
3. Name: `DATABASE_URL`, Secret: tempel URL direct di atas. Jangan hardcode di file mana pun.

### b. Jadwal

- Cron: `0 3 * * 1` = setiap **Senin 03:00 UTC** (Senin 10:00 WIB).
- Bisa dijalankan manual: tab **Actions > Backup Neon DB > Run workflow**.
- Catatan: scheduled workflow baru aktif setelah file workflow ada di branch
  utama, dan GitHub bisa menonaktifkan jadwal bila repo 60 hari tanpa aktivitas
  (jalankan ulang manual untuk mengaktifkannya lagi).

### c. Restore

1. Unduh artifact `neon-backup-<timestamp>` dari halaman run di Actions, lalu ekstrak (ZIP berisi `.dump`).
2. Install `postgresql-client` (versi >= versi server Neon) di mesin lokal.
3. Jalankan (pakai **direct** URL, bukan pooled):

```bash
pg_restore -d "$DATABASE_URL" --clean --if-exists neon-YYYYMMDD-HHMMSS.dump
```

> Hati-hati: `--clean` menghapus objek yang sudah ada sebelum restore.
> Uji restore dulu ke database staging/Neon branch terpisah sebelum
> menyentuh database produksi. Backup dulu kondisi terkini (`pg_dump`)
> sebelum restore.

### d. Retensi

Artifact disimpan 90 hari (`retention-days: 90`). Unduh secara berkala bila
ingin simpanan jangka panjang di luar GitHub (artifact lewat 90 hari terhapus otomatis).

---

## 3. Uptime Monitoring (GitHub Actions)

Workflow: `.github/workflows/uptime.yml`.

- Jadwal: setiap **15 menit** (`*/15 * * * *`), plus trigger manual (`workflow_dispatch`).
- Endpoint yang dicek (urutan):
  1. `https://mdta-tawangsari.vercel.app/api/health` — cek koneksi DB Neon + seed.
  2. `https://mdta-tawangsari.vercel.app/` — halaman utama.
- Setiap endpoint dicoba maksimal 3x, jeda 30 detik antar percobaan, `curl --max-time 30`.
- HTTP status >= 400 dianggap gagal (termasuk `/api/health` yang membalas 500
  saat DB bermasalah), job jadi **failed**.
- Notifikasi: GitHub mengirim email otomatis saat workflow terjadwal gagal.
  Pastikan akun GitHub Anda memantau repo (**Watch > All Activity**) dan
  pengaturan email notifikasi aktif.

---

## 4. Cron Sitemap (Vercel Cron)

Endpoint: `/api/cron/ping-sitemap` (didefinisikan di `vercel.json`,
jadwal harian `0 2 * * *` = **02:00 UTC / 09:00 WIB**).

### a. Set env di Vercel (wajib)

1. Generate secret, contoh: `openssl rand -hex 32`.
2. Vercel Dashboard > Project WEB-MDTA > **Settings > Environment Variables** >
   tambah `CRON_SECRET` (scope Production), lalu **redeploy**.
3. Tanpa `CRON_SECRET`, endpoint fail-closed: balasan **503** `{ "error": "CRON_SECRET belum dikonfigurasi" }`.
4. Vercel Cron otomatis mengirim header `Authorization: Bearer ${CRON_SECRET}`;
   nilai tidak cocok diberi **401**.

### b. Uji manual dengan curl

```bash
# Via Authorization header (cara utama)
curl -X POST "https://mdta-tawangsari.vercel.app/api/cron/ping-sitemap" \
  -H "Authorization: Bearer <CRON_SECRET>"

# Via query string (fallback)
curl "https://mdta-tawangsari.vercel.app/api/cron/ping-sitemap?secret=<CRON_SECRET>"
```

Respons sukses: JSON kecil berisi `ok: true` dan `pinged: [...]` dengan status
HTTP asli Bing. Catatan: Bing menonaktifkan endpoint `/ping` (HTTP 410 sejak
2023) — status 410 normal; pengindeksan utama tetap lewat direktif `Sitemap:`
di robots.txt plus submit manual di Bing Webmaster Tools dan Google Search Console.

---

## 5. Keamanan

### a. Rotasi token sesi admin (ADMIN_SESSION_TOKEN)

1. Generate token baru: `openssl rand -hex 32`.
2. Vercel > Settings > Environment Variables > tambah **`ADMIN_SESSION_TOKEN`** (scope Production) > redeploy.
3. Semua sesi admin lama otomatis tidak valid; login ulang dari panel admin.
4. Fallback: kalau env belum diset, nilai token lama (hardcoded) masih
   diterima supaya panel tidak terkunci — jadi set env ini sesegera mungkin,
   lalu token lama tidak berlaku lagi.

### b. Password admin

- Ganti password admin dari panel (Admin > pengaturan akun), terutama karena
  kredensial default pernah tercantum di output `/api/health`.
- Gunakan password panjang + unik; jangan simpan di chat/file bersama.

### c. Prinsip kredensial

- Kredensial hanya di GitHub Secrets (untuk Actions) dan Vercel Environment
  Variables (untuk runtime). Dilarang hardcode di repo, termasuk di docs ini.

---

## 6. Migrasi Skema ke Neon

`prisma/schema.prisma` repo ini hanya untuk **Neon PostgreSQL**. Gunakan
`prisma db push` dari mesin lokal (jangan dari repo SIMADIN, jangan ke Cloudflare D1).

### a. Persiapan env di mesin lokal

```bash
export DATABASE_URL="postgresql://user:pass@ep-xxxx-pooler.xxx.neon.tech/neondb?sslmode=require"  # pooled (runtime)
export DIRECT_URL="postgresql://user:pass@ep-xxxx.xxx.neon.tech/neondb?sslmode=require"           # direct (untuk push/migrasi)
```

`datasource db` di schema memakai `directUrl = env("DIRECT_URL")`, jadi
`prisma db push` menjalankan DDL lewat **DIRECT_URL**.

### b. Pola aman

1. **Backup dulu** (workflow Backup Neon DB manual atau `pg_dump` manual) sebelum perubahan besar.
2. **Push additive dulu**: tambah tabel / kolom nullable / kolom dengan default — aman tanpa downtime.
3. **Jangan drop kolom/tabel tanpa backup** dan tanpa konfirmasi bahwa kode tidak lagi memakainya.
4. Jalankan:

```bash
npx prisma generate
npx prisma db push
```

5. Verifikasi: buka `https://mdta-tawangsari.vercel.app/api/health` (semua check `ok`).

### c. Model AuditLog (wajib di-push)

Model `AuditLog` baru pada `prisma/schema.prisma` **wajib** dipush ke Neon agar
audit trail admin dan rate-limit login aktif. Sampai model tersebut dipush,
aplikasi tetap berjalan normal (perilaku **fail-open**): audit trail dan
rate-limit saja yang tidak aktif — tidak ada error untuk pengguna.

---

## Checklist Konfigurasi

| Lokasi | Item | Keterangan |
| --- | --- | --- |
| GitHub Secrets | `DATABASE_URL` | Neon **direct** (tanpa `-pooler`), untuk workflow backup |
| GitHub | File workflow | Sudah di branch utama agar jadwal aktif |
| GitHub | Watch repo | Aktifkan Watch > All Activity agar email notifikasi uptime masuk |
| Vercel Env | `CRON_SECRET` | Untuk endpoint `/api/cron/ping-sitemap` (fail-closed 503 bila kosong) |
| Vercel Env | `ADMIN_SESSION_TOKEN` | Rotasi token sesi admin |
| Vercel Env | `DATABASE_URL` / `DIRECT_URL` | Pooled / direct (sudah ada, verifikasi tetap benar) |
| Vercel | vercel.json | Cron sitemap harian 02:00 UTC (1 cron — hemat kuota hobby) |
