'use client'

/**
 * PPDBPanel — tab 'Pendaftaran' (PPDB): daftar pendaftar, jadwal pendaftaran,
 * dan pengaturan PPDB. Dipindahkan apa adanya dari AdminPanel.tsx
 * (mechanical extraction) — endpoint, dialog, dan toast tidak berubah.
 */

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Calendar, ClipboardList, Clock, Database, Download, Eye, Filter,
  Loader2, Pencil, Plus, Save, Settings, Trash2, UserCheck, UserPlus, UserX, Users,
} from 'lucide-react'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Nilai enum formulir PPDB -> label yang enak dibaca panitia.
const PPDB_GENDER_LABEL: Record<string, string> = {
  'laki-laki': 'Laki-laki',
  'perempuan': 'Perempuan',
}
const PPDB_PARENT_STATUS_LABEL: Record<string, string> = {
  hidup: 'Hidup',
  meninggal: 'Meninggal',
}
const PPDB_HOUSING_LABEL: Record<string, string> = {
  nenek: 'Rumah Nenek',
  orang_tua: 'Rumah Orang Tua',
  saudara: 'Rumah Saudara',
  dinas: 'Rumah Dinas',
  sewa: 'Sewa/Kontrak',
}
const PPDB_LIVING_LABEL: Record<string, string> = {
  orang_tua: 'Orang Tua',
  wali: 'Wali',
  saudara: 'Saudara',
  panti: 'Panti',
  pesantren: 'Pesantren',
}
function ppdbEnum(value: unknown, map: Record<string, string>): string {
  const raw = String(value ?? '').trim()
  return raw ? map[raw] ?? raw : '-'
}

