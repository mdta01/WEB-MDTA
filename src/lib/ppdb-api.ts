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
 */

const PRODUCTION_API = 'https://simadin-api.mdtamiftahululum001.workers.dev'

const PRODUCTION_HOST = /(^|\.)madinmu\.my\.id$/

export function simadinApiUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_PPDB_API_URL ?? '').replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (typeof window !== 'undefined' && PRODUCTION_HOST.test(window.location.hostname)) {
    return PRODUCTION_API
  }
  return ''
}
