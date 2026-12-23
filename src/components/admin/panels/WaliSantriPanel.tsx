'use client'

/**
 * WaliSantriPanel — tab 'Wali Santri': jadwal pertemuan & pengumuman
 * khusus wali santri. Dipindahkan apa adanya dari AdminPanel.tsx
 * (mechanical extraction) — endpoint, dialog, dan toast tidak berubah.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, Loader2, Megaphone, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ImageUpload } from '../ImageUpload'
import { FileUpload } from '../FileUpload'
import { WS_CATEGORIES, wsCategoryLabel } from '@/lib/wali-santri-categories'

export default function WaliSantriPanel() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'meetings' | 'announcements'>('meetings')
  const [meetingForm, setMeetingForm] = useState<{
    id?: string
    title: string
    date: string
    time: string
    location: string
    description: string
    isActive: boolean
  } | null>(null)
  const [deleteMeeting, setDeleteMeeting] = useState<Record<string, unknown> | null>(null)
  const [announcementForm, setAnnouncementForm] = useState<{
    id?: string
    title: string
    content: string
    priority: number
    isActive: boolean
    attachmentUrl?: string
    attachmentType?: string
    category: string
  } | null>(null)
  const [deleteAnnouncement, setDeleteAnnouncement] = useState<Record<string, unknown> | null>(null)

  // Fetch meetings (admin)
  const { data: meetingsData, isLoading: meetingsLoading } = useQuery({
    queryKey: ['admin', 'wali-santri-meetings'],
    queryFn: async () => {
      const res = await fetch('/api/admin/wali-santri/meetings')
      if (!res.ok) return []
      return res.json()
    },
  })
  const meetings: Record<string, unknown>[] = Array.isArray(meetingsData) ? meetingsData : []

  // Fetch announcements (filter type='wali_santri' from admin announcements)
  const { data: announcementsData, isLoading: announcementsLoading } = useQuery({
    queryKey: ['admin', 'announcements'],
    queryFn: async () => {
      const res = await fetch('/api/admin/announcements')
      if (!res.ok) return []
      return res.json()
    },
  })
  const allAnnouncements: Record<string, unknown>[] = Array.isArray(announcementsData) ? announcementsData : (announcementsData?.announcements || [])
  const waliAnnouncements = allAnnouncements.filter((a) => a.type === 'wali_santri')

  // Meeting mutations
  const saveMeetingMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const isEdit = !!data.id
      const url = isEdit ? `/api/admin/wali-santri/meetings/${data.id}` : '/api/admin/wali-santri/meetings'
      const method = isEdit ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as { error?: string }).error || 'Gagal menyimpan')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'wali-santri-meetings'] })
      queryClient.invalidateQueries({ queryKey: ['wali-santri-meetings'] })
      toast.success('Jadwal pertemuan berhasil disimpan')
      setMeetingForm(null)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMeetingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/wali-santri/meetings/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'wali-santri-meetings'] })
      queryClient.invalidateQueries({ queryKey: ['wali-santri-meetings'] })
      toast.success('Jadwal pertemuan berhasil dihapus')
      setDeleteMeeting(null)
    },
    onError: () => toast.error('Gagal menghapus'),
  })

  // Announcement mutations (reuse existing /api/admin/announcements)
  const saveAnnouncementMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const isEdit = !!data.id
      const url = isEdit ? `/api/admin/announcements/${data.id}` : '/api/admin/announcements'
      const method = isEdit ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, type: 'wali_santri' }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as { error?: string }).error || 'Gagal menyimpan')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'announcements'] })
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      queryClient.invalidateQueries({ queryKey: ['wali-santri-announcements'] })
      toast.success('Pengumuman wali santri berhasil disimpan')
      setAnnouncementForm(null)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteAnnouncementMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/announcements/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'announcements'] })
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      queryClient.invalidateQueries({ queryKey: ['wali-santri-announcements'] })
      toast.success('Pengumuman berhasil dihapus')
      setDeleteAnnouncement(null)
    },
    onError: () => toast.error('Gagal menghapus'),
  })

  const openCreateMeeting = () => {
    setMeetingForm({ title: '', date: '', time: '', location: '', description: '', isActive: true })
  }
  const openEditMeeting = (m: Record<string, unknown>) => {
    setMeetingForm({
      id: m.id as string,
      title: m.title as string,
      date: m.date ? new Date(m.date as string).toISOString().slice(0, 10) : '',
      time: m.time as string,
      location: (m.location as string) || '',
      description: (m.description as string) || '',
      isActive: m.isActive !== false,
    })
  }

  const openCreateAnnouncement = () => {
    setAnnouncementForm({ title: '', content: '', priority: 0, isActive: true, attachmentUrl: '', attachmentType: '', category: 'umum' })
  }
  const openEditAnnouncement = (a: Record<string, unknown>) => {
    setAnnouncementForm({
      id: a.id as string,
      title: a.title as string,
      content: a.content as string,
      priority: (a.priority as number) || 0,
      isActive: a.isActive !== false,
      attachmentUrl: (a.attachmentUrl as string) || '',
      attachmentType: (a.attachmentType as string) || '',
      category: (a.category as string) || 'umum',
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a] flex items-center gap-2">
          <Users className="h-5 w-5 text-[#003527]" />
          Wali Santri
        </h2>
        <p className="text-sm text-[#404944]">Kelola jadwal pertemuan & pengumuman untuk wali santri</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setActiveTab('meetings')}
          className={`px-4 py-2 text-sm font-medium transition-colors relative rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === 'meetings' ? 'text-[#003527]' : 'text-[#404944] hover:text-[#1b1c1a]'
          }`}
        >
          <Calendar className="h-4 w-4 inline mr-1" />
          Jadwal Pertemuan
          <span className="ml-1.5 text-xs bg-[#003527]/15 text-[#003527] px-1.5 py-0.5 rounded-full">
            {meetings.length}
          </span>
          {activeTab === 'meetings' && <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#003527]" />}
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`px-4 py-2 text-sm font-medium transition-colors relative rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === 'announcements' ? 'text-[#003527]' : 'text-[#404944] hover:text-[#1b1c1a]'
          }`}
        >
          <Megaphone className="h-4 w-4 inline mr-1" />
          Pengumuman
          <span className="ml-1.5 text-xs bg-[#003527]/15 text-[#003527] px-1.5 py-0.5 rounded-full">
            {waliAnnouncements.length}
          </span>
          {activeTab === 'announcements' && <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#003527]" />}
        </button>
      </div>

      {/* Tab: Meetings */}
      {activeTab === 'meetings' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={openCreateMeeting} className="bg-[#003527] hover:bg-[#064e3b] text-white">
              <Plus className="h-4 w-4 mr-1" /> Tambah Pertemuan
            </Button>
          </div>
          <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f5f3ef]">
                    <TableHead>Judul</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Lokasi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {meetingsLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-[#003527]" /></TableCell></TableRow>
                  ) : meetings.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-[#404944]">Belum ada jadwal pertemuan</TableCell></TableRow>
                  ) : (
                    meetings.map((m) => (
                      <TableRow key={m.id as string} className="hover:bg-[#f5f3ef]/50">
                        <TableCell className="font-medium text-[#003527]">{m.title as string}</TableCell>
                        <TableCell className="text-sm">{m.date ? new Date(m.date as string).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</TableCell>
                        <TableCell className="text-sm">{m.time as string}</TableCell>
                        <TableCell className="text-sm text-[#404944]">{(m.location as string) || '-'}</TableCell>
                        <TableCell>
                          <Badge className={m.isActive ? 'bg-[#003527]/15 text-[#003527]' : 'bg-[#efeeea] text-[#404944]'}>
                            {m.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditMeeting(m)} aria-label="Edit jadwal pertemuan">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteMeeting(m)} aria-label="Hapus jadwal pertemuan">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Announcements */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={openCreateAnnouncement} className="bg-[#003527] hover:bg-[#064e3b] text-white">
              <Plus className="h-4 w-4 mr-1" /> Tambah Pengumuman
            </Button>
          </div>
          <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f5f3ef]">
                    <TableHead>Judul</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Prioritas</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {announcementsLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-[#003527]" /></TableCell></TableRow>
                  ) : waliAnnouncements.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-[#404944]">Belum ada pengumuman wali santri</TableCell></TableRow>
                  ) : (
                    waliAnnouncements.map((a) => (
                      <TableRow key={a.id as string} className="hover:bg-[#f5f3ef]/50">
                        <TableCell className="font-medium text-[#003527]">{a.title as string}</TableCell>
                        <TableCell>
                          <Badge className="bg-[#cca72f]/15 text-[#895033] border border-[#cca72f]/30">
                            {wsCategoryLabel((a.category as string) || 'umum')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{(a.priority as number) || 0}</TableCell>
                        <TableCell>
                          <Badge className={a.isActive ? 'bg-[#003527]/15 text-[#003527]' : 'bg-[#efeeea] text-[#404944]'}>
                            {a.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{a.createdAt ? new Date(a.createdAt as string).toLocaleDateString('id-ID') : '-'}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditAnnouncement(a)} aria-label="Edit pengumuman wali santri">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteAnnouncement(a)} aria-label="Hapus pengumuman wali santri">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {/* Meeting Form Dialog */}
      <Dialog open={!!meetingForm} onOpenChange={(open) => { if (!open) setMeetingForm(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{meetingForm?.id ? 'Edit Pertemuan' : 'Tambah Pertemuan'}</DialogTitle>
            <DialogDescription>Jadwal pertemuan wali santri</DialogDescription>
          </DialogHeader>
          {meetingForm && (
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-sm">Judul *</Label>
                <Input value={meetingForm.title} onChange={(e) => setMeetingForm({ ...meetingForm, title: e.target.value })} placeholder="Pertemuan Wali Santri Semester..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">Tanggal *</Label>
                  <Input type="date" value={meetingForm.date} onChange={(e) => setMeetingForm({ ...meetingForm, date: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Waktu *</Label>
                  <Input value={meetingForm.time} onChange={(e) => setMeetingForm({ ...meetingForm, time: e.target.value })} placeholder="09:00 - 11:00" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Lokasi</Label>
                <Input value={meetingForm.location} onChange={(e) => setMeetingForm({ ...meetingForm, location: e.target.value })} placeholder="Aula Madrasah" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Deskripsi</Label>
                <Textarea value={meetingForm.description} onChange={(e) => setMeetingForm({ ...meetingForm, description: e.target.value })} rows={3} placeholder="Agenda pertemuan..." />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <Label htmlFor="meeting-active" className="cursor-pointer">Aktif (tampil di publik)</Label>
                <Switch id="meeting-active" checked={meetingForm.isActive} onCheckedChange={(checked) => setMeetingForm({ ...meetingForm, isActive: checked })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMeetingForm(null)}>Batal</Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              disabled={saveMeetingMutation.isPending}
              onClick={() => meetingForm && saveMeetingMutation.mutate(meetingForm)}
            >
              {saveMeetingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Announcement Form Dialog */}
      <Dialog open={!!announcementForm} onOpenChange={(open) => { if (!open) setAnnouncementForm(null) }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{announcementForm?.id ? 'Edit Pengumuman' : 'Tambah Pengumuman'}</DialogTitle>
            <DialogDescription>Pengumuman khusus untuk wali santri</DialogDescription>
          </DialogHeader>
          {announcementForm && (
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-sm">Judul *</Label>
                <Input value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} placeholder="Pengumuman untuk wali santri..." />
              </div>

              {/* Kategori Pengumuman (revision #7) */}
              <div className="space-y-1.5">
                <Label className="text-sm">Kategori</Label>
                <Select
                  value={announcementForm.category}
                  onValueChange={(value) => setAnnouncementForm({ ...announcementForm, category: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {WS_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground">
                  Kategori menentukan label pengumuman & prefix body notifikasi push.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-sm">Konten *</Label>
                <Textarea value={announcementForm.content} onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })} rows={4} placeholder="Isi pengumuman..." />
              </div>

              {/* Attachment — Upload Gambar (surat/photo pengumuman) */}
              <div className="space-y-1.5">
                <Label className="text-sm">Lampiran Gambar (Surat Pengumuman)</Label>
                <ImageUpload
                  value={announcementForm.attachmentUrl || ''}
                  onChange={(url) => setAnnouncementForm({ ...announcementForm, attachmentUrl: url, attachmentType: url ? 'image' : '' })}
                  folder="mdta/announcements"
                  aspectRatio="portrait"
                  hint="Upload scan surat pengumuman atau gambar pengumuman resmi (JPG/PNG, maks 10MB)"
                />
              </div>

              {/* Attachment — Upload PDF */}
              <div className="space-y-1.5">
                <Label className="text-sm">Lampiran PDF (Dokumen Resmi)</Label>
                <FileUpload
                  value={announcementForm.attachmentType === 'pdf' ? announcementForm.attachmentUrl || '' : ''}
                  onChange={(url) => setAnnouncementForm({ ...announcementForm, attachmentUrl: url, attachmentType: url ? 'pdf' : '' })}
                  folder="mdta/announcements"
                  hint="Upload dokumen PDF pengumuman resmi (maks 25MB)"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">Prioritas</Label>
                  <Input type="number" value={announcementForm.priority} onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: Number(e.target.value) })} placeholder="0" />
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3 mt-5">
                  <Label htmlFor="ann-active" className="cursor-pointer text-sm">Aktif</Label>
                  <Switch id="ann-active" checked={announcementForm.isActive} onCheckedChange={(checked) => setAnnouncementForm({ ...announcementForm, isActive: checked })} />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnnouncementForm(null)}>Batal</Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              disabled={saveAnnouncementMutation.isPending}
              onClick={() => announcementForm && saveAnnouncementMutation.mutate(announcementForm)}
            >
              {saveAnnouncementMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmations */}
      <AlertDialog open={!!deleteMeeting} onOpenChange={(open) => { if (!open) setDeleteMeeting(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Jadwal Pertemuan?</AlertDialogTitle>
            <AlertDialogDescription>{deleteMeeting?.title as string}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ba1a1a] hover:bg-[#ba1a1a] text-white"
              onClick={() => deleteMeeting && deleteMeetingMutation.mutate(deleteMeeting.id as string)}
            >
              {deleteMeetingMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteAnnouncement} onOpenChange={(open) => { if (!open) setDeleteAnnouncement(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pengumuman?</AlertDialogTitle>
            <AlertDialogDescription>{deleteAnnouncement?.title as string}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ba1a1a] hover:bg-[#ba1a1a] text-white"
              onClick={() => deleteAnnouncement && deleteAnnouncementMutation.mutate(deleteAnnouncement.id as string)}
            >
              {deleteAnnouncementMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
