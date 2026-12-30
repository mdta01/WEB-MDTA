/**
 * Alamat API SIMADIN untuk PPDB satu pintu.
 *
 * Urutan penentuannya:
 *  1. `NEXT_PUBLIC_PPDB_API_URL` (dibaca saat build) menang — mengganti tujuan
 *     tanpa menyentuh kode (mis. menunjuk Worker staging untuk uji).
 *  2. Tanpa env: alamat API produksi dipakai HANYA bila halaman berjalan di
 *     domain produksi — madinmu.my.id (domain utama) atau mdta-tawangsari.
 *     vercel.app (domain kanonik yang dipakai tautan unduh APK & QR; sebelum
 *     30 Des 2026 domain ini masih jalur lama dan kiriman gagal 500 karena
 *     skema Neon tertinggal — kini satu pintu ke API SIMADIN). Lingkungan
 *     lain (localhost, preview Vercel) kembali ke perilaku lama — data masuk
 *     lewat API madinmu + Cloudinary — supaya pendaftaran uji lokal tidak
 *     pernah menulis ke basis data produksi SIMADIN.
 *
 * Catatan SSR: akses `window` dibungkus try/catch, bukan `typeof window` —
 * Turbopack melipat `typeof window` menjadi konstanta waktu-kompilasi di
 * bundel klien, sehingga guard itu tidak lagi melindungi eksekusi SSR.
 */

const PRODUCTION_API = 'https://simadin-api.mdtamiftahululum001.workers.dev'

// Host produksi yang dikenal persis (bukan pola *.vercel.app — preview
// deployment harus tetap jalur lama agar uji tidak menulis produksi).
const PRODUCTION_HOSTS = /(^|\.)madinmu\.my\.id$|^mdta-tawangsari\.vercel\.app$/

export function simadinApiUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_PPDB_API_URL ?? '').replace(/\/$/, '')
  if (fromEnv) return fromEnv
  try {
    const host = window.location.hostname
    if (PRODUCTION_HOSTS.test(host)) return PRODUCTION_API
  } catch {
    // SSR atau lingkaran tanpa `window` — jalur lama (API madinmu lokal).
  }
  return ''
}
