import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { NotificationManager } from "@/components/layout/NotificationManager";
import { SpeedInsights } from "@vercel/speed-insights/next";
import VisitorTracker from "@/components/layout/VisitorTracker";
import { ThemeProvider } from "next-themes";
import { getOrganizationSchema, getWebsiteSchema } from "@/lib/structured-data";

// Force dynamic — fetch settings from DB for metadata + JSON-LD
export const dynamic = "force-dynamic"

// Revalidate every hour — balances freshness with performance
export const revalidate = 3600

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

// ============ Dynamic Metadata (SEO) ============
// Generates metadata from DB settings — title, description, OG image, etc.
// This runs on the server (SSR) so search engines see the full metadata.
async function getSettingsForMetadata() {
  try {
    const { db } = await import('@/lib/db')
    const settings = await db.siteSetting.findMany()
    const map = new Map(settings.map((s: { key: string; value: string }) => [s.key, s.value]))
    return map
  } catch {
    return new Map<string, string>()
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettingsForMetadata()
  const get = (key: string) => settings.get(key) || ''

  const name = get('madrasah_name') || 'MDTA Miftahul Ulum 01'
  const subtitle = get('madrasah_subtitle') || 'Madrasah Diniyah Takmiliyah Awaliyah'
  const description = get('madrasah_description') || 'Website resmi MDTA Miftahul Ulum 01 — Madrasah Diniyah Takmiliyah Awaliyah. Mencetak generasi Muslim yang berilmu, berakhlak mulia, dan berprestasi.'
  const logo = get('madrasah_logo') || `${BASE_URL}/images/logo-madin-warna.webp`
  const heroImage = get('madrasah_hero_image') || `${BASE_URL}/images/hero-madrasah.webp`
  const facebook = get('madrasah_facebook')
  const instagram = get('madrasah_instagram')
  const youtube = get('madrasah_youtube')
  // Webmaster verification codes — pasted by admin in Settings → SEO & Webmaster.
  // Stored as the *content* attribute value of the respective meta tags:
  //   google_site_verification → <meta name="google-site-verification" content="...">
  //   bing_site_verification   → <meta name="msvalidate.01"            content="...">
  // When empty, the verification field is omitted entirely so no empty meta tag renders.
  const googleVerification = get('google_site_verification')
  const bingVerification = get('bing_site_verification')
  const keywords = [
    'MDTA', 'Miftahul Ulum', 'Madrasah Diniyah', 'Madrasah Diniyah Takmiliyah Awaliyah',
    'Pondok Pesantren', 'Tahfidz Quran', 'Pendidikan Islam', 'Tawangsari', 'Pujon', 'Malang',
    subtitle, name,
  ]

  return {
    title: {
      default: `${name} - ${subtitle}`,
      template: `%s | ${name}`,
    },
    description,
    keywords,
    authors: [{ name }],
    creator: name,
    publisher: name,
    metadataBase: new URL(BASE_URL),
    alternates: { canonical: BASE_URL },
    // Webmaster verification meta tags. Only emit when the corresponding
    // SiteSetting has a non-empty value — avoids rendering empty
    // <meta name="google-site-verification" content=""> tags.
    verification: {
      ...(googleVerification ? { google: googleVerification } : {}),
      other: {
        ...(bingVerification ? { 'msvalidate.01': bingVerification } : {}),
        // AdSense site verification (publisher ID).
        'google-adsense-account': 'ca-pub-2996349099999755',
      },
    },
    openGraph: {
      title: name,
      description,
      type: 'website',
      locale: 'id_ID',
      url: BASE_URL,
      siteName: name,
      images: [
        {
          url: heroImage,
          width: 1200,
          height: 630,
          alt: name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: name,
      description,
      images: [heroImage],
    },
    icons: {
      icon: logo,
      apple: logo,
    },
    manifest: '/manifest.webmanifest',
    category: 'education',
    other: {
      'og:logo': logo,
      'og:image:width': '1200',
      'og:image:height': '630',
      // Social profile links for Google Knowledge Panel
      ...(facebook ? { 'og:see_also': facebook } : {}),
    },
  } as Metadata
}

// Viewport — allow user zoom for accessibility (WCAG 1.4.4 Resize text).
// Previous `maximumScale: 1` + `userScalable: false` failed Lighthouse's
// meta-viewport audit by disabling pinch-zoom on mobile. Removed so users
// with low vision can zoom up to the browser default.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#003527",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fetch structured data schemas (JSON-LD) for SEO rich snippets
  const [orgSchema, websiteSchema] = await Promise.all([
    getOrganizationSchema(),
    getWebsiteSchema(),
  ])

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Google Fonts — loaded via CDN with preconnect for faster load.
            Only essential weights loaded (400, 600, 700) — reduces font payload.
            display=swap prevents FOIT (Flash of Invisible Text). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Montserrat:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
        {/* Preload critical images — hero is above the fold, needs to load ASAP.
            Logo is used in header on every page.
            Using WebP versions (60-70% smaller than PNG) for instant hero display.
            Also preconnect to Cloudinary for any remote content images. */}
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preload" as="image" href="/images/hero-madrasah.webp" fetchPriority="high" />
        <link rel="preload" as="image" href="/images/logo-madin-warna.webp" fetchPriority="high" />
        {/* Sitemap discovery hint — helps crawlers (and the Googlebot/Bingbot
            "Sitemap:" robots directive) locate /sitemap.xml even if they
            only fetch the HTML root. Next.js does NOT auto-inject this link
            for App Router sitemap.ts files, so we add it explicitly. */}
        <link rel="sitemap" type="application/xml" href="/sitemap.xml" />
        {/* Google AdSense — script loader (publisher ca-pub-2996349099999755).
            Ditempatkan langsung sebagai <script async> di <head> SSR HTML agar
            bot AdSense & crawler dapat memverifikasinya tanpa eksekusi JS.
            Atribut `async` sesuai snippet resmi AdSense — tidak memblokir render.
            Loader saja tidak menampilkan iklan; unit <ins> ditempatkan terpisah. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2996349099999755"
          crossOrigin="anonymous"
        />
        {/* CRITICAL: Preload /api/settings so browser starts fetching BEFORE React hydrates.
            Without this, the client components render with FALLBACK values
            (default name "Kepala Madrasah", default photo, default subtitle)
            during the 200-500ms it takes for fetch('/api/settings') to resolve.
            This was the root cause of the "demo template flash" on refresh.
            With preload, settings data is available MUCH faster — usually
            before any component tries to read it. */}
        <link rel="preload" as="fetch" href="/api/settings" crossOrigin="anonymous" fetchPriority="high" />
        {/* ChunkLoadError auto-reload */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            var reloaded = false;
            window.addEventListener('error', function(e) {
              if (reloaded) return;
              var msg = (e.message || '').toLowerCase();
              var tag = (e.target && e.target.tagName || '').toLowerCase();
              if (msg.includes('chunkloaderror') ||
                  msg.includes('failed to fetch dynamically imported module') ||
                  msg.includes('loading chunk') ||
                  (tag === 'script' && e.target.src && e.target.src.includes('/_next/static/chunks/'))) {
                reloaded = true;
                console.warn('[ChunkLoadError] Auto-reloading page to fetch fresh chunks...');
                window.location.reload();
              }
            }, true);
            window.addEventListener('unhandledrejection', function(e) {
              if (reloaded) return;
              var msg = (e.reason && (e.reason.message || String(e.reason)) || '').toLowerCase();
              if (msg.includes('chunkloaderror') || msg.includes('failed to fetch dynamically imported module')) {
                reloaded = true;
                console.warn('[ChunkLoadError] Auto-reloading (unhandled rejection)...');
                window.location.reload();
              }
            });
          })();
        `}} />
        {/* Disable browser scroll restoration + force scroll to top on initial load.
            CRITICAL FIX: Without this, browsers (especially Facebook In-App Browser,
            Chrome mobile, Safari) restore the *previous* scroll position from the
            last session. If the user previously scrolled down to "Berita" / "Dakwah" /
            "Footer" and reopened the page, the browser would scroll back to that
            position — making it look like the page "didn't land on the hero".

            Setting history.scrollRestoration = 'manual' tells the browser: "don't
            auto-restore scroll position, I'll handle it myself."

            We also use document.documentElement.scrollTop = 0 (NOT window.scrollTo)
            because direct property assignment is INSTANT and is NOT affected by
            CSS `scroll-behavior: smooth` — guaranteeing the page is at the top
            before React even hydrates. */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            try {
              if ('scrollRestoration' in history) {
                history.scrollRestoration = 'manual';
              }
              // Instant scroll to top — bypasses CSS scroll-behavior: smooth.
              // Runs BEFORE React hydrates, so user always sees the hero first.
              document.documentElement.scrollTop = 0;
              document.body.scrollTop = 0; // Safari fallback
              window.scrollTo(0, 0);
            } catch (e) {}
          })();
        `}} />
        {/* ============ JSON-LD Structured Data (SEO) ============
            Injects schema.org JSON-LD for rich snippets in Google search results.
            - EducationalOrganization: logo, address, contact, social profiles
            - WebSite: sitelinks, search box
            These run on the server (SSR) so search engines always see them. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
      </head>
      <body className="antialiased bg-background text-foreground font-body" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
        {children}
        {/* Visitor traffic tracker — fires on every route change, sends
            fire-and-forget POST to /api/track-visitor. Mounted at root so
            it tracks ALL pages. Skips admin routes (don't count admin views). */}
        <VisitorTracker />
        <Toaster richColors position="top-center" />
        <NotificationManager />
        <SpeedInsights />
        {/* PWA Service Worker — offline experience (#12).
            Caches app shell + images + API responses so users can browse
            previously visited pages offline. Registered after page load
            so it doesn't block initial render.
            IMPORTANT: Skip registration on /admin routes — SW can interfere
            with admin form inputs (causes page refresh on input). */}
        <script dangerouslySetInnerHTML={{ __html: `
          if ('serviceWorker' in navigator && window.location.protocol === 'https:' && !window.location.pathname.startsWith('/admin')) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw-pwa.js')
                .then(function(reg) {
                  console.log('[PWA] Service Worker registered:', reg.scope);
                })
                .catch(function(err) {
                  console.warn('[PWA] Service Worker registration failed:', err);
                });
            });
          }
        `}} />
        </ThemeProvider>
      </body>
    </html>
  );
}
