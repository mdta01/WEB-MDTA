'use client'

import { useQuery } from '@tanstack/react-query'
import { Facebook, Instagram, Youtube, MapPin, Phone, Mail, Clock, Download, Send } from 'lucide-react'
import { useAppStore, type PageSection } from '@/store/useAppStore'
import { SmartImage, pickImage } from '@/components/ui/smart-image'
import { LQIP } from '@/lib/lqip'
import NewsletterForm from '@/components/newsletter/NewsletterForm'

const socialLinks = [
  { icon: Facebook, label: 'Facebook', key: 'madrasah_facebook' },
  { icon: Instagram, label: 'Instagram', key: 'madrasah_instagram' },
  { icon: Youtube, label: 'YouTube', key: 'madrasah_youtube' },
]

export default function Footer() {
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetch('/api/settings').then(r => r.json()),
  })
  const { setCurrentPage } = useAppStore()

  // Navigasi ke Pusat Unduhan Aplikasi SIMADIN (section "#unduh-apk" di Beranda
  // SPA). href="#unduh-apk" dipertahankan sebagai fallback; di SPA navigasi
  // dilakukan via setCurrentPage (pattern handleNav di Header) agar section
  // benar-benar dirender. 'unduh-apk' belum ada di union PageSection, maka
  // perlu cast terkendali.
  const handleUnduhApk = () => {
    setCurrentPage('unduh-apk' as PageSection)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const settings = Array.isArray(settingsData) ? settingsData : (settingsData?.settings || [])
  const getSetting = (key: string) => settings.find((s: { key: string }) => s.key === key)?.value || ''

  const madrasahName = getSetting('madrasah_name') || 'MDTA Miftahul Ulum 01'
  const madrasahSubtitle = getSetting('madrasah_subtitle') || 'Madrasah Diniyah Takmiliyah Awaliyah'
  // Use WebP default (63% smaller than PNG).
  const madrasahLogo = pickImage(getSetting('madrasah_logo') || undefined, '/images/logo-madin-warna.webp')

  return (
    <footer className="relative bg-[#003527] text-[#b0f0d6] mt-auto overflow-hidden">
      {/* Decorative top accent */}
      <div className="h-1 bg-gradient-to-r from-transparent via-[#cca72f]/70 to-transparent" />

      {/* Kraton pattern overlay */}
      <div className="absolute inset-0 kraton-pattern opacity-[0.04] pointer-events-none" aria-hidden />

      {/* Decorative gradient glow */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#064e3b]/40 rounded-full blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#cca72f]/10 rounded-full blur-3xl pointer-events-none" aria-hidden />

      <div className="container mx-auto px-4 py-14 relative">
        {/* ============ Newsletter Band — berlangganan info madrasah ============ */}
        <section
          aria-labelledby="newsletter-heading"
          className="relative mb-12 overflow-hidden rounded-2xl border border-[#cca72f]/25 bg-gradient-to-br from-[#064e3b]/80 via-[#003527]/60 to-[#064e3b]/50 p-6 sm:p-8 shadow-premium-lg"
        >
          {/* Gold top strip */}
          <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#cca72f] to-transparent" aria-hidden />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Text */}
            <div className="max-w-md">
              <h2
                id="newsletter-heading"
                className="flex items-center gap-2.5 text-lg sm:text-xl font-bold text-white"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#cca72f]/20 border border-[#cca72f]/30">
                  <Send className="h-4 w-4 text-[#ffe088]" />
                </span>
                Newsletter Madrasah
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#b0f0d6]/90">
                Dapatkan informasi kegiatan, pengumuman PPDB, dan agenda terbaru langsung di email Anda. Tanpa spam — berhenti berlangganan kapan saja.
              </p>
            </div>
            {/* Form */}
            <div className="lg:pl-6">
              <NewsletterForm />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Tentang Kami */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 shrink-0">
                <SmartImage
                  src={madrasahLogo}
                  fallbackSrc="/images/logo-madin-warna.webp"
                  blurDataURL={LQIP['logo-madin-warna']}
                  alt={`Logo ${madrasahName}`}
                  fill
                  objectFit="contain"
                  className="object-contain"
                  loading="lazy"
                  noFade
                />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg leading-tight">{madrasahName}</h3>
                <p className="text-[#ffe088]/80 text-xs mt-0.5">{madrasahSubtitle}</p>
              </div>
            </div>
            <p className="text-[#b0f0d6]/90 text-sm leading-relaxed">
              {getSetting('madrasah_footer_description') || 'Mencetak generasi Muslim yang berilmu, berakhlak mulia, dan berprestasi melalui pendidikan Islam yang berkualitas.'}
            </p>
          </div>

          {/* Kontak */}
          <div>
            <h3 className="font-bold text-white text-lg mb-5 flex items-center gap-2">
              <div className="w-1.5 h-6 bg-gradient-to-b from-[#cca72f] to-[#895033] rounded-full" />
              Kontak
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm group">
                <div className="w-7 h-7 rounded-lg bg-[#064e3b]/60 group-hover:bg-[#cca72f]/20 flex items-center justify-center shrink-0 transition-all duration-300">
                  <MapPin className="h-3.5 w-3.5 text-[#cca72f]" />
                </div>
                <span className="text-[#b0f0d6]/90 group-hover:text-white transition-colors">{getSetting('madrasah_address') || 'Jl. Pesantren No. 01, Kec. Cisauk, Kab. Tangerang, Banten'}</span>
              </li>
              <li className="flex items-center gap-2 text-sm group">
                <div className="w-7 h-7 rounded-lg bg-[#064e3b]/60 group-hover:bg-[#cca72f]/20 flex items-center justify-center shrink-0 transition-all duration-300">
                  <Phone className="h-3.5 w-3.5 text-[#cca72f]" />
                </div>
                <span className="text-[#b0f0d6]/90 group-hover:text-white transition-colors">{getSetting('madrasah_phone') || '(021) 123-4567'}</span>
              </li>
              <li className="flex items-center gap-2 text-sm group">
                <div className="w-7 h-7 rounded-lg bg-[#064e3b]/60 group-hover:bg-[#cca72f]/20 flex items-center justify-center shrink-0 transition-all duration-300">
                  <Mail className="h-3.5 w-3.5 text-[#cca72f]" />
                </div>
                <span className="text-[#b0f0d6]/90 group-hover:text-white transition-colors">{getSetting('madrasah_email') || 'info@miftahululum01.sch.id'}</span>
              </li>
              <li className="flex items-center gap-2 text-sm group">
                <div className="w-7 h-7 rounded-lg bg-[#064e3b]/60 group-hover:bg-[#cca72f]/20 flex items-center justify-center shrink-0 transition-all duration-300">
                  <Clock className="h-3.5 w-3.5 text-[#cca72f]" />
                </div>
                <span className="text-[#b0f0d6]/90 group-hover:text-white transition-colors">{getSetting('madrasah_service_hours') || 'Senin - Sabtu: 08.00 - 16.00 WIB'}</span>
              </li>
              <li>
                <a
                  href="#unduh-apk"
                  onClick={(e) => { e.preventDefault(); handleUnduhApk() }}
                  aria-label="Unduh Aplikasi SIMADIN"
                  className="flex items-center gap-2 text-sm group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cca72f]/40"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#064e3b]/60 group-hover:bg-[#cca72f]/20 flex items-center justify-center shrink-0 transition-all duration-300">
                    <Download className="h-3.5 w-3.5 text-[#cca72f]" aria-hidden="true" />
                  </span>
                  <span className="text-[#b0f0d6]/90 group-hover:text-white transition-colors">Unduh Aplikasi</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Media Sosial */}
          <div>
            <h3 className="font-bold text-white text-lg mb-5 flex items-center gap-2">
              <div className="w-1.5 h-6 bg-gradient-to-b from-[#cca72f] to-[#895033] rounded-full" />
              Media Sosial
            </h3>
            <p className="text-[#b0f0d6]/90 text-sm mb-5 leading-relaxed">
              Ikuti kami di media sosial untuk informasi terkini.
            </p>
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={getSetting(social.key) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-11 h-11 rounded-xl bg-white/8 hover:bg-gradient-to-br hover:from-[#cca72f] hover:to-[#895033] text-[#b0f0d6] hover:text-[#003527] flex items-center justify-center transition-all duration-300 hover:scale-110 hover:-translate-y-0.5 hover:shadow-glow-amber border border-white/10"
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-[#064e3b]/60 backdrop-blur-sm relative">
        <div className="container mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <p className="text-[#b0f0d6]/80 text-xs">
              &copy; {new Date().getFullYear()} {madrasahName}. Hak cipta dilindungi.
            </p>
            {/* Link dokumen legal — wajib tersedia & mudah ditemukan (kebijakan AdSense) */}
            <nav aria-label="Dokumen legal" className="flex items-center gap-2 text-xs">
              <a
                href="/kebijakan-privasi"
                className="text-[#b0f0d6]/90 underline underline-offset-2 hover:text-[#ffe088] transition-colors"
              >
                Kebijakan Privasi
              </a>
              <span aria-hidden className="text-[#b0f0d6]/50">·</span>
              <a
                href="/syarat-ketentuan"
                className="text-[#b0f0d6]/90 underline underline-offset-2 hover:text-[#ffe088] transition-colors"
              >
                Syarat &amp; Ketentuan
              </a>
            </nav>
          </div>
          <p className="text-[#ffe088]/80 text-xs font-medium">
            {getSetting('madrasah_copyright') || 'Mencetak Generasi Muslim yang Berilmu & Berakhlak Mulia'}
          </p>
        </div>
      </div>
    </footer>
  )
}
