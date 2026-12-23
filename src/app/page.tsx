'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, useEffect, useCallback, Suspense, lazy, useSyncExternalStore } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { useAppStore, type PageSection } from '@/store/useAppStore'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import WhatsAppButton from '@/components/layout/WhatsAppButton'
import LiveAnnouncement from '@/components/layout/LiveAnnouncement'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Toaster } from '@/components/ui/sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { CommentPanel } from '@/components/social/CommentPanel'

// BerandaSection is the default/largest — load eagerly (above the fold)
import BerandaSection from '@/components/sections/BerandaSection'

// All other sections — lazy loaded (code splitting).
// Only the active section's chunk is downloaded, reducing initial bundle by ~80%.
const ProfilSection = lazy(() => import('@/components/sections/ProfilSection'))
const ProgramSection = lazy(() => import('@/components/sections/ProgramSection'))
const BeritaSection = lazy(() => import('@/components/sections/BeritaSection'))
const PrestasiSection = lazy(() => import('@/components/sections/PrestasiSection'))
const GaleriSection = lazy(() => import('@/components/sections/GaleriSection'))
const PengumumanSection = lazy(() => import('@/components/sections/PengumumanSection'))
const PPDBSection = lazy(() => import('@/components/sections/PPDBSection'))
const DownloadSection = lazy(() => import('@/components/sections/DownloadSection'))
const UnduhApkSection = lazy(() => import('@/components/sections/UnduhApkSection'))
const DakwahSection = lazy(() => import('@/components/sections/DakwahSection'))
const KelembagaanSection = lazy(() => import('@/components/sections/KelembagaanSection'))
const AlumniSection = lazy(() => import('@/components/sections/AlumniSection'))
const WaliSantriSection = lazy(() => import('@/components/sections/WaliSantriSection'))
const KontakSection = lazy(() => import('@/components/sections/KontakSection'))
const FAQSection = lazy(() => import('@/components/sections/FAQSection'))
const SearchSection = lazy(() => import('@/components/sections/SearchSection'))

// Hardcoded Indonesian section labels — i18n ID/EN feature removed.
import { SECTION_LABELS } from '@/lib/section-labels'

// Loading fallback — minimal skeleton while section chunk loads.
// min-h-[60vh] reserves vertical space so the footer / WhatsApp button
// don't shift up→down when the real section swaps in (CLS mitigation).
function SectionLoading() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[60vh]">
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-1 w-20 mx-auto rounded-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  )
}

