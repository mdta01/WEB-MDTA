// Kategori Pengumuman Wali Santri (revisi #7).
// Shared by: AdminPanel (WaliSantriManager form), notification-broadcast
// (push body prefix), and WaliSantriSection (public category badge).
export const WS_CATEGORIES = [
  { value: 'pertemuan', label: 'Pertemuan Wali Santri' },
  { value: 'keuangan', label: 'Keuangan / Syahriyah' },
  { value: 'akademik', label: 'Informasi Akademik' },
  { value: 'umum', label: 'Pengumuman Umum' },
] as const
export type WsCategory = (typeof WS_CATEGORIES)[number]['value']
export function wsCategoryLabel(v?: string | null): string {
  return WS_CATEGORIES.find((c) => c.value === v)?.label || 'Pengumuman Umum'
}
