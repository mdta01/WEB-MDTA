import type { Metadata } from 'next'
import { db } from '@/lib/db'

// Force dynamic — fetch article from DB for metadata
export const dynamic = 'force-dynamic'
export const revalidate = 60

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

/**
 * Generate metadata for /berita/[id] — used by WhatsApp/Facebook crawlers
 * to fetch og:image, og:title, og:description for link preview.
 *
 * This is what makes the article image appear in WhatsApp share preview.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params

  let article: { title: string; excerpt?: string | null; content?: string; image?: string | null; category?: string | null } | null = null
  try {
    article = await db.news.findUnique({
      where: { id },
      select: { title: true, excerpt: true, content: true, image: true, category: true },
    })
  } catch {
    // DB unavailable — fallback metadata
  }

  const title = article?.title || 'Berita MDTA Miftahul Ulum 01'
  const description = article?.excerpt || (article?.content?.substring(0, 200) || 'Berita terbaru dari MDTA Miftahul Ulum 01')
  // Optimize image for WhatsApp/Facebook preview:
  // - Cloudinary URL: add f_auto,q_auto,w_1200,h_630,c_fill transformation
  //   This generates a 1200x630 image (OG standard) with smart crop.
  //   Without this, WhatsApp may reject the image if dimensions don't match og:image:width/height.
  // - Non-Cloudinary URL (e.g. look.jmgbb.com): use as-is (can't transform)
  // - No image: fallback to local hero image (already 1200x630-ish)
  const rawImage = article?.image
  let image = `${BASE_URL}/images/hero-madrasah.webp`
  if (rawImage) {
    if (rawImage.includes('res.cloudinary.com')) {
      // Insert Cloudinary transformation: f_auto,q_auto,w_1200,h_630,c_fill,g_auto
      image = rawImage.replace(
        '/image/upload/',
        '/image/upload/f_jpg,q_auto,w_1200,h_630,c_fill,g_auto/'
      )
    } else {
      image = rawImage
    }
  }
  const url = `${BASE_URL}/berita/${id}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      url,
      siteName: 'MDTA Miftahul Ulum 01',
      locale: 'id_ID',
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    alternates: { canonical: url },
  }
}

/**
 * Page component — redirects to the main site with the article section open.
 *
 * Since the main site is a SPA (single-page app with Zustand state), we
 * can't server-render the article directly. Instead:
 * 1. Crawler (WhatsApp/Facebook) sees the og:image meta tags from generateMetadata
 * 2. Human user is redirected to the main site with ?page=berita hash
 *
 * This gives us the best of both worlds: SEO-rich meta tags for crawlers,
 * and the full SPA experience for users.
 */
export default async function BeritaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Redirect to main site — the SPA will handle showing the article
  // (article detail dialog opens via news card click)
  const redirectUrl = `${BASE_URL}/?page=berita&article=${id}#berita`

  return (
    <html lang="id">
      <head>
        <meta httpEquiv="refresh" content={`0; url=${redirectUrl}`} />
        <title>Berita MDTA Miftahul Ulum 01</title>
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `window.location.href='${redirectUrl}';` }} />
        <noscript>
          <p>Mengalihkan ke <a href={redirectUrl}>MDTA Miftahul Ulum 01</a>...</p>
        </noscript>
      </body>
    </html>
  )
}
