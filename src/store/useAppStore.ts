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
// When user opens an article modal (berita/dakwah), we save their current
// scroll position. When they press back to close the modal, we restore
// that position — so they land exactly where they were in the article list,
// NOT at the top (hero). This is critical for UX: user doesn't lose their
// place in the list after reading an article.
let savedScrollY = 0
let wasModalOpen = false

/**
 * Call this BEFORE opening a modal (article detail).
 * Saves the current scroll position so it can be restored on back.
 */
export function saveScrollForModal() {
  if (typeof window !== 'undefined') {
    savedScrollY = window.scrollY
    wasModalOpen = true
  }
}

/**
 * Call this when a modal is closed programmatically (not via back button).
 */
export function clearModalFlag() {
  wasModalOpen = false
}

// Track if we're in the middle of a popstate (back button) event.
let isPopstate = false

export const useAppStore = create<AppState>((set, get) => ({
  currentPage: 'beranda',
  searchQuery: '',
  mobileMenuOpen: false,

  setCurrentPage: (page) => {
    set({ currentPage: page, mobileMenuOpen: false })

    if (!isPopstate && typeof window !== 'undefined' && get().currentPage !== page) {
      const newHash = page === 'beranda' ? '' : `#${page}`
      if (window.location.hash !== newHash) {
        window.history.pushState({ page }, '', newHash || window.location.pathname)
      }
    }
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
    // - If a modal was open (article detail), we're closing it via back button.
    //   → Restore the saved scroll position (user lands where they were in the list).
    // - If no modal was open, this is a section navigation (Berita → Beranda).
    //   → Scroll to top (user expects to see the top of the new section).
    if (wasModalOpen) {
      wasModalOpen = false
      // Restore scroll position — use requestAnimationFrame to ensure
      // the modal close animation has started before scrolling.
      requestAnimationFrame(() => {
        window.scrollTo(0, savedScrollY)
      })
    } else {
      window.scrollTo(0, 0)
    }

    setTimeout(() => { isPopstate = false }, 0)
  })

  // On initial load, check if there's a hash and set the page accordingly
  const initialHash = window.location.hash.replace('#', '')
  if (initialHash) {
    const validPages: PageSection[] = [
      'beranda', 'profil', 'program', 'berita', 'prestasi', 'galeri',
      'pengumuman', 'ppdb', 'download', 'dakwah', 'kelembagaan',
      'alumni', 'wali-santri', 'kontak', 'faq', 'search',
    ]
    if (validPages.includes(initialHash as PageSection)) {
      useAppStore.setState({ currentPage: initialHash as PageSection })
    }
  }
}
