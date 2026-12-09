import type { MetadataRoute } from 'next'

/**
 * robots.txt — generated dynamically by Next.js App Router.
 *
 * Strategy:
 * - Allow all pages for indexing (public website)
 * - Disallow /admin/* and /api/admin/* (private admin area + admin APIs)
 * - Disallow /api/* (JSON API endpoints are not indexable pages)
 * - Reference sitemap.xml for crawl efficiency (auto-discovery for Google
 *   and Bing without manual submission)
 * - Allow search engine bots (Googlebot, Bingbot, etc.)
 *
 * NOTE: There is NO static public/robots.txt — this route is the single
 * source of truth. Adding a static file would shadow this route and
 * cause confusion.
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

  const disallow = ['/admin', '/admin/', '/api/', '/api/admin']

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow,
      },
      // Allow specific bots explicitly (builds trust with search engines)
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow,
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}
