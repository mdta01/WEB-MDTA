import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'

export const dynamic = 'force-dynamic'

/**
 * Endpoint cron ping sitemap (dipanggil Vercel Cron harian 02:00 UTC,
 * lihat vercel.json). Logika ping sama dengan route admin
 * /api/admin/ping-sitemap, tetapi autentikasinya berbasis CRON_SECRET
 * karena Vercel Cron tidak membawa cookie sesi admin.
 *
 * Autentikasi (fail-closed):
 * - Jika env CRON_SECRET belum diset di Vercel  -> 503
 *   { error: 'CRON_SECRET belum dikonfigurasi' }
 * - Vercel Cron mengirim header:
 *     Authorization: Bearer ${CRON_SECRET}
 *   Nilai lain / tidak cocok                    -> 401
 * - Fallback manual: query `?secret=<CRON_SECRET>`.
 *
 * Cara uji manual:
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *     https://mdta-tawangsari.vercel.app/api/cron/ping-sitemap
 *
 * Catatan: endpoint Bing ping membalas HTTP 200 (accepted) atau 410
 * (Bing menonaktifkan /ping sejak 2023). Status asli Bing tetap
 * dilaporkan agar mudah didiagnosa; pengindeksan utama tetap lewat
 * direktif Sitemap: di robots.txt + submit manual di Bing/Google.
 */

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

function getSitemapUrl() {
  return `${BASE_URL}/sitemap.xml`
}

/** Perbandingan string yang tahan timing attack. */
function secureCompare(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8')
  const bb = Buffer.from(b, 'utf8')
  if (ab.length === 0 || ab.length !== bb.length) return false
  return timingSafeEqual(ab, bb)
}

function authorize(request: NextRequest): { ok: true } | { ok: false; status: number; error: string } {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    // Fail-closed: tanpa CRON_SECRET endpoint tidak boleh jalan.
    return { ok: false, status: 503, error: 'CRON_SECRET belum dikonfigurasi' }
  }

  const authHeader = request.headers.get('authorization') ?? ''
  const querySecret = request.nextUrl.searchParams.get('secret') ?? ''
  const expectedHeader = `Bearer ${secret}`

  const headerOk = secureCompare(authHeader, expectedHeader)
  const queryOk = secureCompare(querySecret, secret)

  if (!headerOk && !queryOk) {
    return { ok: false, status: 401, error: 'Tidak terautentikasi: Authorization bearer atau ?secret= tidak cocok' }
  }
  return { ok: true }
}

async function pingSitemap(): Promise<NextResponse> {
  const sitemapUrl = getSitemapUrl()
  const bingPingUrl = `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`

  try {
    const res = await fetch(bingPingUrl, {
      method: 'GET',
      headers: { 'User-Agent': 'MDTA-Miftahul-Ulum-01-Admin/1.0 (+https://madinmu.my.id)' },
      redirect: 'follow',
      cache: 'no-store',
      // Jangan sampai ping menggantung hingga timeout fungsi cron.
      signal: AbortSignal.timeout(15000),
    })

    const bodyText = await res.text().catch(() => '')
    const snippet = bodyText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280)

    console.log(`[cron] ping-sitemap: Bing status ${res.status} untuk ${sitemapUrl}`)

    return NextResponse.json({
      ok: true,
      pinged: [
        {
          service: 'bing-webmaster',
          sitemapUrl,
          url: bingPingUrl,
          status: res.status,
          response: snippet || `Bing merespons dengan status ${res.status}`,
        },
      ],
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[cron] ping-sitemap error:', message)
    return NextResponse.json(
      {
        ok: false,
        error: `Gagal mem-ping Bing: ${message}`,
        pinged: [],
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const auth = authorize(request)
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }
  return pingSitemap()
}

export async function POST(request: NextRequest) {
  const auth = authorize(request)
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }
  return pingSitemap()
}
