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
    // BEFORE changing page: save current scroll position for the section
    // we're leaving. This will be restored when user navigates back.
    if (typeof window !== 'undefined') {
      const currentPage = get().currentPage
      if (currentPage !== page) {
        sectionScrollPositions[currentPage] = window.scrollY
      }
    }

    set({ currentPage: page, mobileMenuOpen: false })

    if (!isPopstate && typeof window !== 'undefined' && get().currentPage !== page) {
      const newHash = page === 'beranda' ? '' : `#${page}`
      if (window.location.hash !== newHash) {
        window.history.pushState({ page }, '', newHash || window.location.pathname)
      }
    }

    // NOTE: For FORWARD navigation (clicking menu/CTA buttons), the caller
    // (Header.handleNav, button onClick) handles scrolling — usually
    // scrollTo(0, 0) to show the new section from the top.
    // We do NOT scroll here to avoid conflicting with the caller's scroll.
    //
    // For BACK navigation (popstate), the popstate handler below restores
    // the saved scroll position — so user returns to where they were,
    // NOT the top (hero).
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
    // Use double requestAnimationFrame to ensure the new section's DOM
    // is fully rendered before we try to scroll to the saved position.
    // Single rAF can fire before React finishes mounting the new section,
    // causing the scroll to be lost (page is too short to scroll to 800px).
    if (wasModalOpen) {
      wasModalOpen = false
      const target = savedScrollY
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.scrollTo(0, target)
        })
      })
    } else {
      const saved = sectionScrollPositions[page]
      const target = saved !== undefined ? saved : 0
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.scrollTo(0, target)
        })
      })
    }

    setTimeout(() => { isPopstate = false }, 0)
  })

  // On initial load, check if there's a hash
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
