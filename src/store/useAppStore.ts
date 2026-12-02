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

// Track if we're in the middle of a popstate (back button) event.
// When true, setCurrentPage does NOT push a new history state
// (we're already going back, don't want to re-push).
let isPopstate = false

export const useAppStore = create<AppState>((set, get) => ({
  currentPage: 'beranda',
  searchQuery: '',
  mobileMenuOpen: false,

  setCurrentPage: (page) => {
    set({ currentPage: page, mobileMenuOpen: false })

    // Push history state so back button works (doesn't exit web).
    // Only push if:
    // 1. Not in a popstate event (back button already pressed)
    // 2. We're in the browser (not SSR)
    // 3. The page actually changed
    if (!isPopstate && typeof window !== 'undefined' && get().currentPage !== page) {
      // Use hash-based routing: /#berita, /#profil, etc.
      // This pushes a new history entry without full page reload.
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
// Listen for popstate (back/forward button) and update the store.
// This prevents the back button from exiting the web app — instead,
// it navigates to the previous section.
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => {
    isPopstate = true

    // Get the page from history state, or default to beranda
    const page = (event.state?.page as PageSection) || 
                 (window.location.hash.replace('#', '') as PageSection) ||
                 'beranda'

    // Update the store (without pushing a new history state)
    useAppStore.setState({ currentPage: page, mobileMenuOpen: false })

    // Scroll to top on back navigation
    window.scrollTo(0, 0)

    // Reset flag after a tick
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