function SectionRenderer() {
  const { currentPage, setCurrentPage } = useAppStore()

  // Section order for swipe navigation — matches nav menu order.
  // Swipe left → next section, swipe right → previous section.
  const sectionOrder = [
    'beranda', 'profil', 'program', 'kelembagaan',
    'berita', 'pengumuman', 'prestasi', 'galeri', 'dakwah',
    'ppdb', 'wali-santri', 'alumni', 'faq', 'download', 'unduh-apk', 'kontak',
  ] as const
  // Catatan: 'unduh-apk' (Pusat Unduhan Aplikasi SIMADIN) tidak ada di menu nav —
  // diakses via tautan footer "Unduh Aplikasi" (#unduh-apk) atau swipe setelah Download.

  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    const currentIdx = sectionOrder.indexOf(currentPage as typeof sectionOrder[number])
    if (currentIdx === -1) return

    // 'unduh-apk' belum ada di union PageSection (store) → cast terkendali,
    // sama seperti tautan footer "Unduh Aplikasi".
    if (direction === 'left' && currentIdx < sectionOrder.length - 1) {
      // Swipe left → next section
      setCurrentPage(sectionOrder[currentIdx + 1] as PageSection)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (direction === 'right' && currentIdx > 0) {
      // Swipe right → previous section
      setCurrentPage(sectionOrder[currentIdx - 1] as PageSection)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [currentPage, setCurrentPage])

  const sections: Record<string, React.ReactNode> = {
    beranda: <BerandaSection />,
    profil: <ProfilSection />,
    program: <ProgramSection />,
    berita: <BeritaSection />,
    prestasi: <PrestasiSection />,
    galeri: <GaleriSection />,
    pengumuman: <PengumumanSection />,
    ppdb: <PPDBSection />,
    download: <DownloadSection />,
    'unduh-apk': <UnduhApkSection />,
    dakwah: <DakwahSection />,
    kelembagaan: <KelembagaanSection />,
    alumni: <AlumniSection />,
    'wali-santri': <WaliSantriSection />,
    kontak: <KontakSection />,
    faq: <FAQSection />,
    search: <SearchSection />,
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={currentPage}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        // Swipe navigation — drag left/right to change section.
        // Only enabled on mobile (lg:hidden container would conflict on desktop).
        // drag="x" with dragConstraints={0} snaps back after drag.
        // dragElastic=0.2 = subtle resistance, not too sensitive.
        // Threshold: 80px horizontal drag triggers section change.
        className="swipe-nav-container"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={(_, info) => {
          const SWIPE_THRESHOLD = 80
          if (info.offset.x < -SWIPE_THRESHOLD) {
            handleSwipe('left')
          } else if (info.offset.x > SWIPE_THRESHOLD) {
            handleSwipe('right')
          }
        }}
      >
        <Suspense fallback={<SectionLoading />}>
          {sections[currentPage] || <BerandaSection />}
        </Suspense>
      </motion.div>
    </AnimatePresence>
  )
}

export default function Home() {
  const { currentPage } = useAppStore()
  // mounted state — prevents hydration mismatch (error 418) caused by
  // React Query's client-side cache. On server, useQuery returns isLoading=true
  // (skeleton shows). On client hydration, if cached data exists, isLoading=false
  // (real content shows). This difference = hydration mismatch.
  // Fix: render a minimal skeleton on server + first client render, then
  // swap to real content after mount. SSR-safe, no mismatch possible.
  //
  // useSyncExternalStore is the React-recommended pattern for reading
  // client-only state without triggering the "setState in effect" lint.
  // It returns false on server (getServerSnapshot) and true on client.
  const mounted = useSyncExternalStore(
    () => () => {}, // subscribe (no-op, we only need the snapshot)
    () => true,     // getClientSnapshot — always true on client
    () => false    // getServerSnapshot — always false on server
  )

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Cache data for 5 minutes — prevents refetch on navigation back
            staleTime: 5 * 60 * 1000,
            gcTime: 10 * 60 * 1000, // garbage collect after 10 min (was cacheTime)
            retry: 1,
            refetchOnWindowFocus: false, // don't refetch when user switches tabs
          },
        },
      })
  )

  // Defense-in-depth: ensure the page is scrolled to top on FIRST mount only.
  // The inline script in layout.tsx already handles this BEFORE React hydrates,
  // but this useEffect catches edge cases:
  //   - React hydration might shift layout (images, fonts loading) causing
  //     the viewport to drift after hydration completes.
  //   - Some browsers (older Safari, Facebook WebView) don't fully respect
  //     history.scrollRestoration = 'manual'.
  // Runs ONCE on mount — does NOT run on subsequent page state changes
  // (those are handled by Header's handleNav with smooth scroll).
  useEffect(() => {
    // Use scrollTop directly (instant) — NOT window.scrollTo({behavior:'smooth'})
    // because CSS scroll-behavior:smooth would animate it.
    if (typeof window !== 'undefined') {
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0 // Safari
    }
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      {/* MotionConfig — respect user's prefers-reduced-motion setting.
          If user has reduced motion enabled (OS setting), all framer-motion
          animations are reduced to instant transitions. */}
      <MotionConfig reducedMotion="user">
      {/* min-h-screen-fb-safe uses 100dvh (dynamic viewport height) when supported.
          This is critical for Facebook In-App Browser, Instagram, TikTok WebView,
          which all render top/bottom toolbars that eat into 100vh.
          100dvh adjusts to the *visible* area only — no more clipped content. */}
      <div className="min-h-screen-fb-safe flex flex-col bg-background overflow-x-clip page-reveal">
        {/* Skip to main content — keyboard accessibility (Tab key reveals link) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#003527] focus:text-white focus:rounded-lg focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>
        <Header />
        <LiveAnnouncement />
        {/* Padding-bottom reserves space for the mobile bottom nav (h-14 = 3.5rem)
            PLUS the iOS home indicator / Facebook in-app browser bottom toolbar
            (env(safe-area-inset-bottom)). On lg+ the bottom nav is hidden so
            padding resets to 0 (handled in .fb-safe-bottom media query).
            Without this, content gets hidden behind the nav in FB/IG/TikTok WebView. */}
        <main
          id="main-content"
          className="fb-safe-bottom flex-1 w-full overflow-x-clip"
          tabIndex={-1}
        >
          {/* mounted check prevents hydration mismatch (error 418).
              On server + first client render: show loading skeleton.
              After mount: render full section content with React Query data.
              This ensures server HTML matches client's first render. */}
          {mounted ? (
            <>
              {/* sr-only h1 for screen readers — announces current section */}
              <h1 className="sr-only">
                {SECTION_LABELS[currentPage] || SECTION_LABELS.beranda} — MDTA Miftahul Ulum 01
              </h1>
              {/* aria-live region — announces section transitions to screen readers.
                  When currentPage changes, the message updates and polite assertiveness
                  queues the announcement without interrupting the user. */}
              <div aria-live="polite" className="sr-only">
                Memuat {SECTION_LABELS[currentPage] || SECTION_LABELS.beranda}
              </div>
              <Breadcrumbs />
              <SectionRenderer />
            </>
          ) : <SectionLoading />}
        </main>
        <Footer />
        <WhatsAppButton />
        {/* Floating Comment Panel — mounted once at root.
            Opens when user clicks "Komentar" on any news/dakwah card.
            Reads state from useCommentStore so only one panel can exist app-wide. */}
        <CommentPanel />
      </div>
      <Toaster position="top-right" richColors />
      </MotionConfig>
    </QueryClientProvider>
  )
}
