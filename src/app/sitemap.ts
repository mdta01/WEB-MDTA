import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'

/**
 * sitemap.xml — generated dynamically from database content.
 *
 * Includes:
 * - Homepage (priority 1.0, daily)
 * - Section deep-links `/?page=<page>` for each navigation section
 *   (priority 0.8, weekly). The site is SPA-style with Zustand currentPage
 *   state — these query-param URLs all resolve to the same root route and
 *   the SPA opens the matching section on load. Valid for crawlers.
 * - Dynamic article pages: `/berita/{id}` and `/dakwah/{id}`
 *   (priority 0.7, monthly). Only published articles are included.
 *
 * Generated at request time (Next.js ISR with revalidation) so new
 * articles automatically appear in the sitemap without manual update.
 *
 * Submit at:
 *   - Google Search Console: https://search.google.com/search-console
 *     (Google no longer supports sitemap ping — submission is manual
 *      OR auto-discovered via the robots.txt Sitemap: directive.)
 *   - Bing Webmaster Tools: https://www.bing.com/webmasters
 *     (Admin UI has a one-click "Ping Sitemap ke Bing" action that
 *      hits POST /api/admin/ping-sitemap.)
 */

// Revalidate every 1 hour — balances freshness with performance
export const revalidate = 3600

// Force dynamic rendering — we need DB access, can't be cached statically
export const dynamic = 'force-dynamic'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

type SitemapEntry = {
  url: string
  lastModified?: Date | string
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority?: number
}

// Navigation sections that resolve to a SPA deep-link via ?page=<page>.
// `beranda` is intentionally omitted — it is the homepage `/` itself
// (including `?page=beranda` would create a duplicate-URL entry).
const SECTION_PAGES = [
  'profil',
  'program',
  'kelembagaan',
  'berita',
  'pengumuman',
  'prestasi',
  'galeri',
  'dakwah',
  'ppdb',
  'wali-santri',
  'alumni',
  'faq',
  'download',
  'kontak',
] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: SitemapEntry[] = []
  const now = new Date()

  // ============ Homepage ============
  entries.push({
    url: '/',
    changeFrequency: 'daily',
    priority: 1.0,
    lastModified: now,
  })

  // ============ Section Deep-Links (?page=<page>) ============
  // Each navigation section — high priority, weekly change frequency.
  // These all resolve to the SPA root which then opens the matching
  // section client-side. Search engines index them as separate URLs.
  for (const page of SECTION_PAGES) {
    entries.push({
      url: `/?page=${page}`,
      changeFrequency: 'weekly',
      priority: 0.8,
      lastModified: now,
    })
  }

  // ============ Halaman Legal (standalone routes) ============
  // Kebijakan Privasi & Syarat Ketentuan — wajib tersedia & mudah ditemukan
  // (syarat kepatuhan Google AdSense + kebiasaan baik privasi).
  entries.push({
    url: '/kebijakan-privasi',
    changeFrequency: 'yearly',
    priority: 0.5,
    lastModified: now,
  })
  entries.push({
    url: '/syarat-ketentuan',
    changeFrequency: 'yearly',
    priority: 0.5,
    lastModified: now,
  })

  // ============ Dynamic Content (from DB) ============
  // Each article has its own SEO-indexable URL via /berita/{id} and
  // /dakwah/{id} (see src/app/berita/[id]/page.tsx and
  // src/app/dakwah/[id]/page.tsx — they generate proper og:title /
  // og:image meta tags for crawlers, then redirect humans to the SPA).
  // Only published articles are listed (isPublished: true).
  try {
    const [news, dakwah] = await Promise.all([
      db.news.findMany({
        where: { isPublished: true },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      db.dakwah.findMany({
        where: { isPublished: true },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ])

    for (const article of news) {
      entries.push({
        url: `/berita/${article.id}`,
        lastModified: article.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }

    for (const item of dakwah) {
      entries.push({
        url: `/dakwah/${item.id}`,
        lastModified: item.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }
  } catch (error) {
    // If DB is unavailable (e.g. during build), return static pages only.
    // The sitemap will still be valid, just without dynamic article URLs.
    console.error('Sitemap DB fetch error:', error)
  }

  // Convert to absolute URLs with base URL
  return entries.map((entry) => ({
    url: entry.url.startsWith('http') ? entry.url : `${BASE_URL}${entry.url}`,
    lastModified: entry.lastModified,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }))
}
