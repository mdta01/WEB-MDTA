'use client'

import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Menu, Search, Home, Info, BookOpen, Newspaper, Award,
  Image as ImageIcon, Megaphone, GraduationCap, HelpCircle, Download,
  BookMarked, Building2, Users, Phone, Mail, X,
} from 'lucide-react'
import { useAppStore, type PageSection } from '@/store/useAppStore'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import { SmartImage, pickImage } from '@/components/ui/smart-image'
import { LQIP } from '@/lib/lqip'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type NavItem = { labelKey: string; page: PageSection; icon: React.ElementType }

// Nav labels are dictionary keys (e.g. 'section.berita') translated via t()
// so the whole menu switches between Bahasa Indonesia and English.
const navGroups: { groupKey: string; items: NavItem[] }[] = [
  {
    groupKey: 'nav.group.main',
    items: [
      { labelKey: 'section.beranda', page: 'beranda', icon: Home },
      { labelKey: 'section.profil', page: 'profil', icon: Info },
      { labelKey: 'section.program', page: 'program', icon: BookOpen },
      { labelKey: 'section.kelembagaan', page: 'kelembagaan', icon: Building2 },
    ],
  },
  {
    groupKey: 'nav.group.info',
    items: [
      { labelKey: 'section.berita', page: 'berita', icon: Newspaper },
      { labelKey: 'section.pengumuman', page: 'pengumuman', icon: Megaphone },
      { labelKey: 'section.prestasi', page: 'prestasi', icon: Award },
      { labelKey: 'section.galeri', page: 'galeri', icon: ImageIcon },
      { labelKey: 'section.dakwah', page: 'dakwah', icon: BookMarked },
    ],
  },
  {
    groupKey: 'nav.group.services',
    items: [
      { labelKey: 'section.ppdb', page: 'ppdb', icon: GraduationCap },
      { labelKey: 'section.wali-santri', page: 'wali-santri', icon: Users },
      { labelKey: 'section.alumni', page: 'alumni', icon: Users },
      { labelKey: 'section.faq', page: 'faq', icon: HelpCircle },
      { labelKey: 'section.download', page: 'download', icon: Download },
      { labelKey: 'section.kontak', page: 'kontak', icon: Phone },
    ],
  },
]

