'use client'

import { usePathname } from 'next/navigation'
import Script from 'next/script'
import { useEffect, useState } from 'react'

/**
 * AdsterraAds — non-intrusive ad integration (Popunder + SocialBar).
 *
 * Why these formats are non-intrusive:
 * - Popunder: Opens in a new tab/window when user clicks anywhere on page.
 *   Triggers at most once per user session. Takes ZERO layout space.
 * - SocialBar: Small floating notification-style widget (bottom corner).
 *   User can close it. Takes minimal layout space.
 *
 * Both are overlay formats — they do NOT insert banners into content
 * and do NOT push content around (the user's "tidak iklan responsif" request).
 *
 * Loading strategy:
 * - `strategy="lazyOnload"`: Loads AFTER the page is fully interactive.
 *   Does NOT block initial render or hydration. Does NOT affect Core Web Vitals.
 * - `data-cfasync="false"` (kept from Adsterra tag): Prevents Cloudflare
 *   Rocket Loader from delaying/re-wrapping the script.
 *
 * Exclusions:
 * - /admin routes: No ads on admin pages (would interfere with admin UX).
 * - The component returns null on admin routes, so no scripts are injected.
 *
 * @see https://support.adsterra.com/integration/popunder-script/
 * @see https://support.adsterra.com/integration/social-bar-script/
 */

// Adsterra ad tag sources (from publisher dashboard).
// These are the exact URLs provided by Adsterra — do NOT modify.
const ADSTERRA_POPUNDER_SRC =
  'https://ahuramazda.org/1/9bf81e21d0bc5abfce96574aec986731'
const ADSTERRA_SOCIALBAR_SRC =
  'https://brijmohan.org/14/94c53a3b306d3f51b2b7e3bbfea665df'

export default function AdsterraAds() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)

  // Mount-detection to ensure pathname is available client-side
  // (prevents SSR/CSR mismatch and ensures ads only load after hydration).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  // Skip on admin routes — ads should never interfere with admin operations.
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  // Don't render anything on admin, or before mount (SSR-safe).
  if (!mounted || isAdminRoute) return null

  return (
    <>
      {/* Popunder — opens new tab on user click, once per session.
          Loads lazily after page is interactive. */}
      <Script
        src={ADSTERRA_POPUNDER_SRC}
        strategy="lazyOnload"
        data-cfasync="false"
      />

      {/* SocialBar — small floating notification widget, user-dismissable.
          Loads lazily after page is interactive. */}
      <Script
        src={ADSTERRA_SOCIALBAR_SRC}
        strategy="lazyOnload"
        data-cfasync="false"
      />
    </>
  )
}
