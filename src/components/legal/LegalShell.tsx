import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react'
import { db } from '@/lib/db'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

/**
 * Shell bersama untuk halaman legal (Kebijakan Privasi, Syarat & Ketentuan).
 * Server Component murni — TIDAK memakai TanStack Query (QueryClientProvider
 * hanya ter-mount di SPA root page), jadi aman dipakai di route standalone.
 *
 * Halaman legal harus mudah ditemukan reviewer AdSense: URL crawlable,
 * konten lengkap Bahasa Indonesia, link balik ke beranda.
 */
export async function LegalShell({
  title,
  subtitle,
  updatedAt,
  icon,
  children,
}: {
  title: string
  subtitle: string
  updatedAt: string
  icon: 'shield' | 'file'
  children: ReactNode
}) {
  let madrasahName = 'MDTA Miftahul Ulum 01'
  let madrasahSubtitle = 'Madrasah Diniyah Takmiliyah Awwaliyah'
  try {
    const settings = await db.siteSetting.findMany()
    const map = new Map(settings.map((s) => [s.key, s.value]))
    if (map.get('madrasah_name')) madrasahName = map.get('madrasah_name') as string
    if (map.get('madrasah_subtitle')) madrasahSubtitle = map.get('madrasah_subtitle') as string
  } catch {
    // DB tidak tersedia — pakai default.
  }

  const Icon = icon === 'shield' ? ShieldCheck : FileText

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf9f5] text-[#1b1c1a] font-body">
      {/* ============ Header sederhana ============ */}
      <header className="sticky top-0 z-40 bg-[#ffffff] border-b border-[#e4e2de] shadow-sm">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-[#cca72f]/60 to-transparent" aria-hidden />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-16">
            <Link href="/" className="flex items-center gap-2.5 group min-w-0">
              <span className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0">
                <Image
                  src="/images/logo-madin-warna.webp"
                  alt={`Logo ${madrasahName}`}
                  fill
                  sizes="40px"
                  className="object-contain"
                  priority
                />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-xs sm:text-sm md:text-base leading-tight uppercase tracking-wide text-[#003527] truncate">
                  {madrasahName}
                </span>
                <span className="block text-[#404944] text-[10px] md:text-xs truncate">{madrasahSubtitle}</span>
              </span>
            </Link>
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-full border border-[#e4e2de] bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#003527] hover:bg-[#f5f3ef] hover:border-[#cca72f]/40 transition-all shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </header>

      {/* ============ Konten ============ */}
      <main id="main-content" className="flex-1">
        {/* Hero */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-[#003527] text-white">
          <div className="absolute inset-0 kraton-pattern opacity-[0.06] pointer-events-none" aria-hidden />
          <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#cca72f] to-transparent" aria-hidden />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative">
            <div className="flex items-center gap-3 mb-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#cca72f]/20 border border-[#cca72f]/30">
                <Icon className="h-5 w-5 text-[#ffe088]" />
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-[#ffe088]">Dokumen Resmi</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold leading-tight max-w-2xl">{title}</h1>
            <p className="mt-3 text-sm sm:text-base text-[#b0f0d6] max-w-2xl leading-relaxed">{subtitle}</p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#cca72f]/30 bg-[#cca72f]/10 px-3 py-1 text-xs text-[#ffe088]">
              Terakhir diperbarui: {updatedAt}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <article className="mx-auto max-w-3xl space-y-8 [&_h2]:font-display [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-bold [&_h2]:text-[#003527] [&_h2]:pt-2 [&_h2]:border-t-2 [&_h2]:border-[#cca72f]/30 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:first:border-t-0 [&_h2]:first:mt-0 [&_h2]:first:pt-0 [&_h3]:font-semibold [&_h3]:text-[#064e3b] [&_p]:text-sm [&_p]:sm:text-base [&_p]:leading-relaxed [&_p]:text-[#404944] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:text-sm [&_li]:sm:text-base [&_li]:leading-relaxed [&_li]:text-[#404944] [&_a]:text-[#064e3b] [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">
            {children}
          </article>
        </div>
      </main>

      {/* ============ Footer sederhana ============ */}
      <footer className="mt-auto border-t border-[#e4e2de] bg-[#ffffff]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#404944]">
          <p>&copy; {new Date().getFullYear()} {madrasahName}. Hak cipta dilindungi.</p>
          <nav aria-label="Dokumen legal" className="flex items-center gap-4">
            <Link href="/kebijakan-privasi" className="hover:text-[#064e3b] font-medium">Kebijakan Privasi</Link>
            <span aria-hidden className="text-[#e4e2de]">|</span>
            <Link href="/syarat-ketentuan" className="hover:text-[#064e3b] font-medium">Syarat &amp; Ketentuan</Link>
            <span aria-hidden className="text-[#e4e2de]">|</span>
            <Link href="/" className="hover:text-[#064e3b] font-medium">Beranda</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
