import { create } from 'zustand'

export type PageSection = 
  | 'beranda' 
  | 'profil' 
  | 'program' 
  | 'berita' 
  | 'prestasi' 
  | 'galeri' 
  | 'pengumuman' 
  | 'ppdb' 
  | 'download' 
  | 'unduh-apk'
  | 'dakwah' 
  | 'kelembagaan' 
  | 'alumni' 
  | 'wali-santri' 
  | 'kontak'
  | 'faq'
  | 'search'

interface AppState {
  currentPage: PageSection
  searchQuery: string
  mobileMenuOpen: boolean
  
  setCurrentPage: (page: PageSection) => void
  setSearchQuery: (query: string) => void
  setMobileMenuOpen: (open: boolean) => void
}

// ============ Scroll Position Preservation ============
// Save scroll position per-section so when user navigates back,
// they return to where they were — NOT the top (hero).
//
// Example flow:
// 1. User in Beranda, scrolled to 800px (past hero)
// 2. User navigates to Berita → save Beranda: 800px
// 3. User reads articles in Berita
// 4. User presses back → go to Beranda → restore scroll to 800px
//    (NOT hero/top)
//
// Also handles modal scroll (article detail):
// - saveScrollForModal() saves scroll before opening modal
// - On back, restore that scroll position

const sectionScrollPositions: Record<string, number> = {}
let savedScrollY = 0
let wasModalOpen = false

export function saveScrollForModal() {
  if (typeof window !== 'undefined') {
    savedScrollY = window.scrollY
    wasModalOpen = true
  }
}

export function clearModalFlag() {
  wasModalOpen = false
}

let isPopstate = false

export const useAppStore = create<AppState>((set, get) => ({
  currentPage: 'beranda',
  searchQuery: '',
  mobileMenuOpen: false,

  setCurrentPage: (page) => {
    // Capture whether page actually changed BEFORE set().
    // After set(), get().currentPage === page, so checking after set
    // would always be false (bug in previous version).
    const currentPage = get().currentPage
    const pageChanged = currentPage !== page

    // BEFORE changing page: save current scroll position for the section
    // we're leaving. This will be restored when user navigates back.
    if (pageChanged && typeof window !== 'undefined') {
      sectionScrollPositions[currentPage] = window.scrollY
    }

    set({ currentPage: page, mobileMenuOpen: false })

    // Push history state so back button works (doesn't exit web).
    if (!isPopstate && pageChanged && typeof window !== 'undefined') {
      const newHash = page === 'beranda' ? '' : `#${page}`
      if (window.location.hash !== newHash) {
        window.history.pushState({ page }, '', newHash || window.location.pathname)
      }
    }

    // NOTE: For FORWARD navigation, the caller (Header.handleNav, button onClick)
    // handles scrolling — usually scrollTo(0, 0) to show the new section from the top.
    // For BACK navigation (popstate), the popstate handler below restores
    // the saved scroll position.
  },
  setSearchQuery: (query) => set({ searchQuery: query }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
}))

// ============ History Management ============
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => {
    isPopstate = true

    const page = (event.state?.page as PageSection) || 
                 (window.location.hash.replace('#', '') as PageSection) ||
                 'beranda'

    useAppStore.setState({ currentPage: page, mobileMenuOpen: false })

    // SMART SCROLL BEHAVIOR:
    // - If a modal was open (article detail), we're closing it via back.
    //   → Restore saved modal scroll position (where user was in the list).
    // - If no modal, this is section navigation (Berita → Beranda).
    //   → Restore the saved scroll position for the destination section.
    //   → If no saved position (first visit), scroll to top.
    //
    // TIMING ISSUE: Sections are lazy-loaded (lazy(() => import(...))).
    // When popstate fires and changes the page, the new section needs to be
    // fetched + mounted. requestAnimationFrame fires BEFORE the section is
    // rendered, so the page is too short to scroll to the saved position.
    // Fix: use setTimeout with 400ms delay to allow lazy-loaded section
    // to render before scrolling. Also retry once after 800ms as fallback.
    if (wasModalOpen) {
      wasModalOpen = false
      const target = savedScrollY
      // Modal close — section is already mounted, just need to wait for
      // modal unmount animation. Short delay is enough.
      requestAnimationFrame(() => {
        window.scrollTo(0, target)
      })
    } else {
      // Section navigation via back button.
      // Section is lazy-loaded — need longer delay for it to render.
      const saved = sectionScrollPositions[page]
      const target = saved !== undefined ? saved : 0
      
      if (target > 0) {
        // Retry pattern: try at 100ms, 300ms, 600ms, 1000ms
        // The section may take different times to load depending on
        // network speed and whether it's cached.
        const tryScroll = (delay: number) => {
          setTimeout(() => {
            // Check if page is tall enough to scroll to target
            if (document.body.scrollHeight > target) {
              window.scrollTo(0, target)
            } else {
              // Page too short — section not rendered yet, retry
              if (delay < 1000) {
                tryScroll(delay + 300)
              }
            }
          }, delay)
        }
        tryScroll(100)
      } else {
        // No saved position — scroll to top
        window.scrollTo(0, 0)
      }
    }

    setTimeout(() => { isPopstate = false }, 0)
  })

  // On initial load, check if there's a hash
  const initialHash = window.location.hash.replace('#', '')
  if (initialHash) {
    const validPages: PageSection[] = [
      'beranda', 'profil', 'program', 'berita', 'prestasi', 'galeri',
      'pengumuman', 'ppdb', 'download', 'unduh-apk', 'dakwah', 'kelembagaan',
      'alumni', 'wali-santri', 'kontak', 'faq', 'search',
    ]
    if (validPages.includes(initialHash as PageSection)) {
      useAppStore.setState({ currentPage: initialHash as PageSection })
    }
  }
}
