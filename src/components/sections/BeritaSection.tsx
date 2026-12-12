'use client'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { BookOpen, Calendar, X, ChevronLeft, ChevronRight, Clock, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SmartImage } from '@/components/ui/smart-image'
import { MarkdownRenderer } from '@/components/sections/MarkdownRenderer'
import { KratonSectionHeader } from '@/components/kraton'
import { SocialBar } from '@/components/social/SocialBar'
import { saveScrollForModal } from '@/store/useAppStore'
import { readingTime, formatReadingTime } from '@/lib/reading-time'

const categories = [
  { value: '', label: 'Semua' },
  { value: 'kegiatan', label: 'Kegiatan' },
  { value: 'phbi', label: 'PHBI' },
  { value: 'keagamaan', label: 'Keagamaan' },
  { value: 'lomba', label: 'Lomba' },
  { value: 'prestasi', label: 'Prestasi' },
]

const categoryColors: Record<string, string> = {
  'kegiatan': 'bg-[#003527]/15 text-[#003527]',
  'phbi': 'bg-[#cca72f]/20 text-[#895033]',
  'keagamaan': 'bg-[#064e3b]/15 text-[#064e3b]',
  'lomba': 'bg-[#895033]/15 text-[#895033]',
  'prestasi': 'bg-[#cca72f]/20 text-[#895033]',
}

const PAGE_SIZE = 6

type RelatedNewsItem = {
  id: string
  title: string
  excerpt: string | null
  content: string
  image: string | null
  category: string
  createdAt: string
  updatedAt: string
}

type SelectedNews = {
  id: string; title: string; content: string; excerpt?: string; category: string; createdAt: string; image?: string
}

