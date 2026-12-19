-- PPDB — perluasan kolom Neon (madinmu.my.id) ADDITIVE SAJA.
--
-- Aman untuk produksi: hanya ADD COLUMN nullable/index — TIDAK ada DROP,
-- RENAME, atau ubah tipe, jadi data lama tidak tersentuh sama sekali.
-- Kolom baru boleh kosong (NULL) sehingga baris lama tetap sah.
--
-- Cara jalankan (sekali, sebelum deploy kode formulir baru):
--   DATABASE_URL="postgresql://..." npx prisma db execute --stdin \
--     --schema prisma/schema.prisma < scripts/ppdb-neon-perluasan.sql
--   # lalu: npx prisma generate
--
-- Alternatif setara: `npx prisma db push` — diff-nya persis ADD COLUMN
-- ini saja (verifikasi dulu dengan `prisma migrate diff` bila ingin cek).
--
-- Catatan: bila script ini belum dijalankan, formulir tetap aman — API
-- madinmu punya graceful degradation (kolom baru dilewati + peringatan di
-- log server), tidak ada kiriman yang gagal.

ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "nisn"             VARCHAR(15);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "address"          TEXT;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "siblingsCount"    INTEGER;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "childOrder"       INTEGER;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianName"       VARCHAR(100);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianNik"        VARCHAR(20);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianBirthPlace" VARCHAR(100);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianBirthDate"  TIMESTAMP(3);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianEducation"  VARCHAR(50);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianJob"        VARCHAR(100);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "guardianAddress"    TEXT;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "housingStatus"    VARCHAR(20);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "livingWith"       VARCHAR(20);
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "contactPhone"     VARCHAR(20);

-- Berkas hasil scan (URL Cloudinary / PDF gabungan) — sering terlewat dan
-- menjadi penyebab 500 "Terjadi kesalahan server" saat konfirmasi kiriman.
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "kkUrl"   TEXT;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "aktaUrl" TEXT;
ALTER TABLE "PPDBRegistration" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT;
