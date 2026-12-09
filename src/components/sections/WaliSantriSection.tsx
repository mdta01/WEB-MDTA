'use client'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  CreditCard, Bell, Calendar, MessageSquare,
  Send, Clock, AlertCircle, MapPin, X, Megaphone, ChevronRight,
  FileText, Eye, Download,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { MarkdownRenderer } from '@/components/sections/MarkdownRenderer'
import { EmptyState } from '@/components/ui/empty-state'
import { toast } from 'sonner'
import { saveScrollForModal, useAppStore } from '@/store/useAppStore'
import { wsCategoryLabel } from '@/lib/wali-santri-categories'

type WaliAnnouncement = {
  id: string; title: string; content?: string; type: string; createdAt: string;
  attachmentUrl?: string | null; attachmentType?: string | null; priority?: number;
  category?: string | null
}

export default function WaliSantriSection() {
  const { setCurrentPage } = useAppStore()
  const [suggestionForm, setSuggestionForm] = useState({
    name: '', email: '', type: 'saran', message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<WaliAnnouncement | null>(null)

  // History management — Android/WebView back button closes the modal instead of
  // exiting the app (mirrors BeritaSection)
  useEffect(() => {
    const handlePopstate = () => setSelectedAnnouncement(null)
    window.addEventListener('popstate', handlePopstate)
    return () => window.removeEventListener('popstate', handlePopstate)
  }, [])

  const openAnnouncement = (a: typeof selectedAnnouncement) => {
    saveScrollForModal() // Save scroll position — restored on back
    setSelectedAnnouncement(a)
    if (typeof window !== 'undefined') {
      window.history.pushState({ modal: 'wali-announcement', id: a?.id }, '')
    }
  }

  const closeAnnouncement = () => {
    setSelectedAnnouncement(null)
    if (typeof window !== 'undefined' && window.history.state?.modal) {
      window.history.back() // Consume the pushed entry — no stale modal state
    }
  }

  const { data: paymentsData, isLoading: paymentsLoading } = useQuery({
    queryKey: ['payments'],
    queryFn: () => fetch('/api/payments').then(r => r.json()),
  })

  // Pengumuman khusus wali santri (type='wali_santri') — sync realtime via API
  const { data: announcementsData, isLoading: announcementsLoading } = useQuery({
    queryKey: ['wali-santri-announcements'],
    queryFn: () => fetch('/api/wali-santri/announcements').then(r => r.json()),
  })

  // Jadwal pertemuan wali santri — sync realtime via API
  const { data: meetingsData, isLoading: meetingsLoading } = useQuery({
    queryKey: ['wali-santri-meetings'],
    queryFn: () => fetch('/api/wali-santri/meetings').then(r => r.json()),
  })

  const payments = Array.isArray(paymentsData) ? paymentsData : (paymentsData?.payments || [])
  const announcements = Array.isArray(announcementsData) ? announcementsData : (announcementsData?.announcements || [])
  const meetings = Array.isArray(meetingsData) ? meetingsData : (meetingsData?.meetings || [])

  const handleSuggestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!suggestionForm.name || !suggestionForm.message) {
      toast.error('Harap isi nama dan pesan')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(suggestionForm),
      })
      if (res.ok) {
        toast.success('Saran/kritik berhasil dikirim. Terima kasih!')
        setSuggestionForm({ name: '', email: '', type: 'saran', message: '' })
      } else {
        toast.error('Terjadi kesalahan. Silakan coba lagi.')
      }
    } catch {
      toast.error('Gagal mengirim. Periksa koneksi internet Anda.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-[#003527]">Wali Santri</h2>
        <div className="w-20 h-1 bg-[#cca72f] mx-auto mt-2 rounded-full" />
        <p className="text-[#404944] mt-3 text-sm">Informasi dan layanan untuk orang tua/wali santri</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Column — Announcements + Meeting Schedule FIRST (most important for parents) */}
        <div className="space-y-6">
          {/* Announcements for Parents — Retro Window Kraton style (enhanced, not plain) */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <article className="border-2 border-[#003527] bg-[#ffffff] text-[#1b1c1a] shadow-[4px_4px_0_0_#003527,8px_8px_0_0_#cca72f] rounded-lg overflow-hidden">
              {/* Retro header bar — gold gradient + icon box */}
              <div className="bg-gradient-to-r from-[#cca72f]/25 via-[#cca72f]/15 to-[#cca72f]/25 p-3 border-b-2 border-[#003527]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {/* Icon box with border — retro style */}
                    <div className="w-7 h-7 border-2 border-[#003527] bg-[#ffffff] rounded-md flex items-center justify-center">
                      <Bell className="h-3.5 w-3.5 text-[#003527]" />
                    </div>
                    <div className="flex flex-col">
                      <strong className="text-xs font-bold uppercase tracking-wider text-[#003527] leading-none">Pengumuman Wali Santri</strong>
                      <span className="text-[9px] text-[#895033] mt-0.5">Informasi penting dari madrasah</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Count badge — shows total announcements */}
                    {announcements.length > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#003527] text-[#ffe088] text-[10px] font-bold border border-[#003527]">
                        {announcements.length}
                      </span>
                    )}
                    {/* Decorative window dots */}
                    <div className="flex gap-1">
                      <div className="w-3 h-3 border-2 border-[#003527] bg-[#ffffff] rounded-sm" />
                      <div className="w-3 h-3 border-2 border-[#003527] bg-[#cca72f] rounded-sm" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Body — with subtle pattern bg + better spacing */}
              <div className="p-4 sm:p-5 relative">
                {/* Subtle kraton pattern overlay (very low opacity, adds texture not plain) */}
                <div className="absolute inset-0 kraton-pattern opacity-[0.02] pointer-events-none" aria-hidden />

                <div className="relative">
                  {/* Helper text banner — gold tinted, with border */}
                  {announcements.length > 0 && (
                    <div className="flex items-start gap-2 px-3 py-2 mb-4 bg-[#cca72f]/8 border border-[#cca72f]/25 rounded-lg">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#895033]" />
                      <p className="text-xs text-[#895033] leading-relaxed">
                        Klik pengumuman untuk membaca selengkapnya. Pastikan Anda membaca semua pengumuman di bawah ini.
                      </p>
                    </div>
                  )}

                  {announcementsLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                    </div>
                  ) : announcements.length > 0 ? (
                    <div className="space-y-2.5">
                      {announcements.map((a: WaliAnnouncement, idx: number) => {
                        const isRecent = idx < 2
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => openAnnouncement(a)}
                            className={`w-full text-left flex items-start gap-3 p-3 rounded-lg transition-all cursor-pointer group border-2 ${
                              isRecent
                                ? 'bg-[#003527]/5 hover:bg-[#003527]/8 border-[#003527]/20'
                                : 'bg-[#f5f3ef] hover:bg-[#cca72f]/8 border-[#e4e2de] hover:border-[#cca72f]/30'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border-2 ${
                              isRecent ? 'border-[#cca72f] bg-[#cca72f]/15 text-[#895033]' : 'border-[#003527]/20 bg-[#003527]/8 text-[#003527]'
                            }`}>
                              {isRecent ? <AlertCircle className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                <p className="text-sm font-semibold text-[#003527] leading-tight">{a.title}</p>
                                {/* Category badge (revision #7) */}
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#003527]/8 text-[#003527] text-[9px] font-semibold uppercase tracking-wide shrink-0 border border-[#003527]/15">
                                  {wsCategoryLabel(a.category)}
                                </span>
                                {isRecent && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#cca72f] text-[#003527] text-[9px] font-bold uppercase tracking-wide shrink-0 border border-[#003527]">
                                    Baru
                                  </span>
                                )}
                              </div>
                              {a.content && (
                                <p className="text-xs text-[#404944] mt-0.5 line-clamp-2 leading-relaxed">{a.content}</p>
                              )}
                              <div className="flex items-center justify-between mt-1.5">
                                <span className="text-[10px] text-[#404944]/80 flex items-center gap-1">
                                  <Clock className="h-2.5 w-2.5" />
                                  {new Date(a.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </span>
                                {a.content && a.content.length > 120 && (
                                  <span className="text-[10px] text-[#003527] font-semibold group-hover:underline flex items-center gap-0.5">
                                    Baca selengkapnya <ChevronRight className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <EmptyState illustration="pengumuman" variant="compact" title="Belum ada pengumuman untuk wali santri" message="Pengumuman terbaru akan tampil di sini." />
                  )}
                </div>
              </div>
            </article>
          </motion.div>

          {/* Meeting Schedule — Retro Window Kraton style (enhanced) */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <article className="border-2 border-[#003527] bg-[#ffffff] text-[#1b1c1a] shadow-[4px_4px_0_0_#003527,8px_8px_0_0_#cca72f] rounded-lg overflow-hidden">
              {/* Retro header bar — gold gradient + icon box */}
              <div className="bg-gradient-to-r from-[#cca72f]/25 via-[#cca72f]/15 to-[#cca72f]/25 p-3 border-b-2 border-[#003527]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 border-2 border-[#003527] bg-[#ffffff] rounded-md flex items-center justify-center">
                      <Calendar className="h-3.5 w-3.5 text-[#003527]" />
                    </div>
                    <div className="flex flex-col">
                      <strong className="text-xs font-bold uppercase tracking-wider text-[#003527] leading-none">Jadwal Pertemuan Wali Santri</strong>
                      <span className="text-[9px] text-[#895033] mt-0.5">Agenda rapat & pertemuan</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {meetings.length > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#003527] text-[#ffe088] text-[10px] font-bold border border-[#003527]">
                        {meetings.length}
                      </span>
                    )}
                    <div className="flex gap-1">
                      <div className="w-3 h-3 border-2 border-[#003527] bg-[#ffffff] rounded-sm" />
                      <div className="w-3 h-3 border-2 border-[#003527] bg-[#cca72f] rounded-sm" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Body — with subtle pattern + better card styling */}
              <div className="p-4 sm:p-5 relative">
                <div className="absolute inset-0 kraton-pattern opacity-[0.02] pointer-events-none" aria-hidden />
                <div className="relative space-y-3">
                  {meetingsLoading ? (
                    <div className="space-y-3">
                      {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                    </div>
                  ) : meetings.length > 0 ? (
                    meetings.map((m: { id: string; title: string; date: string; time: string; location?: string; description?: string }) => (
                      <div key={m.id} className="p-3 bg-[#064e3b]/5 rounded-lg border border-[#e4e2de] border-l-4 border-l-[#cca72f] hover:bg-[#064e3b]/8 transition-colors">
                        <p className="font-semibold text-sm text-[#003527] leading-tight">{m.title}</p>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#404944]">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-[#cca72f]" />
                            {new Date(m.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#cca72f]" />
                            {m.time}
                          </span>
                          {m.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#cca72f]" />
                              {m.location}
                            </span>
                          )}
                        </div>
                        {m.description && (
                          <p className="text-xs text-[#404944] mt-2 line-clamp-2 leading-relaxed">{m.description}</p>
                        )}
                      </div>
                    ))
                  ) : (
                    <EmptyState illustration="calendar" variant="compact" title="Jadwal pertemuan belum tersedia" message="Jadwal akan diperbarui oleh admin." />
                  )}
                </div>
              </div>
            </article>
          </motion.div>

          {/* Payment Info — moved to bottom (less urgent than announcements/meetings) */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card className="border border-[#e4e2de] shadow-md card-hover rounded-2xl bg-[#ffffff]">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-[#003527] flex items-center gap-2 mb-4">
                  <CreditCard className="h-5 w-5 text-[#cca72f]" />
                  Informasi Pembayaran
                </h3>
                {paymentsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : payments.length > 0 ? (
                  <div className="space-y-3">
                    {payments.map((payment: { id: string; title: string; amount: string; description?: string; dueDate?: string }) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 bg-[#064e3b]/5 rounded-lg">
                        <div>
                          <p className="font-medium text-sm text-[#003527]">{payment.title}</p>
                          {payment.description && (
                            <p className="text-xs text-[#404944]">{payment.description}</p>
                          )}
                          {payment.dueDate && (
                            <p className="text-xs text-[#404944]/80 mt-1 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Jatuh tempo: {new Date(payment.dueDate).toLocaleDateString('id-ID')}
                            </p>
                          )}
                        </div>
                        <Badge className="bg-[#cca72f]/20 text-[#895033] font-bold">{payment.amount}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState illustration="default" variant="compact" title="Informasi pembayaran belum tersedia" />
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Suggestion Form */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border border-[#e4e2de] shadow-md card-hover rounded-2xl bg-[#ffffff]">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-[#003527] flex items-center gap-2 mb-4">
                  <MessageSquare className="h-5 w-5 text-[#cca72f]" />
                  Kotak Saran & Kritik
                </h3>
                <form onSubmit={handleSuggestionSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="sug-name" className="text-sm">Nama *</Label>
                    <Input
                      id="sug-name"
                      name="name"
                      value={suggestionForm.name}
                      onChange={(e) => setSuggestionForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Nama Anda"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sug-email" className="text-sm">Email</Label>
                    <Input
                      id="sug-email"
                      name="email"
                      type="email"
                      value={suggestionForm.email}
                      onChange={(e) => setSuggestionForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="email@contoh.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Jenis</Label>
                    <div className="flex gap-2">
                      {['saran', 'kritik', 'keluhan'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setSuggestionForm(prev => ({ ...prev, type }))}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors capitalize ${
                            suggestionForm.type === type
                              ? 'bg-[#003527] text-white'
                              : 'bg-[#f5f3ef] text-[#003527] hover:bg-[#efeeea]'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sug-message" className="text-sm">Pesan *</Label>
                    <Textarea
                      id="sug-message"
                      name="message"
                      value={suggestionForm.message}
                      onChange={(e) => setSuggestionForm(prev => ({ ...prev, message: e.target.value }))}
                      placeholder="Tulis saran atau kritik Anda..."
                      rows={4}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full bg-[#003527] hover:bg-[#064e3b]">
                    {submitting ? 'Mengirim...' : 'Kirim Saran'}
                    <Send className="ml-2 h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

        </div>
      </div>

      {/* Announcement Detail Dialog — buka pengumuman penuh dengan MarkdownRenderer */}
      <Dialog open={!!selectedAnnouncement} onOpenChange={(open) => { if (!open) closeAnnouncement() }}>
        <DialogContent
          className="max-w-2xl max-h-[80vh] overflow-y-auto max-sm:fixed max-sm:inset-0 max-sm:max-h-none max-sm:max-w-none max-sm:h-full max-sm:w-full max-sm:rounded-none max-sm:top-0 max-sm:left-0 max-sm:translate-y-0 max-sm:[transform:none] max-sm:p-5"
          showCloseButton={false}
        >
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="Tutup" className="absolute right-4 top-4 z-10">
              <X className="h-4 w-4" />
            </Button>
          </DialogClose>
          {selectedAnnouncement && (
            <>
              <DialogTitle className="text-xl font-bold text-[#003527] pr-8">
                {selectedAnnouncement.title}
              </DialogTitle>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <Badge className="bg-[#cca72f]/20 text-[#895033] capitalize">
                  {selectedAnnouncement.type || 'pengumuman'}
                </Badge>
                {/* Category badge (revision #7) */}
                <Badge className="bg-[#003527]/8 text-[#003527] border border-[#003527]/15">
                  {wsCategoryLabel(selectedAnnouncement.category)}
                </Badge>
                <span className="text-xs text-[#404944]/80 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(selectedAnnouncement.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <div className="mt-4">
                {selectedAnnouncement.content
                  ? <MarkdownRenderer content={selectedAnnouncement.content} />
                  : <EmptyState illustration="pengumuman" variant="compact" title="Tidak ada isi pengumuman." />}
              </div>

              {/* Attachment — Surat Pengumuman (image or PDF) */}
              {selectedAnnouncement.attachmentUrl && (
                <div className="mt-4 pt-4 border-t border-[#e4e2de]">
                  {selectedAnnouncement.attachmentType === 'image' ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#895033] uppercase tracking-wide flex items-center gap-1.5">
                        <FileText className="h-3 w-3" />
                        Surat Pengumuman
                      </p>
                      <div className="rounded-lg overflow-hidden border-2 border-[#e4e2de] shadow-premium bg-[#fbf9f5]">
                        <img
                          src={selectedAnnouncement.attachmentUrl}
                          alt={`Surat pengumuman: ${selectedAnnouncement.title}`}
                          loading="lazy"
                          className="w-full h-auto object-contain max-h-[500px]"
                        />
                      </div>
                      <a
                        href={selectedAnnouncement.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#003527] hover:text-[#064e3b] transition-colors"
                      >
                        <Download className="h-3 w-3" />
                        Download surat pengumuman
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#895033] uppercase tracking-wide flex items-center gap-1.5">
                        <FileText className="h-3 w-3" />
                        Dokumen Pengumuman (PDF)
                      </p>
                      <div className="flex items-center gap-2">
                        <a
                          href={selectedAnnouncement.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#003527]/8 text-[#003527] text-xs font-semibold hover:bg-[#003527]/12 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Lihat PDF
                        </a>
                        <a
                          href={selectedAnnouncement.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#cca72f]/15 text-[#895033] text-xs font-semibold hover:bg-[#cca72f]/25 transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
