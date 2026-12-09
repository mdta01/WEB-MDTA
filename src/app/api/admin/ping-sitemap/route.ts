import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/auth'

/**
 * Ping sitemap ke Bing Webmaster Tools.
 *
 * Memanggil endpoint publik Bing:
 *   https://www.bing.com/ping?sitemap=<URL_ENCODED_SITEMAP_URL>
 *
 * Catatan: Bing menonaktifkan (deprecate) endpoint /ping ini pada 2023
 * dan sekarang merespons HTTP 410 Gone. Route ini TETAP memanggilnya
 * (sesuai spek T5) lalu menampilkan status response asli ke admin —
 * berguna untuk diagnosa. Untuk pengindeksan aktual, sitemap tetap
 * terdeteksi otomatis via direktif `Sitemap:` di robots.txt, dan admin
 * tetap perlu submit manual di https://www.bing.com/webmasters.
 *
 * Google TIDAK mendukung ping (sejak 2023). Sitemap Google otomatis
 * ter-crawl lewat robots.txt + submit manual di Search Console.
 *
 * Get  -> mengembalikan URL sitemap yang akan diping (untuk preview UI).
 * POST -> mengeksekusi ping ke Bing dan mengembalikan status response.
 */

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

function getSitemapUrl() {
  return `${BASE_URL}/sitemap.xml`
}

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    return NextResponse.json({
      sitemapUrl: getSitemapUrl(),
      bingPingEndpoint: 'https://www.bing.com/ping',
    })
  } catch (error) {
    console.error('Ping sitemap GET error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const sitemapUrl = getSitemapUrl()
    const bingPingUrl = `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`

    // Bing's ping endpoint returns 200 with a small HTML acknowledgment
    // when the ping is accepted. Network errors here are usually transient
    // (Bing rate-limit, DNS hiccup) — surface them to the admin.
    const res = await fetch(bingPingUrl, {
      method: 'GET',
      headers: { 'User-Agent': 'MDTA-Miftahul-Ulum-01-Admin/1.0 (+https://madinmu.my.id)' },
      redirect: 'follow',
      // Don't let Bing's slow response block the admin UI indefinitely.
      next: { revalidate: 0 },
    })

    const bodyText = await res.text().catch(() => '')
    // Trim Bing's HTML response to a short snippet for UI display.
    const snippet = bodyText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280)

    return NextResponse.json({
      ok: true,
      sitemapUrl,
      bingPingUrl,
      bingStatus: res.status,
      bingResponse: snippet || `Bing merespons dengan status ${res.status}`,
    })
  } catch (error) {
    console.error('Ping sitemap POST error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { ok: false, error: `Gagal mem-ping Bing: ${message}` },
      { status: 500 }
    )
  }
}