export default function BeritaSection() {
  const [selectedCategory, setSelectedCategory] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedNews, setSelectedNews] = useState<SelectedNews | null>(null)

  // History management — back button closes modal instead of exiting web
  useEffect(() => {
    const handlePopstate = () => setSelectedNews(null)
    window.addEventListener('popstate', handlePopstate)
    return () => window.removeEventListener('popstate', handlePopstate)
  }, [])

  // Saat user mengklik berita terkait di dalam dialog, tukar konten dialog
  // ke artikel baru dan scroll ke atas. Tidak push history state — tombol
  // back tetap menutup dialog & kembali ke daftar berita (UX konsisten).
  useEffect(() => {
    if (!selectedNews) return
    const el = document.querySelector('[data-slot="dialog-content"]')
    if (el) el.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [selectedNews?.id])

  const openNewsArticle = (item: SelectedNews | null) => {
    saveScrollForModal() // Save scroll position — restored on back
    setSelectedNews(item)
    if (typeof window !== 'undefined') {
      window.history.pushState({ modal: 'news', id: item?.id }, '')
    }
  }

  const openRelatedNews = (item: RelatedNewsItem) => {
    // Tukar konten dialog ke artikel terkait. Konten sudah disertakan oleh
    // endpoint /related jadi tidak perlu fetch tambahan (instant swap).
    setSelectedNews({
      id: item.id,
      title: item.title,
      content: item.content,
      excerpt: item.excerpt ?? undefined,
      category: item.category,
      createdAt: item.createdAt,
      image: item.image ?? undefined,
    })
  }

  const closeNewsArticle = () => {
    setSelectedNews(null)
    if (typeof window !== 'undefined' && window.history.state?.modal) {
      window.history.back()
    }
  }

  // Berita terkait — di-fetch saat dialog terbuka. StaleTime 5 menit agar
  // navigasi antar-artikel terkait tidak refetch berulang kali.
  // Saat user klik kartu terkait (selectedNews.id berubah), data di-reset ke
  // undefined selama fetch — section menampilkan skeleton, bukan list LAMA
  // dari artikel sebelumnya (yang tidak relevan & bisa mengandung artikel
  // yang sedang dibuka).
  const { data: relatedNews, isFetching: isRelatedFetching } = useQuery<RelatedNewsItem[]>({
    queryKey: ['news', selectedNews?.id, 'related'],
    queryFn: () => fetch(`/api/news/${selectedNews!.id}/related?limit=4`).then(r => r.json()),
    enabled: !!selectedNews,
    staleTime: 5 * 60 * 1000,
  })
  const relatedList: RelatedNewsItem[] = Array.isArray(relatedNews) ? relatedNews : []
  const showRelatedSkeleton = !!selectedNews && (isRelatedFetching || !Array.isArray(relatedNews))

  const { data, isLoading } = useQuery({
    queryKey: ['news', selectedCategory],
    queryFn: () => fetch(`/api/news${selectedCategory ? `?category=${selectedCategory}` : ''}`).then(r => r.json()),
  })

  const allNews = Array.isArray(data) ? data : (data?.news || [])

  const totalPages = Math.max(1, Math.ceil(allNews.length / PAGE_SIZE))
  // Clamp current page in render (not in effect) in case data shrunk
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * PAGE_SIZE
  const endIndex = startIndex + PAGE_SIZE
  const news = allNews.slice(startIndex, endIndex)

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat)
    setCurrentPage(1) // reset to first page when category changes
  }

  const goToPrevPage = () => {
    setCurrentPage((p) => Math.max(1, p - 1))
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goToNextPage = () => {
    setCurrentPage((p) => Math.min(totalPages, p + 1))
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goToPage = (pageNum: number) => {
    setCurrentPage(pageNum)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <KratonSectionHeader
        badge="Informasi Publik"
        title="Berita & Kegiatan"
        subtitle={allNews.length > 0
          ? `Menampilkan ${startIndex + 1}-${Math.min(endIndex, allNews.length)} dari ${allNews.length} berita`
          : 'Kabar terkini seputar kegiatan madrasah'}
        align="center"
      />

      {/* Category Filter — pill style with Kraton colors */}
      <div className="flex flex-wrap gap-2 justify-center">
        {categories.map((cat) => (
          <button
            key={cat.value}
            onClick={() => handleCategoryChange(cat.value)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 border-2 ${
              selectedCategory === cat.value
                ? 'bg-[#003527] text-white border-[#003527] shadow-premium scale-105'
                : 'bg-[#ffffff] text-[#003527] border-[#e4e2de] hover:border-[#cca72f]/40 hover:bg-[#f5f3ef] hover:scale-105'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* News Grid */}
      {isLoading ? (
        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="overflow-hidden border border-[#e4e2de] rounded-2xl">
              <Skeleton className="h-48 w-full" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </Card>
          ))}
        </div>
      ) : news.length > 0 ? (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {news.map((item: { id: string; title: string; content: string; excerpt?: string; category: string; createdAt: string; image?: string }, idx: number) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(idx * 0.05, 0.3), duration: 0.4 }}
              >
                <Card
                  role="button"
                  tabIndex={0}
                  className="overflow-hidden border border-[#e4e2de] shadow-premium wood-carved-shadow card-hover cursor-pointer focus-visible:ring-2 focus-visible:ring-[#cca72f]/40 focus-visible:outline-none group h-full flex flex-col rounded-2xl bg-[#ffffff] relative"
                  onClick={() => openNewsArticle(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openNewsArticle(item)
                    }
                  }}
                >
                  {/* Top gold accent bar — appears on hover */}
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#cca72f] via-[#ffe088] to-[#cca72f] opacity-0 group-hover:opacity-100 transition-opacity z-10" aria-hidden />

                  {/* Image area */}
                  <div className="h-44 sm:h-48 bg-gradient-to-br from-[#064e3b] to-[#003527] relative overflow-hidden">
                    {item.image ? (
                      <SmartImage
                        src={item.image}
                        fallbackSrc="/images/hero-madrasah.webp"
                        alt={item.title}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-700"
                        loading="lazy"
                        blur={false}
                        noFade
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="h-12 w-12 text-white/40" />
                      </div>
                    )}
                    {/* Gradient overlay at bottom of image for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#003527]/40 via-transparent to-transparent" />
                    <Badge className={`absolute top-3 left-3 text-[10px] uppercase tracking-wide backdrop-blur-sm ${categoryColors[item.category] || 'bg-[#f5f3ef] text-[#404944]'} shadow-md border-0`}>
                      {item.category}
                    </Badge>
                  </div>

                  <CardContent className="p-4 flex-1 flex flex-col">
                    {/* Date — with Clock icon */}
                    <div className="flex items-center gap-1.5 text-[10px] text-[#404944]/80 mb-2">
                      <Clock className="h-3 w-3 text-[#cca72f]" />
                      {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>

                    {/* Title — font-display for hierarchy */}
                    <h3 className="font-body font-semibold text-[#003527] text-sm sm:text-base line-clamp-2 mb-2 group-hover:text-[#064e3b] transition-colors leading-snug">
                      {item.title}
                    </h3>

                    {/* Excerpt — leading-relaxed for readability */}
                    <p className="text-xs sm:text-sm text-[#404944] line-clamp-3 mt-auto leading-relaxed">{item.excerpt || item.content?.substring(0, 120) + '...'}</p>

                    {/* Read more — with gold accent */}
                    <span className="mt-3 text-xs text-[#003527] font-semibold inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                      Baca selengkapnya
                      <ChevronRight className="h-3 w-3 text-[#cca72f]" />
                    </span>

                    {/* Social bar — Share, Like, Comment */}
                    <div onClick={(e) => e.stopPropagation()}>
                      <SocialBar itemType="news" itemId={item.id} itemTitle={item.title} itemImage={item.image} />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#e4e2de]">
              <p className="text-sm text-[#404944] order-2 sm:order-1">
                Halaman <span className="font-semibold text-[#003527]">{safePage}</span> dari <span className="font-semibold text-[#003527]">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2 order-1 sm:order-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPrevPage}
                  disabled={safePage === 1}
                  className="border-[#e4e2de] text-[#003527] hover:bg-[#f5f3ef] hover:text-[#064e3b] hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 rounded-full transition-all"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Sebelumnya
                </Button>
                {/* Page number indicators */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => goToPage(pageNum)}
                      className={`h-9 w-9 rounded-full text-sm font-medium transition-all duration-300 ${
                        safePage === pageNum
                          ? 'bg-gradient-to-br from-[#003527] to-[#064e3b] text-white shadow-md scale-110'
                          : 'bg-[#f5f3ef] text-[#003527] hover:bg-[#efeeea] hover:scale-110'
                      }`}
                      aria-label={`Halaman ${pageNum}`}
                      aria-current={safePage === pageNum ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNextPage}
                  disabled={safePage === totalPages}
                  className="border-[#e4e2de] text-[#003527] hover:bg-[#f5f3ef] hover:text-[#064e3b] hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 rounded-full transition-all"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <Card className="p-12 text-center border-0">
          <BookOpen className="h-12 w-12 text-[#064e3b]/40 mx-auto mb-3" />
          <p className="text-[#404944]">Belum ada berita untuk kategori ini</p>
        </Card>
      )}

      {/* News Detail Dialog */}
      <Dialog open={!!selectedNews} onOpenChange={(open) => { if (!open) closeNewsArticle() }}>
        <DialogContent
          className="max-w-2xl max-h-[85vh] overflow-y-auto sm:rounded-2xl p-6 sm:p-8 max-sm:fixed max-sm:inset-0 max-sm:max-h-none max-sm:max-w-none max-sm:h-full max-sm:w-full max-sm:rounded-none max-sm:top-0 max-sm:left-0 max-sm:translate-y-0 max-sm:[transform:none] max-sm:p-5"
          showCloseButton={false}
        >
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="Tutup" className="absolute right-4 top-4 z-10">
              <X className="h-4 w-4" />
            </Button>
          </DialogClose>
          {selectedNews && (
            <>
              <DialogTitle className="text-xl font-bold text-[#003527] pr-10 leading-tight">
                {selectedNews.title}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <Badge className={categoryColors[selectedNews.category] || 'bg-[#f5f3ef] text-[#404944]'}>
                  {selectedNews.category}
                </Badge>
                <span className="text-xs text-[#404944]/80 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(selectedNews.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <span className="text-xs text-[#404944]/80 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#cca72f]" />
                  {formatReadingTime(readingTime(selectedNews.content))}
                </span>
              </div>
              {selectedNews.image && (
                <div className="mt-4 rounded-lg overflow-hidden relative aspect-video bg-[#064e3b]">
                  <SmartImage
                    src={selectedNews.image}
                    fallbackSrc="/images/hero-madrasah.webp"
                    alt={selectedNews.title}
                    fill
                    className="object-cover"
                    loading="lazy"
                    blur={false}
                    noFade
                  />
                </div>
              )}
              <div className="mt-4">
                <MarkdownRenderer
                  content={selectedNews.content}
                  className="[&_p]:text-base [&_ul]:text-base [&_ol]:text-base [&_blockquote]:text-base"
                />
              </div>

              {/* Berita Terkait — same-category articles (backfilled with latest).
                  Disembunyikan bila kosong. Klik untuk menukar konten dialog
                  ke artikel terkait (instant swap, tidak reload halaman). */}
              {showRelatedSkeleton ? (
                <div className="mt-8 pt-6 border-t border-[#e4e2de]">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="h-4 w-4 text-[#cca72f]" />
                    <h3 className="font-display font-semibold text-[#003527] text-xs uppercase tracking-wide">
                      Berita Terkait
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex gap-3 p-2 rounded-xl border border-[#e4e2de]">
                        <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <Skeleton className="h-3 w-16" />
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-2/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : relatedList.length > 0 && (
                <div className="mt-8 pt-6 border-t border-[#e4e2de]">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="h-4 w-4 text-[#cca72f]" />
                    <h3 className="font-display font-semibold text-[#003527] text-xs uppercase tracking-wide">
                      Berita Terkait
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {relatedList.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openRelatedNews(item)}
                        className="group flex gap-3 p-2 rounded-xl border border-[#e4e2de] hover:border-[#cca72f]/40 hover:bg-[#f5f3ef] transition-all text-left focus-visible:ring-2 focus-visible:ring-[#cca72f]/40 focus-visible:outline-none"
                      >
                        <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-[#064e3b]">
                          {item.image ? (
                            <SmartImage
                              src={item.image}
                              fallbackSrc="/images/hero-madrasah.webp"
                              alt={item.title}
                              fill
                              className="object-cover group-hover:scale-110 transition-transform duration-500"
                              loading="lazy"
                              blur={false}
                              noFade
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="h-5 w-5 text-white/40" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Badge className={`text-[9px] uppercase tracking-wide mb-1 ${categoryColors[item.category] || 'bg-[#f5f3ef] text-[#404944]'} border-0`}>
                            {item.category}
                          </Badge>
                          <h4 className="font-body font-medium text-[#003527] text-xs sm:text-sm line-clamp-2 group-hover:text-[#064e3b] transition-colors leading-snug">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-[#404944]/70">
                            <span className="flex items-center gap-0.5">
                              <Calendar className="h-2.5 w-2.5" />
                              {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <span className="flex items-center gap-0.5">
                              <Clock className="h-2.5 w-2.5 text-[#cca72f]" />
                              {formatReadingTime(readingTime(item.content))}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
