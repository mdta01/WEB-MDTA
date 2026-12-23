'use client'

/**
 * AuditPanel — tab 'Riwayat Audit' (baru).
 *
 * Menampilkan log aktivitas admin dari GET /api/admin/audit dengan:
 *  - filter aksi (Semua/create/update/delete/login_success/login_failed)
 *  - paginasi offset sederhana (Muat selanjutnya / Sebelumnya)
 *  - empty state ramah ketika tabel AuditLog belum di-push ke production
 *    (endpoint tetap HTTP 200 dengan logs kosong — degrade gracefully).
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { History, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const AUDIT_PAGE_SIZE = 50

interface AuditLogEntry {
  id: string
  action: string
  entity: string
  entityId: string | null
  adminName: string | null
  ip: string | null
  meta: string | null
  createdAt: string
}

interface AuditResponse {
  logs: AuditLogEntry[]
  total: number
  limit: number
  offset: number
}

const ACTION_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'Semua Aksi' },
  { value: 'create', label: 'create' },
  { value: 'update', label: 'update' },
  { value: 'delete', label: 'delete' },
  { value: 'login_success', label: 'login_success' },
  { value: 'login_failed', label: 'login_failed' },
]

// Pemetaan warna badge aksi: create=green, update=amber, delete=red,
// login_success=emerald, login_failed=red outline.
const ACTION_BADGE_CLASS: Record<string, string> = {
  create: 'bg-green-500/15 text-green-700 border border-green-500/30',
  update: 'bg-amber-500/15 text-amber-700 border border-amber-500/30',
  delete: 'bg-red-500/15 text-red-700 border border-red-500/30',
  login_success: 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30',
  login_failed: 'bg-transparent text-red-700 border border-red-500/50',
}
const ACTION_BADGE_DEFAULT_CLASS = 'bg-[#efeeea] text-[#404944]'

function formatWaktu(createdAt: string): string {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString('id-ID', {
    dateStyle: 'short',
    timeStyle: 'medium',
  })
}

function formatDetail(meta: string | null): string {
  if (!meta) return '-'
  let text = meta
  try {
    const parsed = JSON.parse(meta) as unknown
    if (parsed && typeof parsed === 'object') {
      text = JSON.stringify(parsed)
    } else if (typeof parsed === 'string') {
      text = parsed
    }
  } catch {
    // meta bukan JSON valid — tampilkan apa adanya
  }
  return text.length > 80 ? `${text.slice(0, 80)}...` : text
}

export default function AuditPanel() {
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [offset, setOffset] = useState(0)

  const { data, isLoading, isError, refetch, isFetching } = useQuery<AuditResponse>({
    queryKey: ['admin', 'audit', actionFilter, offset],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: String(AUDIT_PAGE_SIZE),
        offset: String(offset),
      })
      if (actionFilter !== 'all') params.set('action', actionFilter)
      const res = await fetch(`/api/admin/audit?${params.toString()}`)
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(err.error || 'Gagal memuat riwayat audit')
      }
      return res.json()
    },
  })

  const logs: AuditLogEntry[] = Array.isArray(data?.logs) ? data.logs : []
  const total = typeof data?.total === 'number' ? data.total : 0
  const limit = typeof data?.limit === 'number' ? data.limit : AUDIT_PAGE_SIZE
  const hasMore = offset + limit < total
  const shownFrom = total === 0 ? 0 : offset + 1
  const shownTo = Math.min(offset + logs.length, total)

  const handleFilterChange = (value: string) => {
    setActionFilter(value)
    setOffset(0)
  }

  const handleRefresh = () => {
    if (offset > 0 && total > 0 && offset >= total) {
      setOffset(0)
    }
    refetch()
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a] flex items-center gap-2">
          <History className="h-5 w-5 text-[#003527]" />
          Riwayat Audit
        </h2>
        <p className="text-sm text-[#404944]">
          Jejak aktivitas admin: perubahan data, login, dan aksi lainnya
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base">Log Aktivitas Admin</CardTitle>
              <p className="text-xs text-[#404944] mt-1">
                Menampilkan {shownFrom}-{shownTo} dari {total} aktivitas
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="space-y-1">
                <Label className="sr-only" htmlFor="audit-action-filter">
                  Filter Aksi
                </Label>
                <Select value={actionFilter} onValueChange={handleFilterChange}>
                  <SelectTrigger id="audit-action-filter" className="w-[180px] h-9">
                    <SelectValue placeholder="Filter aksi" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_FILTERS.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isFetching}
                className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de] h-9"
              >
                <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} />
                Muat ulang
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="border-t border-[#e4e2de]/60">
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f5f3ef]">
                    <TableHead className="whitespace-nowrap">Waktu</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Entitas</TableHead>
                    <TableHead>ID Objek</TableHead>
                    <TableHead>Aktor</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#003527]" />
                      </TableCell>
                    </TableRow>
                  ) : isError ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-[#ba1a1a]">
                        Gagal memuat riwayat audit. Coba klik &quot;Muat ulang&quot;.
                      </TableCell>
                    </TableRow>
                  ) : logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12">
                        <p className="text-[#404944]">Belum ada aktivitas tercatat.</p>
                        <p className="text-xs text-[#404944]/70 mt-1">
                          Pencatatan audit aktif mulai versi ini — aktivitas sebelumnya tidak terekam.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => {
                      const detail = formatDetail(log.meta)
                      return (
                        <TableRow key={log.id} className="hover:bg-[#f5f3ef]/50">
                          <TableCell className="text-xs whitespace-nowrap text-[#404944]">
                            {formatWaktu(log.createdAt)}
                          </TableCell>
                          <TableCell>
                            <Badge className={ACTION_BADGE_CLASS[log.action] || ACTION_BADGE_DEFAULT_CLASS}>
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-[#404944]">{log.entity}</TableCell>
                          <TableCell className="text-xs font-mono max-w-32 truncate" title={log.entityId || undefined}>
                            {log.entityId || '-'}
                          </TableCell>
                          <TableCell className="text-sm">{log.adminName || '-'}</TableCell>
                          <TableCell className="text-xs font-mono text-[#404944]">{log.ip || '-'}</TableCell>
                          <TableCell
                            className="text-xs text-[#404944] max-w-64 truncate font-mono"
                            title={log.meta || undefined}
                          >
                            {detail}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Paginasi offset sederhana */}
          {(offset > 0 || hasMore) && !isLoading && !isError && logs.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[#e4e2de]/60">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0 || isFetching}
                onClick={() => setOffset(Math.max(0, offset - AUDIT_PAGE_SIZE))}
                className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de]"
              >
                Sebelumnya
              </Button>
              <span className="text-xs text-[#404944]">
                Menampilkan {shownFrom}-{shownTo} dari {total}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasMore || isFetching}
                onClick={() => setOffset(offset + AUDIT_PAGE_SIZE)}
                className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de]"
              >
                Muat selanjutnya
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
