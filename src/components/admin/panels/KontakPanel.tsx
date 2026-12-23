'use client'

/**
 * KontakPanel — tab 'Pesan Kontak' dan 'Kritik & Saran'.
 * Kedua manager dipindahkan apa adanya dari AdminPanel.tsx
 * (mechanical extraction) — endpoint, dialog, dan toast tidak berubah.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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

export function ContactMessagesPanel() {
  const queryClient = useQueryClient()
  const [selectedMsg, setSelectedMsg] = useState<Record<string, unknown> | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'contact-messages'],
    queryFn: async () => {
      const res = await fetch('/api/admin/contact-messages')
      if (!res.ok) return []
      return res.json()
    },
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/contact-messages/${id}`, {
        method: 'PUT',
      })
      if (!res.ok) throw new Error('Gagal menandai pesan')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'contact-messages'] })
      toast.success('Pesan ditandai sebagai dibaca')
      setSelectedMsg(null)
    },
    onError: () => {
      toast.error('Gagal menandai pesan')
    },
  })

  const items: Record<string, unknown>[] = Array.isArray(data) ? data : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a]">Pesan Kontak</h2>
        <p className="text-sm text-[#404944]">Lihat pesan dari pengunjung website</p>
      </div>

      <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#f5f3ef]">
                <TableHead>#</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Subjek</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tanggal</TableHead>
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
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-[#404944]">
                    Belum ada pesan
                  </TableCell>
                </TableRow>
              ) : (
                items.map((msg, idx) => (
                  <TableRow key={msg.id as string} className={!msg.isRead ? 'bg-[#cca72f]/5/50' : ''}>
                    <TableCell className="text-[#404944]/80 text-xs">{idx + 1}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {!msg.isRead && <span className="w-2 h-2 rounded-full bg-[#cca72f]" />}
                        {msg.name as string}
                      </div>
                    </TableCell>
                    <TableCell>{(msg.email as string) || '-'}</TableCell>
                    <TableCell>{(msg.subject as string) || '-'}</TableCell>
                    <TableCell>
                      <Badge className={msg.isRead ? 'bg-[#efeeea] text-[#404944]' : 'bg-[#cca72f]/20 text-[#895033]'}>
                        {msg.isRead ? 'Dibaca' : 'Baru'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {msg.createdAt ? new Date(msg.createdAt as string).toLocaleDateString('id-ID') : '-'}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#003527] hover:text-[#003527]"
                          onClick={() => setSelectedMsg(msg)}
                          aria-label="Lihat detail pesan"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        {!msg.isRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#003527] hover:text-[#064e3b]"
                            onClick={() => markReadMutation.mutate(msg.id as string)}
                            aria-label="Tandai pesan sudah dibaca"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* View Message Dialog */}
      <Dialog open={!!selectedMsg} onOpenChange={(open) => { if (!open) setSelectedMsg(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Pesan</DialogTitle>
            <DialogDescription>
              Detail pesan dari pengunjung website
            </DialogDescription>
          </DialogHeader>
          {selectedMsg && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-[#404944]">Nama</Label>
                  <p className="text-sm font-medium">{selectedMsg.name as string}</p>
                </div>
                <div>
                  <Label className="text-xs text-[#404944]">Email</Label>
                  <p className="text-sm">{(selectedMsg.email as string) || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-[#404944]">Telepon</Label>
                  <p className="text-sm">{(selectedMsg.phone as string) || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-[#404944]">Tanggal</Label>
                  <p className="text-sm">
                    {selectedMsg.createdAt ? new Date(selectedMsg.createdAt as string).toLocaleDateString('id-ID', {
                      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    }) : '-'}
                  </p>
                </div>
              </div>
              {(selectedMsg.subject as string) && (
                <div>
                  <Label className="text-xs text-[#404944]">Subjek</Label>
                  <p className="text-sm font-medium">{selectedMsg.subject as string}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-[#404944]">Pesan</Label>
                <div className="bg-[#f5f3ef] rounded-lg p-3 mt-1">
                  <p className="text-sm whitespace-pre-wrap">{selectedMsg.message as string}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            {selectedMsg && !selectedMsg.isRead && (
              <Button
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => markReadMutation.mutate(selectedMsg.id as string)}
                disabled={markReadMutation.isPending}
              >
                Tandai Dibaca
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelectedMsg(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function SuggestionsPanel() {
  const queryClient = useQueryClient()
  const [selectedItem, setSelectedItem] = useState<Record<string, unknown> | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'suggestions'],
    queryFn: async () => {
      const res = await fetch('/api/admin/suggestions')
      if (!res.ok) return []
      return res.json()
    },
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/suggestions/${id}`, {
        method: 'PUT',
      })
      if (!res.ok) throw new Error('Gagal menandai')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'suggestions'] })
      toast.success('Saran ditandai sebagai dibaca')
      setSelectedItem(null)
    },
    onError: () => {
      toast.error('Gagal menandai saran')
    },
  })

  const items: Record<string, unknown>[] = Array.isArray(data) ? data : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a]">Kritik & Saran</h2>
        <p className="text-sm text-[#404944]">Lihat kritik dan saran dari pengunjung</p>
      </div>

      <div className="border rounded-lg bg-[#ffffff] overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#f5f3ef]">
                <TableHead>#</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Pesan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tanggal</TableHead>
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
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-[#404944]">
                    Belum ada saran
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item, idx) => (
                  <TableRow key={item.id as string} className={!item.isRead ? 'bg-[#cca72f]/5/50' : ''}>
                    <TableCell className="text-[#404944]/80 text-xs">{idx + 1}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {!item.isRead && <span className="w-2 h-2 rounded-full bg-[#cca72f]" />}
                        {item.name as string}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{(item.type as string) || 'saran'}</Badge>
                    </TableCell>
                    <TableCell className="max-w-48 truncate">{(item.message as string)?.slice(0, 60)}</TableCell>
                    <TableCell>
                      <Badge className={item.isRead ? 'bg-[#efeeea] text-[#404944]' : 'bg-[#cca72f]/20 text-[#895033]'}>
                        {item.isRead ? 'Dibaca' : 'Baru'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {item.createdAt ? new Date(item.createdAt as string).toLocaleDateString('id-ID') : '-'}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#003527]"
                          onClick={() => setSelectedItem(item)}
                          aria-label="Lihat detail saran"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        {!item.isRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#003527]"
                            onClick={() => markReadMutation.mutate(item.id as string)}
                            aria-label="Tandai saran sudah dibaca"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* View Suggestion Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => { if (!open) setSelectedItem(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Detail Saran</DialogTitle>
            <DialogDescription>
              Detail kritik dan saran dari pengunjung website
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-[#404944]">Nama</Label>
                  <p className="text-sm font-medium">{selectedItem.name as string}</p>
                </div>
                <div>
                  <Label className="text-xs text-[#404944]">Tipe</Label>
                  <Badge variant="outline" className="capitalize">{(selectedItem.type as string) || 'saran'}</Badge>
                </div>
              </div>
              <div>
                <Label className="text-xs text-[#404944]">Pesan</Label>
                <div className="bg-[#f5f3ef] rounded-lg p-3 mt-1">
                  <p className="text-sm whitespace-pre-wrap">{selectedItem.message as string}</p>
                </div>
              </div>
              <div>
                <Label className="text-xs text-[#404944]">Tanggal</Label>
                <p className="text-sm">
                  {selectedItem.createdAt ? new Date(selectedItem.createdAt as string).toLocaleDateString('id-ID', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  }) : '-'}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            {selectedItem && !selectedItem.isRead && (
              <Button
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => markReadMutation.mutate(selectedItem.id as string)}
                disabled={markReadMutation.isPending}
              >
                Tandai Dibaca
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelectedItem(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
