import type { Metadata } from 'next'
import { db } from '@/lib/db'

// Force dynamic — fetch article from DB for metadata
export const dynamic = 'force-dynamic'
export const revalidate = 60

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

/**
 * Generate metadata for /dakwah/[id] — used by WhatsApp/Facebook crawlers
 * to fetch og:image, og:title, og:description for link preview.
 *
 * This is what makes the article image appear in WhatsApp share preview.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params

  let article: { title: string; content?: string; image?: string | null; category?: string | null; author?: string | null } | null = null
  try {
    article = await db.dakwah.findUnique({
      where: { id },
      select: { title: true, content: true, image: true, category: true, author: true },
    })
  } catch {
    // DB unavailable — fallback metadata
  }

  const title = article?.title || 'Dakwah & Kajian MDTA Miftahul Ulum 01'
  const description = article?.content?.substring(0, 200) || 'Kajian dan dakwah dari MDTA Miftahul Ulum 01'
  // Optimize image for WhatsApp/Facebook preview (same as berita route)
  const rawImage = article?.image
  let image = `${BASE_URL}/images/hero-madrasah.webp`
  if (rawImage) {
    if (rawImage.includes('res.cloudinary.com')) {
      image = rawImage.replace(
        '/image/upload/',
        '/image/upload/f_jpg,q_auto,w_1200,h_630,c_fill,g_auto/'
      )
    } else {
      image = rawImage
    }
  }
  const url = `${BASE_URL}/dakwah/${id}`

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
 */
export default async function DakwahDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const redirectUrl = `${BASE_URL}/?page=dakwah&article=${id}#dakwah`

  return (
    <html lang="id">
      <head>
        <meta httpEquiv="refresh" content={`0; url=${redirectUrl}`} />
        <title>Dakwah MDTA Miftahul Ulum 01</title>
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
