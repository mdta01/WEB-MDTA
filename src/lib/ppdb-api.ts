/**
 * Alamat API SIMADIN untuk PPDB satu pintu.
 *
 * Urutan penentuannya:
 *  1. `NEXT_PUBLIC_PPDB_API_URL` (dibaca saat build) menang — mengganti tujuan
 *     tanpa menyentuh kode (mis. menunjuk Worker staging untuk uji).
 *  2. Tanpa env: alamat API produksi dipakai HANYA bila halaman berjalan di
 *     domain produksi madrasah (madinmu.my.id / www.madinmu.my.id). Lingkungan
 *     lain (localhost, preview Vercel) kembali ke perilaku lama — data masuk
 *     lewat API madinmu + Cloudinary — supaya pendaftaran uji lokal tidak
 *     pernah menulis ke basis data produksi SIMADIN.
 *
 * Catatan SSR: akses `window` dibungkus try/catch, bukan `typeof window` —
 * Turbopack melipat `typeof window` menjadi konstanta waktu-kompilasi di
 * bundel klien, sehingga guard itu tidak lagi melindungi eksekusi SSR.
 */

const PRODUCTION_API = 'https://simadin-api.mdtamiftahululum001.workers.dev'

const PRODUCTION_HOST = /(^|\.)madinmu\.my\.id$/

export function simadinApiUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_PPDB_API_URL ?? '').replace(/\/$/, '')
  if (fromEnv) return fromEnv
  try {
    const host = window.location.hostname
    if (PRODUCTION_HOST.test(host)) return PRODUCTION_API
  } catch {
    // SSR atau lingkaran tanpa `window` — jalur lama (API madinmu lokal).
  }
  return ''
}
