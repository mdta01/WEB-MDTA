'use client'

/**
 * AdminPanel — orchestrator panel admin.
 *
 * Bertanggung jawab atas: state tab aktif, state sidebar, tombol back Android
 * (popstate), header + sidebar, dan pemetaan section -> modul panel di ./panels/*.
 * Logika per-tab ada di modul panel masing-masing (PPDB, Wali Santri, Kontak,
 * Pengaturan, Audit, dsb); tab berbasis CRUD generik memakai CrudEntityPanel
 * dengan konfigurasi di panels/entityConfigs.
 */

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Newspaper, Megaphone, Users, GraduationCap,
  BookOpen, Trophy, ImageIcon, Calendar, FileText,
  Download, Mail, MailOpen, Lightbulb, Settings, LogOut, Menu, X, Bell,
  ChevronRight, DollarSign, Clock, Star,
  ClipboardList, History,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AdminSection } from './panels/types'
import { entityConfigs } from './panels/entityConfigs'
import DashboardPanel from './panels/DashboardPanel'
import CrudEntityPanel from './panels/CrudEntityPanel'
import PPDBPanel from './panels/PPDBPanel'
import WaliSantriPanel from './panels/WaliSantriPanel'
import { ContactMessagesPanel, SuggestionsPanel } from './panels/KontakPanel'
import NewsletterPanel from './panels/NewsletterPanel'
import PushNotifPanel from './panels/PushNotifPanel'
import AuditPanel from './panels/AuditPanel'
import PengaturanPanel from './panels/PengaturanPanel'

// --- Types ---

interface NavItem {
  id: AdminSection
  label: string
  icon: React.ReactNode
  group?: string
}

// --- Navigation Config ---

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'news', label: 'Kelola Berita', icon: <Newspaper className="h-4 w-4" />, group: 'Konten' },
  { id: 'announcements', label: 'Kelola Pengumuman', icon: <Megaphone className="h-4 w-4" />, group: 'Konten' },
  { id: 'dakwah', label: 'Kelola Dakwah', icon: <BookOpen className="h-4 w-4" />, group: 'Konten' },
  { id: 'events', label: 'Kelola Agenda/Kegiatan', icon: <Calendar className="h-4 w-4" />, group: 'Konten' },
  { id: 'gallery', label: 'Kelola Galeri', icon: <ImageIcon className="h-4 w-4" />, group: 'Konten' },
  { id: 'downloads', label: 'Kelola Download', icon: <Download className="h-4 w-4" />, group: 'Konten' },
  { id: 'faqs', label: 'Kelola FAQ', icon: <FileText className="h-4 w-4" />, group: 'Konten' },
  { id: 'teachers', label: 'Kelola Guru', icon: <Users className="h-4 w-4" />, group: 'Akademik' },
  { id: 'students', label: 'Kelola Santri', icon: <GraduationCap className="h-4 w-4" />, group: 'Akademik' },
  { id: 'programs', label: 'Kelola Program', icon: <BookOpen className="h-4 w-4" />, group: 'Akademik' },
  { id: 'schedules', label: 'Kelola Jadwal', icon: <Clock className="h-4 w-4" />, group: 'Akademik' },
  { id: 'achievements', label: 'Kelola Prestasi', icon: <Trophy className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'testimonials', label: 'Kelola Testimoni', icon: <Star className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'alumni', label: 'Kelola Alumni', icon: <GraduationCap className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'payments', label: 'Kelola Pembayaran', icon: <DollarSign className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'ppdb', label: 'Pendaftaran', icon: <ClipboardList className="h-4 w-4" />, group: 'Pendaftaran' },
  { id: 'wali-santri', label: 'Wali Santri', icon: <Users className="h-4 w-4" />, group: 'Pendaftaran' },
  { id: 'contact-messages', label: 'Pesan Kontak', icon: <Mail className="h-4 w-4" />, group: 'Pesan' },
  { id: 'suggestions', label: 'Kritik & Saran', icon: <Lightbulb className="h-4 w-4" />, group: 'Pesan' },
  { id: 'newsletter', label: 'Newsletter', icon: <MailOpen className="h-4 w-4" />, group: 'Pesan' },
  { id: 'push-notif', label: 'Push Notifikasi', icon: <Bell className="h-4 w-4" />, group: 'Sistem' },
  { id: 'audit', label: 'Riwayat Audit', icon: <History className="h-4 w-4" />, group: 'Sistem' },
  { id: 'settings', label: 'Pengaturan Website', icon: <Settings className="h-4 w-4" />, group: 'Sistem' },
]