export default function PPDBPanel() {
  const queryClient = useQueryClient()
  const [selectedReg, setSelectedReg] = useState<Record<string, unknown> | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [detailReg, setDetailReg] = useState<Record<string, unknown> | null>(null)
  const [activeTab, setActiveTab] = useState<'pendaftar' | 'jadwal' | 'settings'>('pendaftar')
  const [migrating, setMigrating] = useState(false)
  // PPDB schedule form + delete state
  const [scheduleForm, setScheduleForm] = useState<{
    id?: string
    title: string
    startDate: string
    endDate: string
    location: string
    description: string
    order: number
    isActive: boolean
  } | null>(null)
  const [deleteSchedule, setDeleteSchedule] = useState<Record<string, unknown> | null>(null)

  // Fetch pendaftar
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'ppdb'],
    queryFn: async () => {
      const res = await fetch('/api/admin/ppdb')
      if (!res.ok) return []
      return res.json()
    },
  })

  // Fetch PPDB settings — use ADMIN endpoint (no-cache) so admin always
  // sees fresh data immediately after saving. Public /api/settings is cached
  // (max-age=60) for performance, which would delay admin's view of changes.
  const { data: settingsData } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const res = await fetch('/api/admin/settings')
      if (!res.ok) return []
      return res.json()
    },
  })
  const settings = Array.isArray(settingsData) ? settingsData : (settingsData?.settings || [])
  const getSetting = (key: string) => settings.find((s: { key: string }) => s.key === key)?.value || ''

  // PPDB settings: derive base values from settings, track user edits separately
  const ppdbBase = {
    ppdb_status: getSetting('ppdb_status') || 'open',
    ppdb_info: getSetting('ppdb_info') || '',
    ppdb_requirements: getSetting('ppdb_requirements') || '',
    ppdb_contact: getSetting('ppdb_contact') || '',
    ppdb_panitia_phone: getSetting('ppdb_panitia_phone') || '',
  }
  const [ppdbOverrides, setPpdbOverrides] = useState<Record<string, string>>({})
  // Merge: user overrides take precedence over base values
  const ppdbEdits = { ...ppdbBase, ...ppdbOverrides }
  const setPpdbEdit = (key: string, value: string) => setPpdbOverrides(prev => ({ ...prev, [key]: value }))

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/admin/ppdb/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Gagal mengubah status')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ppdb'] })
      toast.success('Status pendaftaran berhasil diperbarui')
      setSelectedReg(null)
    },
    onError: () => {
      toast.error('Gagal mengubah status')
    },
  })

  const saveSettingsMutation = useMutation({
    mutationFn: async (edits: Record<string, string>) => {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: Object.entries(edits).map(([key, value]) => ({ key, value })) }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan pengaturan')
      return res.json()
    },
    onSuccess: () => {
      // Invalidate BOTH admin and public settings queries:
      // - ['admin', 'settings'] = admin panel (fetches from /api/admin/settings, no-cache)
      // - ['settings'] = public site (fetches from /api/settings, max-age=60)
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      setPpdbOverrides({}) // clear overrides after save (base will refresh from server)
      toast.success('Pengaturan PPDB berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan pengaturan')
    },
  })

  // Fetch PPDB schedules (admin)
  const { data: schedulesData, isLoading: schedulesLoading } = useQuery({
    queryKey: ['admin', 'ppdb-schedules'],
    queryFn: async () => {
      const res = await fetch('/api/admin/ppdb/schedules')
      if (!res.ok) return []
      return res.json()
    },
  })
  const schedules: Record<string, unknown>[] = Array.isArray(schedulesData) ? schedulesData : []

  // Schedule mutations
  const saveScheduleMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const isEdit = !!data.id
      const url = isEdit ? `/api/admin/ppdb/schedules/${data.id}` : '/api/admin/ppdb/schedules'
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
      queryClient.invalidateQueries({ queryKey: ['admin', 'ppdb-schedules'] })
      queryClient.invalidateQueries({ queryKey: ['ppdb-schedules'] })
      toast.success('Jadwal pendaftaran berhasil disimpan')
      setScheduleForm(null)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteScheduleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/ppdb/schedules/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ppdb-schedules'] })
      queryClient.invalidateQueries({ queryKey: ['ppdb-schedules'] })
      toast.success('Jadwal pendaftaran berhasil dihapus')
      setDeleteSchedule(null)
    },
    onError: () => toast.error('Gagal menghapus'),
  })

  const openCreateSchedule = () => {
    setScheduleForm({ title: '', startDate: '', endDate: '', location: '', description: '', order: 0, isActive: true })
  }
  const openEditSchedule = (s: Record<string, unknown>) => {
    setScheduleForm({
      id: s.id as string,
      title: s.title as string,
      startDate: s.startDate ? new Date(s.startDate as string).toISOString().slice(0, 10) : '',
      endDate: s.endDate ? new Date(s.endDate as string).toISOString().slice(0, 10) : '',
      location: (s.location as string) || '',
      description: (s.description as string) || '',
      order: (s.order as number) || 0,
      isActive: s.isActive !== false,
    })
  }

  const items: Record<string, unknown>[] = Array.isArray(data) ? data : []

  // Statistik
  const stats = useMemo(() => {
    const total = items.length
    const pending = items.filter(i => i.status === 'pending').length
    const accepted = items.filter(i => i.status === 'accepted').length
    const rejected = items.filter(i => i.status === 'rejected').length
    return { total, pending, accepted, rejected }
  }, [items])

  // Filter by status
  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items
    return items.filter(i => i.status === statusFilter)
  }, [items, statusFilter])

  // Export CSV
  const handleExportCSV = () => {
    if (filteredItems.length === 0) {
      toast.error('Tidak ada data untuk diexport')
      return
    }
    // Revision #7 — CSV headers/fields aligned with the new PPDBRegistration
    // schema (NIK / KK / ayah & ibu status / etc.). Order matches the detail
    // dialog for consistency.
    const headers = [
      'Nama', 'NIK', 'Nomor KK', 'NISN', 'Jenis Kelamin', 'Tempat Lahir', 'Tanggal Lahir',
      'Alamat', 'Jumlah Saudara', 'Anak Ke-',
      'Nama Sekolah', 'Kelas', 'Alamat Sekolah',
      'Nama Ayah', 'Status Ayah', 'NIK Ayah', 'No. HP Ayah',
      'Nama Ibu', 'Status Ibu', 'NIK Ibu', 'No. HP Ibu',
      'Nama Wali', 'NIK Wali',
      'Status Rumah', 'Tinggal Bersama', 'No. HP/WA',
      'Status', 'Tanggal Daftar',
    ]
    const rows = filteredItems.map(reg => [
      (reg.name as string) || '-',
      (reg.nik as string) || '-',
      (reg.nokk as string) || '-',
      (reg.nisn as string) || '-',
      ppdbEnum(reg.gender, PPDB_GENDER_LABEL),
      (reg.birthPlace as string) || '-',
      reg.birthDate ? new Date(reg.birthDate as string).toLocaleDateString('id-ID') : '-',
      (reg.address as string) || '-',
      reg.siblingsCount != null ? String(reg.siblingsCount) : '-',
      reg.childOrder != null ? String(reg.childOrder) : '-',
      (reg.previousSchool as string) || '-',
      (reg.schoolClass as string) || '-',
      (reg.schoolAddress as string) || '-',
      (reg.fatherName as string) || '-',
      ppdbEnum(reg.fatherStatus, PPDB_PARENT_STATUS_LABEL),
      (reg.fatherNik as string) || '-',
      (reg.fatherPhone as string) || '-',
      (reg.motherName as string) || '-',
      ppdbEnum(reg.motherStatus, PPDB_PARENT_STATUS_LABEL),
      (reg.motherNik as string) || '-',
      (reg.motherPhone as string) || '-',
      (reg.guardianName as string) || '-',
      (reg.guardianNik as string) || '-',
      ppdbEnum(reg.housingStatus, PPDB_HOUSING_LABEL),
      ppdbEnum(reg.livingWith, PPDB_LIVING_LABEL),
      (reg.contactPhone as string) || '-',
      reg.status === 'accepted' ? 'Diterima' : reg.status === 'rejected' ? 'Ditolak' : 'Menunggu',
      reg.createdAt ? new Date(reg.createdAt as string).toLocaleDateString('id-ID') : '-',
    ])
    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ppdb-export-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filteredItems.length} pendaftar ke CSV`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1b1c1a] flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#003527]" />
            Pendaftaran Santri Baru (PPDB)
          </h2>
          <p className="text-sm text-[#404944]">Kelola pendaftaran & pengaturan PPDB</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredItems.length === 0}
            className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de]"
          >
            <Download className="h-4 w-4 mr-1" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setActiveTab('pendaftar')}
          className={`px-4 py-2 text-sm font-medium transition-colors relative rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === 'pendaftar'
              ? 'text-[#003527]'
              : 'text-[#404944] hover:text-[#1b1c1a]'
          }`}
        >
          <Users className="h-4 w-4 inline mr-1" />
          Pendaftar
          <span className="ml-1.5 text-xs bg-[#003527]/15 text-[#003527] px-1.5 py-0.5 rounded-full">
            {stats.total}
          </span>
          {activeTab === 'pendaftar' && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#003527]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('jadwal')}
          className={`px-4 py-2 text-sm font-medium transition-colors relative rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === 'jadwal'
              ? 'text-[#003527]'
              : 'text-[#404944] hover:text-[#1b1c1a]'
          }`}
        >
          <Calendar className="h-4 w-4 inline mr-1" />
          Jadwal Pendaftaran
          <span className="ml-1.5 text-xs bg-[#003527]/15 text-[#003527] px-1.5 py-0.5 rounded-full">
            {schedules.length}
          </span>
          {activeTab === 'jadwal' && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#003527]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 text-sm font-medium transition-colors relative rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === 'settings'
              ? 'text-[#003527]'
              : 'text-[#404944] hover:text-[#1b1c1a]'
          }`}
        >
          <Settings className="h-4 w-4 inline mr-1" />
          Pengaturan PPDB
          {activeTab === 'settings' && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#003527]" />
          )}
        </button>
      </div>

      {/* Tab: Pendaftar */}
      {activeTab === 'pendaftar' && (
        <>
          {/* Statistik cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#ffffff] rounded-lg border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#003527]/15 flex items-center justify-center shrink-0">
                <UserPlus className="h-5 w-5 text-[#003527]" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-[#1b1c1a] leading-none">{stats.total}</p>
                <p className="text-xs text-[#404944] mt-1">Total Pendaftar</p>
              </div>
            </div>
            <div className="bg-[#ffffff] rounded-lg border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#cca72f]/20 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5 text-[#895033]" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-[#1b1c1a] leading-none">{stats.pending}</p>
                <p className="text-xs text-[#404944] mt-1">Menunggu</p>
              </div>
            </div>
            <div className="bg-[#ffffff] rounded-lg border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#003527]/15 flex items-center justify-center shrink-0">
                <UserCheck className="h-5 w-5 text-[#003527]" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-[#1b1c1a] leading-none">{stats.accepted}</p>
                <p className="text-xs text-[#404944] mt-1">Diterima</p>
              </div>
            </div>
            <div className="bg-[#ffffff] rounded-lg border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#ba1a1a]/10 flex items-center justify-center shrink-0">
                <UserX className="h-5 w-5 text-[#ba1a1a]" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-[#1b1c1a] leading-none">{stats.rejected}</p>
                <p className="text-xs text-[#404944] mt-1">Ditolak</p>
              </div>
            </div>
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="h-4 w-4 text-[#404944]/80" />
            <span className="text-sm text-[#404944]">Filter:</span>
            {[
              { value: 'all', label: 'Semua', count: stats.total },
              { value: 'pending', label: 'Menunggu', count: stats.pending },
              { value: 'accepted', label: 'Diterima', count: stats.accepted },
              { value: 'rejected', label: 'Ditolak', count: stats.rejected },
            ].map(f => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  statusFilter === f.value
                    ? 'bg-[#003527] text-white'
                    : 'bg-[#003527]/5 text-[#003527] hover:bg-[#003527]/15'
                }`}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f5f3ef]">
                    <TableHead>#</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>Jenis Kelamin</TableHead>
                    <TableHead>Ayah</TableHead>
                    <TableHead>Ibu</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tgl Daftar</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#003527]" />
                      </TableCell>
                    </TableRow>
                  ) : filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-[#404944]">
                        {items.length === 0 ? 'Belum ada pendaftaran' : 'Tidak ada pendaftar untuk filter ini'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredItems.map((reg, idx) => (
                      <TableRow key={reg.id as string} className="hover:bg-[#f5f3ef]/50">
                        <TableCell className="text-[#404944]/80 text-xs">{idx + 1}</TableCell>
                        <TableCell className="font-medium">{reg.name as string}</TableCell>
                        <TableCell className="text-sm">{ppdbEnum(reg.gender, PPDB_GENDER_LABEL)}</TableCell>
                        <TableCell className="text-sm">{(reg.fatherName as string) || '-'}</TableCell>
                        <TableCell className="text-sm">{(reg.motherName as string) || '-'}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              reg.status === 'accepted'
                                ? 'bg-[#003527]/15 text-[#003527]'
                                : reg.status === 'rejected'
                                ? 'bg-[#ba1a1a]/10 text-[#ba1a1a]'
                                : 'bg-[#cca72f]/20 text-[#895033]'
                            }
                          >
                            {reg.status === 'accepted' ? 'Diterima' : reg.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          {reg.createdAt ? new Date(reg.createdAt as string).toLocaleDateString('id-ID') : '-'}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#003527] hover:text-[#003527] hover:bg-[#003527]/8 h-8"
                              onClick={() => setDetailReg(reg)}
                              title="Lihat detail"
                              aria-label="Lihat detail pendaftar"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] h-8"
                              onClick={() => {
                                setSelectedReg(reg)
                                setNewStatus(reg.status as string)
                              }}
                              title="Ubah status"
                            >
                              Ubah Status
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
        </>
      )}

      {/* Tab: Jadwal Pendaftaran */}
      {activeTab === 'jadwal' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={openCreateSchedule} className="bg-[#003527] hover:bg-[#064e3b] text-white">
              <Plus className="h-4 w-4 mr-1" /> Tambah Jadwal
            </Button>
          </div>
          <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f5f3ef]">
                    <TableHead>Urutan</TableHead>
                    <TableHead>Judul</TableHead>
                    <TableHead>Tanggal Mulai</TableHead>
                    <TableHead>Tanggal Selesai</TableHead>
                    <TableHead>Lokasi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedulesLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-[#003527]" /></TableCell></TableRow>
                  ) : schedules.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-[#404944]">Belum ada jadwal pendaftaran</TableCell></TableRow>
                  ) : (
                    schedules.map((s) => (
                      <TableRow key={s.id as string} className="hover:bg-[#f5f3ef]/50">
                        <TableCell className="text-sm text-[#404944]">{(s.order as number) || 0}</TableCell>
                        <TableCell className="font-medium text-[#003527]">{s.title as string}</TableCell>
                        <TableCell className="text-sm">{s.startDate ? new Date(s.startDate as string).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</TableCell>
                        <TableCell className="text-sm">{s.endDate ? new Date(s.endDate as string).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</TableCell>
                        <TableCell className="text-sm text-[#404944]">{(s.location as string) || '-'}</TableCell>
                        <TableCell>
                          <Badge className={s.isActive ? 'bg-[#003527]/15 text-[#003527]' : 'bg-[#efeeea] text-[#404944]'}>
                            {s.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditSchedule(s)} aria-label="Edit jadwal pendaftaran">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteSchedule(s)} aria-label="Hapus jadwal pendaftaran">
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

      {/* Schedule Form Dialog */}
      <Dialog open={!!scheduleForm} onOpenChange={(open) => { if (!open) setScheduleForm(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{scheduleForm?.id ? 'Edit Jadwal' : 'Tambah Jadwal'}</DialogTitle>
            <DialogDescription>Jadwal tahapan pendaftaran PPDB</DialogDescription>
          </DialogHeader>
          {scheduleForm && (
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-sm">Judul *</Label>
                <Input value={scheduleForm.title} onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })} placeholder="Pendaftaran Tahap 1 / Tes Seleksi / Daftar Ulang..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">Tanggal Mulai *</Label>
                  <Input type="date" value={scheduleForm.startDate} onChange={(e) => setScheduleForm({ ...scheduleForm, startDate: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Tanggal Selesai</Label>
                  <Input type="date" value={scheduleForm.endDate} onChange={(e) => setScheduleForm({ ...scheduleForm, endDate: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Lokasi</Label>
                <Input value={scheduleForm.location} onChange={(e) => setScheduleForm({ ...scheduleForm, location: e.target.value })} placeholder="Madrasah MDTA Miftahul Ulum 01" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Deskripsi</Label>
                <Textarea value={scheduleForm.description} onChange={(e) => setScheduleForm({ ...scheduleForm, description: e.target.value })} rows={3} placeholder="Keterangan jadwal..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">Urutan</Label>
                  <Input type="number" value={scheduleForm.order} onChange={(e) => setScheduleForm({ ...scheduleForm, order: Number(e.target.value) })} placeholder="0" />
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3 mt-5">
                  <Label htmlFor="sched-active" className="cursor-pointer text-sm">Aktif</Label>
                  <Switch id="sched-active" checked={scheduleForm.isActive} onCheckedChange={(checked) => setScheduleForm({ ...scheduleForm, isActive: checked })} />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleForm(null)}>Batal</Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              disabled={saveScheduleMutation.isPending}
              onClick={() => scheduleForm && saveScheduleMutation.mutate(scheduleForm)}
            >
              {saveScheduleMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Schedule Confirmation */}
      <AlertDialog open={!!deleteSchedule} onOpenChange={(open) => { if (!open) setDeleteSchedule(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Jadwal Pendaftaran?</AlertDialogTitle>
            <AlertDialogDescription>{deleteSchedule?.title as string}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ba1a1a] hover:bg-[#ba1a1a] text-white"
              onClick={() => deleteSchedule && deleteScheduleMutation.mutate(deleteSchedule.id as string)}
            >
              {deleteScheduleMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Tab: Settings PPDB (sync dengan publik) */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          {/* Database Migration Tool — adds kkUrl, aktaUrl, fotoUrl columns */}
          <Card className="border-[#cca72f]/30 bg-[#cca72f]/5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-4 w-4 text-[#895033]" />
                Migrasi Database PPDB
              </CardTitle>
              <p className="text-xs text-[#404944]">
                Tambahkan kolom kkUrl, aktaUrl, fotoUrl ke tabel PPDBRegistration.
                Jalankan sekali setelah update form PPDB multi-step.
              </p>
            </CardHeader>
            <CardContent>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    setMigrating(true)
                    const res = await fetch('/api/admin/migrate-ppdb', { method: 'POST' })
                    const data = await res.json()
                    if (res.ok && data.success) {
                      toast.success('Migrasi berhasil!', {
                        description: 'Kolom kkUrl, aktaUrl, fotoUrl sudah tersedia.',
                      })
                    } else {
                      toast.error('Migrasi gagal', {
                        description: data.message || 'Cek log untuk detail.',
                      })
                    }
                  } catch {
                    toast.error('Gagal menjalankan migrasi')
                  } finally {
                    setMigrating(false)
                  }
                }}
                disabled={migrating}
                className="bg-[#895033] hover:bg-[#7a4f26] text-white"
              >
                {migrating ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Database className="h-4 w-4 mr-1" />
                )}
                {migrating ? 'Migrasi...' : 'Jalankan Migrasi'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#003527]" />
                Pengaturan PPDB
              </CardTitle>
              <p className="text-xs text-[#404944]">
                Pengaturan ini akan otomatis sinkron dengan halaman PPDB publik.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Status PPDB */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Status PPDB</Label>
                <Select
                  value={ppdbEdits.ppdb_status || 'open'}
                  onValueChange={(val) => setPpdbEdit('ppdb_status', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">🟢 Dibuka</SelectItem>
                    <SelectItem value="closed">🔴 Ditutup</SelectItem>
                    <SelectItem value="soon">🟡 Segera Dibuka</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-[#404944]">
                  Menentukan apakah form pendaftaran di halaman publik aktif atau tidak.
                </p>
              </div>

              {/* Info PPDB */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Info PPDB</Label>
                <Textarea
                  value={ppdbEdits.ppdb_info || ''}
                  onChange={(e) => setPpdbEdit('ppdb_info', e.target.value)}
                  placeholder="Informasi umum PPDB (tahun ajaran, jadwal, dll)"
                  rows={3}
                />
              </div>

              {/* Persyaratan */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Persyaratan</Label>
                <Textarea
                  value={ppdbEdits.ppdb_requirements || ''}
                  onChange={(e) => setPpdbEdit('ppdb_requirements', e.target.value)}
                  placeholder="Satu persyaratan per baris"
                  rows={5}
                />
                <p className="text-xs text-[#404944]">
                  Tulis satu persyaratan per baris. Akan tampil sebagai list di halaman publik.
                </p>
              </div>

              {/* Kontak PPDB */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Kontak PPDB</Label>
                <Textarea
                  value={ppdbEdits.ppdb_contact || ''}
                  onChange={(e) => setPpdbEdit('ppdb_contact', e.target.value)}
                  placeholder="Satu kontak per baris (Nama - No. HP)"
                  rows={3}
                />
                <p className="text-xs text-[#404944]">
                  Format: &quot;Nama - No. HP&quot; per baris. Akan tampil sebagai list kontak di halaman publik.
                </p>
              </div>

              {/* Nomor WhatsApp Utama Panitia */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Nomor WhatsApp Utama Panitia</Label>
                <Input
                  value={ppdbEdits.ppdb_panitia_phone || ''}
                  onChange={(e) => setPpdbEdit('ppdb_panitia_phone', e.target.value)}
                  placeholder="08xxxxxxxxxx atau 62xxxxxxxxxxx"
                />
                <p className="text-xs text-[#404944]">
                  Nomor ini akan tampil sebagai tombol &quot;Chat WhatsApp Panitia&quot; utama di halaman PPDB. Format bebas (0/62/+62), otomatis dinormalisasi.
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  className="bg-[#003527] hover:bg-[#064e3b] text-white"
                  onClick={() => saveSettingsMutation.mutate(ppdbEdits)}
                  disabled={saveSettingsMutation.isPending}
                >
                  {saveSettingsMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Simpan Pengaturan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Status Update Dialog */}
      <Dialog open={!!selectedReg} onOpenChange={(open) => { if (!open) setSelectedReg(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Status Pendaftaran</DialogTitle>
            <DialogDescription>
              Ubah status pendaftaran untuk {selectedReg?.name as string}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Menunggu</SelectItem>
                  <SelectItem value="accepted">Diterima</SelectItem>
                  <SelectItem value="rejected">Ditolak</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {selectedReg && (
              <div className="space-y-2 text-sm bg-[#f5f3ef] rounded-lg p-3">
                <p><span className="text-[#404944]">Nama:</span> <span className="font-medium">{selectedReg.name as string}</span></p>
                <p><span className="text-[#404944]">Tempat, Tanggal Lahir:</span> {selectedReg.birthPlace as string}, {selectedReg.birthDate ? new Date(selectedReg.birthDate as string).toLocaleDateString('id-ID') : '-'}</p>
                <p><span className="text-[#404944]">Orang Tua:</span> {selectedReg.parentName as string}</p>
                <p><span className="text-[#404944]">No. HP:</span> {selectedReg.parentPhone as string}</p>
                {Boolean(selectedReg.address) && <p><span className="text-[#404944]">Alamat:</span> {selectedReg.address as string}</p>}
                {Boolean(selectedReg.previousSchool) && <p><span className="text-[#404944]">Sekolah Asal:</span> {selectedReg.previousSchool as string}</p>}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedReg(null)}>Batal</Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              onClick={() => {
                if (selectedReg && newStatus) {
                  updateMutation.mutate({ id: selectedReg.id as string, status: newStatus })
                }
              }}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog — view full pendaftar info */}
      <Dialog open={!!detailReg} onOpenChange={(open) => { if (!open) setDetailReg(null) }}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#003527]" />
              Detail Pendaftar
            </DialogTitle>
            <DialogDescription>
              Informasi lengkap pendaftar
            </DialogDescription>
          </DialogHeader>
          {detailReg && (
            <div className="space-y-4 py-2">
              {/* Header */}
              <div className="bg-gradient-to-br from-[#003527]/5 to-[#cca72f]/5 rounded-lg p-4 border border-[#e4e2de]">
                <p className="font-bold text-lg text-[#003527]">{detailReg.name as string}</p>
                <Badge className="mt-1.5" variant="secondary">
                  {detailReg.status === 'accepted' ? '✅ Diterima' : detailReg.status === 'rejected' ? '❌ Ditolak' : '⏳ Menunggu'}
                </Badge>
              </div>

              {/* A. Data Calon Santri */}
              <div>
                <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">A. Data Calon Santri</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <DetailField label="Nama" value={detailReg.name as string} />
                  <DetailField label="NIK" value={(detailReg.nik as string) || '-'} />
                  <DetailField label="Nomor KK" value={(detailReg.nokk as string) || '-'} />
                  <DetailField label="Jenis Kelamin" value={ppdbEnum(detailReg.gender, PPDB_GENDER_LABEL)} />
                  <DetailField label="NISN" value={(detailReg.nisn as string) || '-'} />
                  <DetailField label="Tempat Lahir" value={detailReg.birthPlace as string} />
                  <DetailField label="Tanggal Lahir" value={detailReg.birthDate ? new Date(detailReg.birthDate as string).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
                  <DetailField label="Jumlah Saudara" value={detailReg.siblingsCount != null ? String(detailReg.siblingsCount) : '-'} />
                  <DetailField label="Anak ke-" value={detailReg.childOrder != null ? String(detailReg.childOrder) : '-'} />
                </div>
                {(detailReg.address as string) && (
                  <DetailField label="Alamat" value={detailReg.address as string} full />
                )}
              </div>

              {/* B. Asal Sekolah */}
              <div>
                <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">B. Asal Sekolah</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <DetailField label="Nama Sekolah" value={(detailReg.previousSchool as string) || '-'} />
                  <DetailField label="Kelas" value={(detailReg.schoolClass as string) || '-'} />
                </div>
                {(detailReg.schoolAddress as string) && (
                  <DetailField label="Alamat Sekolah" value={detailReg.schoolAddress as string} full />
                )}
              </div>

              {/* C. Data Ayah */}
              <div>
                <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">C. Data Ayah</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <DetailField label="Nama" value={(detailReg.fatherName as string) || '-'} />
                  <DetailField label="Status" value={ppdbEnum(detailReg.fatherStatus, PPDB_PARENT_STATUS_LABEL)} />
                  <DetailField label="NIK" value={(detailReg.fatherNik as string) || '-'} />
                  <DetailField label="Tempat Lahir" value={(detailReg.fatherBirthPlace as string) || '-'} />
                  <DetailField label="Tanggal Lahir" value={detailReg.fatherBirthDate ? new Date(detailReg.fatherBirthDate as string).toLocaleDateString('id-ID') : '-'} />
                  <DetailField label="Pendidikan" value={(detailReg.fatherEducation as string) || '-'} />
                  <DetailField label="Pekerjaan" value={(detailReg.fatherJob as string) || '-'} />
                  <DetailField label="No. HP" value={(detailReg.fatherPhone as string) || '-'} link={`tel:${detailReg.fatherPhone}`} />
                </div>
                {(detailReg.fatherAddress as string) && (
                  <DetailField label="Alamat" value={detailReg.fatherAddress as string} full />
                )}
              </div>

              {/* D. Data Ibu */}
              <div>
                <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">D. Data Ibu</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <DetailField label="Nama" value={(detailReg.motherName as string) || '-'} />
                  <DetailField label="Status" value={ppdbEnum(detailReg.motherStatus, PPDB_PARENT_STATUS_LABEL)} />
                  <DetailField label="NIK" value={(detailReg.motherNik as string) || '-'} />
                  <DetailField label="Tempat Lahir" value={(detailReg.motherBirthPlace as string) || '-'} />
                  <DetailField label="Tanggal Lahir" value={detailReg.motherBirthDate ? new Date(detailReg.motherBirthDate as string).toLocaleDateString('id-ID') : '-'} />
                  <DetailField label="Pendidikan" value={(detailReg.motherEducation as string) || '-'} />
                  <DetailField label="Pekerjaan" value={(detailReg.motherJob as string) || '-'} />
                  <DetailField label="No. HP" value={(detailReg.motherPhone as string) || '-'} link={`tel:${detailReg.motherPhone}`} />
                </div>
                {(detailReg.motherAddress as string) && (
                  <DetailField label="Alamat" value={detailReg.motherAddress as string} full />
                )}
              </div>

              {/* D2. Data Wali — tampil bila ada isian */}
              {Boolean(
                detailReg.guardianName || detailReg.guardianNik || detailReg.guardianBirthPlace ||
                  detailReg.guardianBirthDate || detailReg.guardianEducation || detailReg.guardianJob ||
                  detailReg.guardianAddress
              ) && (
                <div>
                  <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">Data Wali</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <DetailField label="Nama" value={(detailReg.guardianName as string) || '-'} />
                    <DetailField label="NIK" value={(detailReg.guardianNik as string) || '-'} />
                    <DetailField label="Tempat Lahir" value={(detailReg.guardianBirthPlace as string) || '-'} />
                    <DetailField label="Tanggal Lahir" value={detailReg.guardianBirthDate ? new Date(detailReg.guardianBirthDate as string).toLocaleDateString('id-ID') : '-'} />
                    <DetailField label="Pendidikan" value={(detailReg.guardianEducation as string) || '-'} />
                    <DetailField label="Pekerjaan" value={(detailReg.guardianJob as string) || '-'} />
                  </div>
                  {(detailReg.guardianAddress as string) && (
                    <DetailField label="Alamat" value={detailReg.guardianAddress as string} full />
                  )}
                </div>
              )}

              {/* E. Status Tempat Tinggal & Kontak — tampil bila ada isian */}
              {Boolean(detailReg.housingStatus || detailReg.livingWith || detailReg.contactPhone) && (
                <div>
                  <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">Tempat Tinggal &amp; Kontak</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <DetailField label="Status Rumah" value={ppdbEnum(detailReg.housingStatus, PPDB_HOUSING_LABEL)} />
                    <DetailField label="Tinggal Bersama" value={ppdbEnum(detailReg.livingWith, PPDB_LIVING_LABEL)} />
                    <DetailField
                      label="No. HP/WA"
                      value={(detailReg.contactPhone as string) || '-'}
                      link={detailReg.contactPhone ? `https://wa.me/62${String(detailReg.contactPhone).replace(/^0+/, '')}` : undefined}
                    />
                  </div>
                </div>
              )}

              {/* Berkas scan (PDF hasil formulir) */}
              {Boolean(detailReg.kkUrl || detailReg.aktaUrl || detailReg.fotoUrl) && (
                <div>
                  <p className="text-xs font-bold text-[#003527] bg-[#003527]/5 px-2 py-1 rounded mb-2">Berkas Scan</p>
                  <div className="flex flex-wrap gap-2">
                    {(detailReg.kkUrl as string) && (
                      <a href={detailReg.kkUrl as string} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#003527]/20 text-xs font-semibold text-[#003527] hover:bg-[#003527]/5">
                        Kartu Keluarga (PDF)
                      </a>
                    )}
                    {(detailReg.aktaUrl as string) && (
                      <a href={detailReg.aktaUrl as string} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#003527]/20 text-xs font-semibold text-[#003527] hover:bg-[#003527]/5">
                        Akta Kelahiran (PDF)
                      </a>
                    )}
                    {(detailReg.fotoUrl as string) && (
                      <a href={detailReg.fotoUrl as string} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#003527]/20 text-xs font-semibold text-[#003527] hover:bg-[#003527]/5">
                        Foto Santri
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div>
                <DetailField label="Tanggal Daftar" value={detailReg.createdAt ? new Date(detailReg.createdAt as string).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDetailReg(null)}>Tutup</Button>
            <Button
              className="bg-[#003527] hover:bg-[#064e3b] text-white"
              onClick={() => {
                if (detailReg) {
                  setSelectedReg(detailReg)
                  setNewStatus(detailReg.status as string)
                  setDetailReg(null)
                }
              }}
            >
              Ubah Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Helper component for detail fields
function DetailField({ label, value, full, link }: { label: string; value: string; full?: boolean; link?: string }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <span className="text-[#404944] text-xs">{label}:</span>{' '}
      {link ? (
        <a href={link} className="font-medium text-[#003527] hover:underline">{value}</a>
      ) : (
        <span className="font-medium">{value}</span>
      )}
    </div>
  )
}
