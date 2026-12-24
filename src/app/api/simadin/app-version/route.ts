import { NextResponse } from 'next/server'

/**
 * Proxy kebijakan versi APK SIMADIN — `GET /api/simadin/app-version`.
 *
 * Meneruskan jawaban endpoint publik APP_VERSION dari API SIMADIN
 * (Cloudflare Worker) ke halaman web madrasah, sehingga bagian
 * "Unduh Aplikasi" menampilkan versi terbaru dari **satu sumber kebijakan**
 * yang sama dengan yang dibaca aplikasi APK (cek update otomatis di dalam
 * aplikasi) — bukan lagi konstanta yang diketik manual di dua tempat.
 *
 * Kenapa proxy (bukan fetch langsung dari browser):
 *  1. CORS — Worker SIMADIN hanya mengizinkan origin admin/WebView
 *     (`simadin.pages.dev`, `https://localhost`, `capacitor://localhost`);
 *     domain ini tidak ada di daftar, dan memasukkannya hanya untuk satu
 *     endpoint melebarkan permukaan CORS yang tidak perlu.
 *  2. Tahan banting — kalau Worker sedang tidak bisa dihubungi, proxy
 *     menjawab fallback lokal (konstanta versi berkas di halaman ini), jadi
 *     badge versi tidak pernah kosong.
 *
 * Cache memori proses 1 jam: kebijakan berubah paling cepat saat rilis
 * (per jam, bukan per detik) dan endpoint sumbernya sendiri sudah
 * `max-age=300` di CDN Cloudflare.
 */

const SIMADIN_API_APP_VERSION = 'https://simadin-api.mdtamiftahululum001.workers.dev/api/app-version'

/** Versi berkas APK yang benar-benar ada di public/apk/ halaman ini. */
const LOCAL_FALLBACK_VERSION = '1.1.0'

interface SimadinAppVersion {
  latest: string
  minVersion: string
  notes?: string
  downloadUrl?: string
  updatedAt?: string
  /** 'server' = dari API SIMADIN; 'fallback' = konstanta lokal (Worker gagal). */
  source: 'server' | 'fallback'
}

let cache: { data: SimadinAppVersion | null; fetchedAt: number } = {
  data: null,
  fetchedAt: 0,
}

const TTL_MS = 60 * 60 * 1000

function fallback(): SimadinAppVersion {
  return { latest: LOCAL_FALLBACK_VERSION, minVersion: '', source: 'fallback' }
}

function isPlausibleVersion(value: unknown): value is string {
  return typeof value === 'string' && /^v?\d+(\.\d+){0,3}([-+].*)?$/i.test(value.trim())
}

export async function GET() {
  const now = Date.now()
  if (cache.data && now - cache.fetchedAt < TTL_MS) {
    return NextResponse.json({ data: cache.data }, {
      headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
    })
  }

  let data: SimadinAppVersion = fallback()
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6000)
    const response = await fetch(SIMADIN_API_APP_VERSION, {
      signal: controller.signal,
      cache: 'no-store',
    })
    clearTimeout(timeout)
    if (response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { data?: Partial<SimadinAppVersion> }
        | null
      const latest = body?.data?.latest
      if (isPlausibleVersion(latest)) {
        data = {
          latest: latest.trim().replace(/^v/i, ''),
          minVersion:
            isPlausibleVersion(body?.data?.minVersion) ? String(body?.data?.minVersion).trim() : '',
          notes: typeof body?.data?.notes === 'string' ? body?.data?.notes : undefined,
          downloadUrl:
            typeof body?.data?.downloadUrl === 'string' ? body?.data?.downloadUrl : undefined,
          updatedAt:
            typeof body?.data?.updatedAt === 'string' ? body?.data?.updatedAt : undefined,
          source: 'server',
        }
      }
    }
  } catch {
    // Worker tidak terjangkau — jawab fallback lokal, jangan 500.
  }

  cache = { data, fetchedAt: now }
  return NextResponse.json({ data }, {
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
  })
}