export default function Header() {
  const { currentPage, setCurrentPage, setSearchQuery } = useAppStore()
  const { t } = useLanguage()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetch('/api/settings').then(r => r.json()),
  })
  const settings = Array.isArray(settingsData) ? settingsData : (settingsData?.settings || [])
  const getSetting = (key: string) => settings.find((s: { key: string }) => s.key === key)?.value || ''

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleNav = (page: PageSection) => {
    setCurrentPage(page)
    setMobileOpen(false)
    // Forward navigation: scroll to top of new section.
    // Back navigation is handled by store's popstate handler (scroll restoration).
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSearch = () => {
    setSearchQuery('')
    setCurrentPage('search')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const madrasahName = getSetting('madrasah_name') || 'MDTA Miftahul Ulum 01'
  const madrasahSubtitle = getSetting('madrasah_subtitle') || 'Madrasah Diniyah Takmiliyah Awaliyah'
  // Use WebP default (63% smaller than PNG) — API override still supported via pickImage.
  const madrasahLogo = pickImage(getSetting('madrasah_logo') || undefined, '/images/logo-madin-warna.webp')

  return (
    <>
    <header
      className={`sticky top-0 z-50 transition-all duration-500 bg-[#ffffff] border-b border-[#e4e2de] ${
        scrolled ? 'shadow-premium-lg' : 'shadow-sm'
      }`}
    >
      {/* Subtle top accent line */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-[#cca72f]/60 to-transparent" />

      {/* Main header */}
      <div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-16">
            {/* Logo & Name — min-w-0 + truncate prevents name overflow into
                action buttons on small screens (was causing toggle collision). */}
            <button
              onClick={() => handleNav('beranda')}
              className="flex items-center gap-2 sm:gap-3 group min-w-0 flex-1 sm:flex-initial"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 group-hover:scale-110 group-active:scale-95 transition-all duration-300 shrink-0">
                <SmartImage
                  src={madrasahLogo}
                  fallbackSrc="/images/logo-madin-warna.webp"
                  blurDataURL={LQIP['logo-madin-warna']}
                  alt={`Logo ${madrasahName}`}
                  fill
                  objectFit="contain"
                  className="object-contain"
                  loading="eager"
                  fetchPriority="high"
                  noFade
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-xs sm:text-sm md:text-base leading-tight uppercase tracking-wide text-[#003527] dark:text-[#f5f5f0] group-hover:text-[#895033] dark:group-hover:text-[#ffe088] transition-colors duration-300 truncate">
                  {madrasahName}
                </span>
                {/* Subtitle — show skeleton while settingsLoading to prevent
                    fallback "Awaliyah" (without 'w') from briefly appearing before
                    the DB value "Awwaliyah" (with 'w') loads. */}
                {settingsLoading ? (
                  <span className="hidden sm:block h-3 w-44 skeleton-premium rounded" aria-hidden />
                ) : (
                  <span className="text-[#404944] dark:text-[#d8d8d2] text-[10px] md:text-xs hidden sm:block truncate">
                    {madrasahSubtitle}
                  </span>
                )}
              </div>
            </button>

            {/* Action buttons — search + theme toggle (mobile bottom nav handles menu).
                Order: [Search] [ThemeToggle] [Menu(lg+)]
                Touch targets are min 40x40 (mobile) / 44x44 (sm+) with gap-1.5
                to prevent the toggle from colliding with the madrasah name. */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSearch}
                aria-label={t('common.search')}
                className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] dark:text-[#f5f5f0] dark:hover:bg-[#064e3b]/30 h-10 w-10 sm:h-11 sm:w-11 rounded-full transition-all duration-300"
              >
                <Search className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              </Button>
              <ThemeToggle />
              <LanguageSwitcher />
              {/* Hamburger menu — hidden on mobile (use bottom nav), visible on desktop */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('header.openMenu')}
                    className="hidden lg:flex text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] dark:text-[#f5f5f0] dark:hover:bg-[#064e3b]/30 hover:scale-110 h-11 w-11 rounded-full transition-all duration-300"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[85vw] max-w-sm bg-[#fbf9f5] text-[#1b1c1a] border-l border-[#e4e2de] p-0 flex flex-col">
                  <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>

                  {/* Header — emerald dengan pattern (konsisten dengan hero/footer) */}
                  <div className="relative bg-gradient-to-br from-[#003527] to-[#064e3b] p-5 border-b border-[#064e3b] overflow-hidden shrink-0">
                    {/* Kraton pattern overlay */}
                    <div className="absolute inset-0 kraton-pattern opacity-[0.06] pointer-events-none" aria-hidden />
                    {/* Top gold strip */}
                    <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#cca72f] to-transparent" />
                    {/* Close button */}
                    <button
                      onClick={() => setMobileOpen(false)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-[#b0f0d6] hover:text-white transition-colors z-10"
                      aria-label={t('header.closeMenu')}
                    >
                      <X className="h-4 w-4" />
                    </button>
                    {/* Logo + name */}
                    <div className="relative flex items-center gap-3">
                      <div className="w-12 h-12 shrink-0">
                        <SmartImage
                          src={madrasahLogo}
                          fallbackSrc="/images/logo-madin-warna.webp"
                          blurDataURL={LQIP['logo-madin-warna']}
                          alt="Logo"
                          fill
                          objectFit="contain"
                          className="object-contain"
                          loading="lazy"
                          noFade
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm uppercase tracking-wide leading-tight text-white">{madrasahName}</p>
                        <p className="text-[10px] text-[#ffe088]/80 mt-0.5">{madrasahSubtitle}</p>
                      </div>
                    </div>
                  </div>

                  {/* Nav items — parchment bg (konsisten dengan halaman utama) */}
                  <div className="flex-1 overflow-y-auto py-3 bg-[#fbf9f5]">
                    {navGroups.map((group) => (
                      <div key={group.groupKey} className="mb-3">
                        {/* Group label — gold accent */}
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#895033] px-5 py-2">
                          {t(group.groupKey)}
                        </p>
                        {/* Nav items */}
                        {group.items.map((item) => {
                          const Icon = item.icon
                          const isActive = currentPage === item.page
                          return (
                            <button
                              key={item.page}
                              onClick={() => handleNav(item.page)}
                              className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-all relative ${
                                isActive
                                  ? 'bg-[#003527] text-white shadow-premium'
                                  : 'text-[#003527] hover:bg-[#f5f3ef] hover:text-[#064e3b]'
                              }`}
                            >
                              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#ffe088]' : 'text-[#003527]/70'}`} />
                              <span>{t(item.labelKey)}</span>
                              {/* Active indicator — gold left bar */}
                              {isActive && (
                                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r bg-[#cca72f]" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>

                  {/* Footer — emerald (konsisten dengan footer utama) */}
                  <div className="border-t border-[#e4e2de] bg-[#003527] p-4 space-y-2 shrink-0">
                    <a
                      href={`tel:${getSetting('madrasah_phone') || ''}`}
                      className="flex items-center gap-2.5 text-xs text-[#b0f0d6] hover:text-[#ffe088] transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#064e3b]/60 flex items-center justify-center shrink-0">
                        <Phone className="h-3 w-3 text-[#cca72f]" />
                      </div>
                      <span className="truncate">{getSetting('madrasah_phone') || '(021) 123-4567'}</span>
                    </a>
                    <a
                      href={`mailto:${getSetting('madrasah_email') || ''}`}
                      className="flex items-center gap-2.5 text-xs text-[#b0f0d6] hover:text-[#ffe088] transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#064e3b]/60 flex items-center justify-center shrink-0">
                        <Mail className="h-3 w-3 text-[#cca72f]" />
                      </div>
                      <span className="truncate">{getSetting('madrasah_email') || 'info@mdta.sch.id'}</span>
                    </a>
                    <div className="pt-2 mt-2 border-t border-[#064e3b]/30 text-center">
                      <p className="text-[10px] text-[#b0f0d6]/60">
                        © {new Date().getFullYear()} {madrasahName}
                      </p>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>

    {/* Mobile Bottom Navigation — fixed at bottom, always accessible when scrolling.
        padding-bottom: env(safe-area-inset-bottom) pushes the nav above the iOS home
        indicator AND above Facebook/Instagram/TikTok in-app browser bottom toolbars.
        Without this, the "Menu" button (rightmost) gets covered and users can't navigate. */}
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-[#ffffff] border-t border-[#e4e2de] shadow-premium-lg"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label={t('header.quickNav')}
    >
      {/* Top gold accent */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-[#cca72f]/60 to-transparent" />

      {/* Bottom nav — min height 56px for touch (Material Design standard).
          Label only shown on active item to reduce visual clutter.
          Inactive items show icon only (cleaner, less cramped on small screens). */}
      <div className="grid grid-cols-5 min-h-[56px]">
        {[
          { labelKey: 'section.beranda', page: 'beranda' as PageSection, icon: Home },
          { labelKey: 'section.berita', page: 'berita' as PageSection, icon: Newspaper },
          { labelKey: 'section.pengumuman', page: 'pengumuman' as PageSection, icon: Megaphone },
          { labelKey: 'section.galeri', page: 'galeri' as PageSection, icon: ImageIcon },
          { labelKey: 'common.menu', page: null, icon: Menu },
        ].map((item) => {
          const Icon = item.icon
          const isActive = item.page && currentPage === item.page
          const label = t(item.labelKey)
          return (
            <button
              key={item.labelKey}
              onClick={() => {
                if (item.page) {
                  handleNav(item.page)
                } else {
                  // Open full menu sidebar
                  setMobileOpen(true)
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative min-h-[48px] ${
                isActive
                  ? 'text-[#003527]'
                  : 'text-[#404944] hover:text-[#003527]'
              }`}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Active indicator dot */}
              {isActive && (
                <span className="absolute top-1 w-1 h-1 rounded-full bg-[#cca72f]" aria-hidden />
              )}
              <Icon className={`h-5 w-5 ${isActive ? 'text-[#003527]' : 'text-[#404944]/80'}`} />
              {/* Label only on active item — reduces clutter on small screens.
                  Inactive items: icon only (cleaner, easier to scan). */}
              {isActive && (
                <span className="text-[10px] font-semibold leading-none">{label}</span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
    </>
  )
}