// --- Main AdminPanel Component ---

interface AdminPanelProps {
  adminName?: string
  onLogout?: () => void
}

export default function AdminPanel({ adminName: adminNameProp, onLogout }: AdminPanelProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const adminName = adminNameProp || 'Admin'

  // Use refs to track current state inside popstate handler (avoids re-running effect)
  const activeSectionRef = useRef<AdminSection>('dashboard')
  const sidebarOpenRef = useRef(false)

  // Keep refs in sync with state
  useEffect(() => {
    activeSectionRef.current = activeSection
  }, [activeSection])
  useEffect(() => {
    sidebarOpenRef.current = sidebarOpen
  }, [sidebarOpen])

  // Manage sidebar transform via direct DOM manipulation (not Tailwind utilities).
  // Tailwind v4 uses CSS `translate` property which has inconsistent behavior in
  // TWA WebView. Using `transform: translateX()` via inline style is more reliable.
  useEffect(() => {
    const sidebar = document.getElementById('admin-sidebar')
    if (!sidebar) return

    const updateTransform = () => {
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches
      if (isDesktop) {
        // Desktop: sidebar is static, no transform needed
        sidebar.style.transform = 'none'
      } else {
        // Mobile: slide in/out based on sidebarOpen
        sidebar.style.transform = sidebarOpen ? 'translateX(0)' : 'translateX(-100%)'
      }
    }

    updateTransform()
    window.addEventListener('resize', updateTransform)
    return () => window.removeEventListener('resize', updateTransform)
  }, [sidebarOpen])

  // Handle Android back button (TWA DelegationService forwards back press to web)
  // This effect runs ONCE on mount (empty deps) to set up the popstate listener.
  // It uses refs to read current state, so it doesn't re-run on every state change.
  useEffect(() => {
    // Push initial state so back button doesn't exit app immediately
    window.history.pushState({ adminInit: true }, '')

    const handlePopState = () => {
      // Read current state from refs (not from closure)
      if (sidebarOpenRef.current) {
        // Sidebar is open → close it (stay in app)
        setSidebarOpen(false)
        window.history.pushState({ adminInit: true }, '')
      } else if (activeSectionRef.current !== 'dashboard') {
        // Not on dashboard → go back to dashboard (stay in app)
        setActiveSection('dashboard')
        window.history.pushState({ adminInit: true }, '')
      }
      // If on dashboard with sidebar closed → don't re-push, let app exit
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, []) // EMPTY deps — run once only

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    if (onLogout) {
      onLogout()
    } else {
      window.location.href = '/admin'
    }
  }

  const handleNavigate = (section: string) => {
    setActiveSection(section as AdminSection)
    setSidebarOpen(false)
  }

  // Get breadcrumb
  const getBreadcrumb = () => {
    const item = navItems.find((n) => n.id === activeSection)
    return item?.label || 'Dashboard'
  }

  // Render content — setiap tab dirender dari modul panel di ./panels/*
  const renderContent = () => {
    if (activeSection === 'dashboard') {
      return <DashboardPanel onNavigate={handleNavigate} />
    }
    if (activeSection === 'ppdb') {
      return <PPDBPanel />
    }
    if (activeSection === 'wali-santri') {
      return <WaliSantriPanel />
    }
    if (activeSection === 'contact-messages') {
      return <ContactMessagesPanel />
    }
    if (activeSection === 'suggestions') {
      return <SuggestionsPanel />
    }
    if (activeSection === 'newsletter') {
      return <NewsletterPanel />
    }
    if (activeSection === 'push-notif') {
      return <PushNotifPanel />
    }
    if (activeSection === 'audit') {
      return <AuditPanel />
    }
    if (activeSection === 'settings') {
      return <PengaturanPanel />
    }
    const config = entityConfigs[activeSection]
    if (config) {
      return <CrudEntityPanel config={config} />
    }
    return <DashboardPanel onNavigate={handleNavigate} />
  }

  // Group nav items
  const groupedNav: { group: string; items: NavItem[] }[] = []
  let currentGroup = '__none__'
  navItems.forEach((item) => {
    const group = item.group || ''
    if (group !== currentGroup) {
      groupedNav.push({ group, items: [item] })
      currentGroup = group
    } else {
      groupedNav[groupedNav.length - 1].items.push(item)
    }
  })

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-[#fbf9f5]">
      {/* Sidebar Overlay (mobile) */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar — fixed full-height on desktop, slide-in drawer on mobile.
          Uses inline style for transform (not Tailwind translate utilities)
          because Tailwind v4's translate uses CSS `translate` property
          which has inconsistent behavior in TWA WebView.
          On desktop (lg+), sidebar is always visible (static, no transform). */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-[80vw] max-w-[280px] bg-[#003527] text-white transition-all duration-300 ease-out lg:static lg:h-screen lg:z-auto lg:w-64 shrink-0 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto'
        }`}
      >
        {/* Kraton pattern overlay */}
        <div className="absolute inset-0 kraton-pattern opacity-[0.07] pointer-events-none" aria-hidden />
        <div className="relative flex flex-col h-full">
          {/* Logo — fixed at top, tidak scroll */}
          <div className="p-3 lg:p-4 border-b border-[#064e3b] shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 lg:gap-3 min-w-0">
                <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-lg overflow-hidden shadow shrink-0">
                  <img src="/images/logo-madin-warna.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-xs lg:text-sm leading-tight truncate">MDTA Miftahul Ulum</p>
                  <p className="text-[#ffe088] text-[10px] lg:text-xs">Admin Panel</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-[#b0f0d6] hover:text-white hover:bg-[#064e3b] h-8 w-8 shrink-0"
                onClick={() => setSidebarOpen(false)}
                aria-label="Tutup menu navigasi"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Navigation — scroll sendiri, tidak ikut halaman */}
          <div className="flex-1 overflow-y-auto py-2 min-h-0 overscroll-contain">
            <div className="px-2 lg:px-3">
              {groupedNav.map((group) => (
                <div key={group.group || 'main'} className="mb-1">
                  {group.group && (
                    <p className="text-[#ffe088]/70 text-[10px] font-semibold uppercase tracking-wider px-3 py-2 mt-1 hidden sm:block">
                      {group.group}
                    </p>
                  )}
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        activeSection === item.id
                          ? 'active-nav-pill bg-[#064e3b] text-[#ffe088] font-medium'
                          : 'text-[#b0f0d6] hover:bg-[#064e3b]/30 hover:text-white active:bg-[#064e3b]/50'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* User & Logout — fixed at bottom, tidak scroll */}
          <div className="p-3 lg:p-4 border-t border-[#064e3b] shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0">
                  <img src="/images/logo-madin-warna.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs lg:text-sm font-medium truncate">{adminName || 'Admin'}</p>
                  <p className="text-[10px] lg:text-xs text-[#ffe088]/70">Administrator</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-[#ffe088] hover:text-white hover:bg-[#064e3b] h-8 w-8 shrink-0"
                onClick={handleLogout}
                title="Logout"
                aria-label="Keluar dari panel admin"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
            <a
              href="/"
              className="flex items-center gap-2 text-xs text-[#b0f0d6] hover:text-[#ffe088] transition-colors"
            >
              ← Kembali ke Website
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content — full height, internal scroll (sidebar stays fixed) */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        {/* Top Bar — fixed at top of main content (not window) */}
        <header className="shrink-0 z-30 bg-[#fbf9f5]/95 backdrop-blur-md border-b border-[#e4e2de]/30 shadow-sm">
          <div className="flex items-center justify-between h-12 lg:h-14 px-2 sm:px-4 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-9 w-9 shrink-0"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-1.5 text-xs lg:text-sm text-[#404944] min-w-0">
                <LayoutDashboard className="h-4 w-4 shrink-0 hidden sm:block" />
                <span className="hidden sm:inline">Admin</span>
                <ChevronRight className="h-3 w-3 shrink-0 hidden sm:block" />
                <span className="text-[#1b1c1a] font-medium truncate">{getBreadcrumb()}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <a href="/" target="_blank" rel="noopener noreferrer">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de] h-8 px-2 sm:px-3"
                >
                  <span className="hidden sm:inline">Lihat Website</span>
                  <span className="sm:hidden text-xs">Web</span>
                </Button>
              </a>
              <div className="hidden md:flex items-center gap-2 text-sm text-[#404944]">
                <div className="w-7 h-7 rounded-full bg-[#003527]/15 flex items-center justify-center text-[#003527] font-bold text-xs">
                  {(adminName || 'A').charAt(0).toUpperCase()}
                </div>
                <span className="truncate max-w-[100px]">{adminName || 'Admin'}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="text-[#ba1a1a] hover:text-[#ba1a1a] hover:bg-[#ba1a1a]/10 border-[#ba1a1a]/30 h-8 px-2 sm:px-3"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">Keluar</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Page Content — scrolls independently, sidebar + topbar stay fixed */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-y-auto overflow-x-hidden overscroll-contain">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
