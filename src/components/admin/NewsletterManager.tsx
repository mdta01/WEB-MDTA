'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Mail, MailPlus, Loader2, Trash2, Copy, Search, Users,
  UserCheck, UserX, CalendarPlus, RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'

/**
 * NewsletterManager — admin panel section for managing newsletter subscribers.
 *
 * Features:
 * - Stats cards: total / active / unsubscribed / this month
 * - Search filter (email + name, client-side)
 * - Manual add dialog (email + optional name)
 * - Toggle status (active ↔ unsubscribed)
 * - Copy one-click unsubscribe link (for embedding in emails / sharing)
 * - Delete with confirmation
 *
 * Visual style matches the rest of the admin panel (emerald + parchment).
 */

interface Subscriber {
  id: string
  email: string
  name: string | null
  status: string // 'active' | 'unsubscribed'
  unsubscribeToken: string
  source: string // 'website' | 'admin'
  createdAt: string
  updatedAt: string
}

interface NewsletterResponse {
  subscribers: Subscriber[]
  stats: {
    total: number
    active: number
    unsubscribed: number
    thisMonth: number
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric',
    })
  } catch {
    return '-'
  }
}

function StatCard({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-[#404944]">{title}</p>
            <p className="text-2xl font-bold text-[#1b1c1a] mt-1">{value}</p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function NewsletterManager() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [addEmail, setAddEmail] = useState('')
  const [addName, setAddName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Subscriber | null>(null)

  // ============ Queries ============
  const { data, isLoading, isError } = useQuery<NewsletterResponse>({
    queryKey: ['admin', 'newsletter'],
    queryFn: async () => {
      const res = await fetch('/api/admin/newsletter')
      if (!res.ok) throw new Error('gagal memuat')
      return res.json()
    },
  })

  // ============ Mutations ============
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin', 'newsletter'] })

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: addEmail, name: addName }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Gagal menambahkan')
      return json
    },
    onSuccess: (json) => {
      toast.success(json.reactivated ? 'Subscriber diaktifkan kembali' : 'Subscriber ditambahkan')
      setAddOpen(false)
      setAddEmail('')
      setAddName('')
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch('/api/admin/newsletter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      if (!res.ok) throw new Error('Gagal mengubah status')
      return res.json()
    },
    onSuccess: () => {
      toast.success('Status diperbarui')
      invalidate()
    },
    onError: () => toast.error('Gagal mengubah status'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/newsletter?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Gagal menghapus')
      return res.json()
    },
    onSuccess: () => {
      toast.success('Subscriber dihapus')
      setDeleteTarget(null)
      invalidate()
    },
    onError: () => toast.error('Gagal menghapus'),
  })

  // ============ Derived ============
  const subscribers = data?.subscribers || []
  const stats = data?.stats

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return subscribers
    return subscribers.filter(
      (s) =>
        s.email.toLowerCase().includes(q) ||
        (s.name || '').toLowerCase().includes(q),
    )
  }, [subscribers, search])

  const copyUnsubscribeLink = (s: Subscriber) => {
    const siteUrl = typeof window !== 'undefined' ? window.location.origin : ''
    const link = `${siteUrl}/api/newsletter/unsubscribe?token=${s.unsubscribeToken}`
    navigator.clipboard
      .writeText(link)
      .then(() => toast.success('Link unsubscribe disalin'))
      .catch(() => toast.error('Gagal menyalin link'))
  }

  const siteUrl = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="space-y-4">
      {/* ============ Stats ============ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Subscriber" value={stats?.total ?? 0} icon={<Mail className="h-6 w-6 text-[#003527]" />} color="bg-[#003527]/10" />
        <StatCard title="Aktif" value={stats?.active ?? 0} icon={<UserCheck className="h-6 w-6 text-green-700" />} color="bg-green-100" />
        <StatCard title="Berhenti" value={stats?.unsubscribed ?? 0} icon={<UserX className="h-6 w-6 text-[#ba1a1a]" />} color="bg-[#ba1a1a]/10" />
        <StatCard title="Bulan Ini" value={stats?.thisMonth ?? 0} icon={<CalendarPlus className="h-6 w-6 text-[#895033]" />} color="bg-[#895033]/10" />
      </div>

      {/* ============ Toolbar ============ */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#003527]" />
              Kelola Newsletter
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => invalidate()}
                className="border-[#e4e2de] text-[#003527] hover:bg-[#f5f3ef]"
                title="Muat ulang"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => setAddOpen(true)}
              >
                <MailPlus className="h-4 w-4 mr-2" />
                Tambah Manual
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#404944]/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari email atau nama…"
              className="pl-9 bg-white"
            />
          </div>

          {/* List — max height with scroll (long lists stay usable) */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-[#404944]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : isError ? (
            <p className="text-center py-12 text-sm text-[#ba1a1a]">
              Gagal memuat data subscriber.
            </p>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-10 w-10 mx-auto text-[#404944]/30 mb-3" />
              <p className="text-sm text-[#404944]">
                {search ? 'Tidak ada hasil yang cocok.' : 'Belum ada subscriber. Form di footer website akan mengisi data di sini.'}
              </p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto rounded-lg border border-[#e4e2de]">
              <Table>
                <TableHeader className="sticky top-0 bg-[#fbf9f5] z-10">
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead className="hidden sm:table-cell">Nama</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Sumber</TableHead>
                    <TableHead className="hidden md:table-cell">Tanggal</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium max-w-[180px] truncate" title={s.email}>
                        {s.email}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell max-w-[140px] truncate" title={s.name || ''}>
                        {s.name || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            s.status === 'active'
                              ? 'bg-green-100 text-green-800 hover:bg-green-100'
                              : 'bg-[#ba1a1a]/10 text-[#ba1a1a] hover:bg-[#ba1a1a]/10'
                          }
                        >
                          {s.status === 'active' ? 'Aktif' : 'Berhenti'}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-xs text-[#404944]">
                          {s.source === 'admin' ? 'Admin' : 'Website'}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-[#404944]">
                        {formatDate(s.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Toggle status */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs text-[#003527] hover:bg-[#f5f3ef]"
                            disabled={toggleMutation.isPending}
                            onClick={() =>
                              toggleMutation.mutate({
                                id: s.id,
                                status: s.status === 'active' ? 'unsubscribed' : 'active',
                              })
                            }
                            title={s.status === 'active' ? 'Set berhenti' : 'Aktifkan kembali'}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </Button>
                          {/* Copy unsubscribe link */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs text-[#003527] hover:bg-[#f5f3ef]"
                            onClick={() => copyUnsubscribeLink(s)}
                            title="Salin link unsubscribe"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          {/* Delete */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs text-[#ba1a1a] hover:bg-[#ba1a1a]/10"
                            onClick={() => setDeleteTarget(s)}
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Unsubscribe base URL hint */}
          <p className="mt-3 text-[11px] text-[#404944]/70">
            Link unsubscribe: <code className="bg-[#f5f3ef] px-1.5 py-0.5 rounded text-[10px]">{siteUrl}/api/newsletter/unsubscribe?token=&lt;token&gt;</code>
            {' '}— salin per-subscriber lewat tombol salin.
          </p>
        </CardContent>
      </Card>

      {/* ============ Add Dialog ============ */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Subscriber</DialogTitle>
            <DialogDescription>
              Daftarkan email wali santri secara manual (misalnya dari inputan luring).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="nl-email">Email <span className="text-[#ba1a1a]">*</span></Label>
              <Input
                id="nl-email"
                type="email"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="nama@email.com"
                className="bg-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nl-name">Nama</Label>
              <Input
                id="nl-name"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Bapak/Ibu …"
                className="bg-white"
                maxLength={100}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} className="border-[#e4e2de]">
              Batal
            </Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              onClick={() => addMutation.mutate()}
              disabled={addMutation.isPending || !addEmail.trim()}
            >
              {addMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ Delete Confirm ============ */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus subscriber?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.email} akan dihapus permanen dari daftar newsletter. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ba1a1a] hover:bg-[#9a1616] text-white"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
