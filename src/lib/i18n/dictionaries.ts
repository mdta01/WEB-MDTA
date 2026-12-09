/**
 * i18n Dictionaries — Bahasa Indonesia (default) + English.
 *
 * Lightweight client-side i18n — no route refactor needed because the site
 * is a single-page section-based app (Zustand currentPage). Content from
 * the database (articles, announcements) stays in Indonesian by design;
 * only the UI chrome (navigation, footer, forms, a11y labels) is translated.
 *
 * Structure: flat dot-namespaced keys for simple lookup + safe fallback.
 * Missing key → falls back to Indonesian → falls back to the key itself.
 */

export type Language = 'id' | 'en'

export const languages: { code: Language; label: string; shortLabel: string }[] = [
  { code: 'id', label: 'Bahasa Indonesia', shortLabel: 'ID' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
]

const id = {
  // === Common ===
  'common.search': 'Cari',
  'common.menu': 'Menu',
  'common.close': 'Tutup',
  'common.loading': 'Memuat',
  'common.save': 'Simpan',
  'common.cancel': 'Batal',
  'common.delete': 'Hapus',
  'common.copy': 'Salin',
  'common.copied': 'Tersalin',

  // === Nav groups ===
  'nav.group.main': 'Utama',
  'nav.group.info': 'Informasi',
  'nav.group.services': 'Layanan',

  // === Sections (labels shared by nav, breadcrumbs, aria) ===
  'section.beranda': 'Beranda',
  'section.profil': 'Profil',
  'section.program': 'Program',
  'section.kelembagaan': 'Kelembagaan',
  'section.berita': 'Berita',
  'section.pengumuman': 'Pengumuman',
  'section.prestasi': 'Prestasi',
  'section.galeri': 'Galeri',
  'section.dakwah': 'Dakwah & Kajian',
  'section.ppdb': 'Pendaftaran (PPDB)',
  'section.wali-santri': 'Wali Santri',
  'section.alumni': 'Alumni',
  'section.faq': 'FAQ',
  'section.download': 'Download',
  'section.kontak': 'Kontak',
  'section.search': 'Pencarian',

  // === Header ===
  'header.openMenu': 'Buka menu navigasi',
  'header.closeMenu': 'Tutup menu',
  'header.backToHome': 'Kembali ke Beranda',
  'header.quickNav': 'Navigasi cepat',

  // === Breadcrumbs ===
  'breadcrumb.nav': 'Breadcrumb',
  'breadcrumb.page': 'Halaman',

  // === Footer ===
  'footer.contact': 'Kontak',
  'footer.socialMedia': 'Media Sosial',
  'footer.followUs': 'Ikuti kami di media sosial untuk informasi terkini.',
  'footer.rightsReserved': 'Hak cipta dilindungi.',

  // === Newsletter ===
  'newsletter.title': 'Newsletter Madrasah',
  'newsletter.desc': 'Dapatkan informasi kegiatan, pengumuman PPDB, dan agenda terbaru langsung di email Anda. Tanpa spam — berhenti berlangganan kapan saja.',
  'newsletter.namePlaceholder': 'Nama (opsional)',
  'newsletter.emailPlaceholder': 'Alamat email Anda',
  'newsletter.subscribe': 'Berlangganan',
  'newsletter.subscribing': 'Mendaftarkan…',
  'newsletter.success': 'Terima kasih! Email Anda berhasil didaftarkan.',
  'newsletter.alreadySubscribed': 'Email ini sudah terdaftar dalam newsletter kami.',
  'newsletter.reactivated': 'Langganan Anda berhasil diaktifkan kembali. Terima kasih!',
  'newsletter.invalidEmail': 'Mohon masukkan alamat email yang valid.',
  'newsletter.error': 'Gagal berlangganan. Silakan coba lagi.',
  'newsletter.rateLimited': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  'newsletter.privacy': 'Kami menghargai privasi Anda — email tidak akan dibagikan ke pihak mana pun.',
  'newsletter.successTitle': 'Berhasil Berlangganan',
  'newsletter.unsubscribedTitle': 'Berhasil Berhenti Berlangganan',
  'newsletter.unsubscribedMsg': 'Anda tidak akan lagi menerima email newsletter dari kami. Anda bisa berlangganan kembali kapan saja melalui website.',
  'newsletter.backToSite': 'Kembali ke Website',
  'newsletter.invalidLinkTitle': 'Tautan Tidak Valid',
  'newsletter.invalidLinkMsg': 'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.',
  'newsletter.subscribedTitle': 'Terima kasih telah berlangganan!',
  'newsletter.subscribedMsg': 'Email Anda telah terdaftar. Kami akan mengirimkan informasi terbaru dari madrasah.',
  'newsletter.subscribeAnother': 'Daftarkan email lain',

  // === Language switcher ===
  'lang.label': 'Bahasa',
  'lang.current': 'Bahasa saat ini',

  // === Theme toggle ===
  'theme.enableLight': 'Aktifkan mode terang',
  'theme.enableDark': 'Aktifkan mode gelap',
  'theme.light': 'Mode Terang',
  'theme.dark': 'Mode Gelap',

  // === WhatsApp FAB ===
  'wa.contactUs': 'Hubungi Kami',
  'wa.chooseService': 'Pilih layanan yang Anda butuhkan',
  'wa.contactVia': 'Hubungi via WhatsApp',
  'wa.services.ppdb': 'Informasi PPDB',
  'wa.services.administration': 'Administrasi',
  'wa.services.payment': 'Pembayaran',
  'wa.services.complaint': 'Pengaduan',
  'wa.services.other': 'Layanan Lainnya',

  // === Accessibility / page-level ===
  'skip.toContent': 'Lewati ke konten utama',
  'a11y.nowLoading': 'Memuat {section}',
} satisfies Record<string, string>

export type DictKey = keyof typeof id

const en: Record<DictKey, string> = {
  // === Common ===
  'common.search': 'Search',
  'common.menu': 'Menu',
  'common.close': 'Close',
  'common.loading': 'Loading',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.copy': 'Copy',
  'common.copied': 'Copied',

  // === Nav groups ===
  'nav.group.main': 'Main',
  'nav.group.info': 'Information',
  'nav.group.services': 'Services',

  // === Sections ===
  'section.beranda': 'Home',
  'section.profil': 'Profile',
  'section.program': 'Programs',
  'section.kelembagaan': 'Institution',
  'section.berita': 'News',
  'section.pengumuman': 'Announcements',
  'section.prestasi': 'Achievements',
  'section.galeri': 'Gallery',
  'section.dakwah': 'Dawah & Studies',
  'section.ppdb': 'Admission (PPDB)',
  'section.wali-santri': 'Parents',
  'section.alumni': 'Alumni',
  'section.faq': 'FAQ',
  'section.download': 'Downloads',
  'section.kontak': 'Contact',
  'section.search': 'Search',

  // === Header ===
  'header.openMenu': 'Open navigation menu',
  'header.closeMenu': 'Close menu',
  'header.backToHome': 'Back to home',
  'header.quickNav': 'Quick navigation',

  // === Breadcrumbs ===
  'breadcrumb.nav': 'Breadcrumb',
  'breadcrumb.page': 'Page',

  // === Footer ===
  'footer.contact': 'Contact',
  'footer.socialMedia': 'Social Media',
  'footer.followUs': 'Follow us on social media for the latest updates.',
  'footer.rightsReserved': 'All rights reserved.',

  // === Newsletter ===
  'newsletter.title': 'Madrasah Newsletter',
  'newsletter.desc': 'Get activity updates, PPDB announcements, and the latest agenda straight to your email. No spam — unsubscribe anytime.',
  'newsletter.namePlaceholder': 'Name (optional)',
  'newsletter.emailPlaceholder': 'Your email address',
  'newsletter.subscribe': 'Subscribe',
  'newsletter.subscribing': 'Subscribing…',
  'newsletter.success': 'Thank you! Your email has been subscribed.',
  'newsletter.alreadySubscribed': 'This email is already subscribed to our newsletter.',
  'newsletter.reactivated': 'Your subscription has been reactivated. Thank you!',
  'newsletter.invalidEmail': 'Please enter a valid email address.',
  'newsletter.error': 'Failed to subscribe. Please try again.',
  'newsletter.rateLimited': 'Too many attempts. Please wait a moment and try again.',
  'newsletter.privacy': 'We respect your privacy — your email will never be shared with anyone.',
  'newsletter.successTitle': 'Subscribed Successfully',
  'newsletter.unsubscribedTitle': 'Successfully Unsubscribed',
  'newsletter.unsubscribedMsg': 'You will no longer receive newsletter emails from us. You can subscribe again anytime through the website.',
  'newsletter.backToSite': 'Back to Website',
  'newsletter.invalidLinkTitle': 'Invalid Link',
  'newsletter.invalidLinkMsg': 'This unsubscribe link is invalid or has expired.',
  'newsletter.subscribedTitle': 'Thank you for subscribing!',
  'newsletter.subscribedMsg': 'Your email has been registered. We will send you the latest news from the madrasah.',
  'newsletter.subscribeAnother': 'Register another email',

  // === Language switcher ===
  'lang.label': 'Language',
  'lang.current': 'Current language',

  // === Theme toggle ===
  'theme.enableLight': 'Enable light mode',
  'theme.enableDark': 'Enable dark mode',
  'theme.light': 'Light Mode',
  'theme.dark': 'Dark Mode',

  // === WhatsApp FAB ===
  'wa.contactUs': 'Contact Us',
  'wa.chooseService': 'Choose the service you need',
  'wa.contactVia': 'Contact via WhatsApp',
  'wa.services.ppdb': 'Admission Info (PPDB)',
  'wa.services.administration': 'Administration',
  'wa.services.payment': 'Payments',
  'wa.services.complaint': 'Complaints',
  'wa.services.other': 'Other Services',

  // === Accessibility / page-level ===
  'skip.toContent': 'Skip to main content',
  'a11y.nowLoading': 'Loading {section}',
}

export const dictionaries: Record<Language, Record<DictKey, string>> = { id, en }

/**
 * Build a translation for the given language.
 * Fallback order: requested language → Indonesian → raw key.
 * Supports {param} interpolation.
 */
export function translate(
  lang: Language,
  key: DictKey,
  params?: Record<string, string | number>,
): string {
  let text: string = dictionaries[lang]?.[key] ?? dictionaries.id[key] ?? key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v))
    }
  }
  return text
}

/** Safe key cast — allows dynamic lookups built at runtime (e.g. `section.${page}`) */
export function asKey(key: string): DictKey {
  return key as DictKey
}
