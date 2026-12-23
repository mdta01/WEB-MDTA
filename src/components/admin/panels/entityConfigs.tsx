/**
 * Konfigurasi entity untuk tab admin berbasis CRUDManager.
 * Dipindahkan apa adanya (mechanical extraction) dari AdminPanel.tsx.
 */
import { FileText } from 'lucide-react'
import type { EntityConfig } from './types'

export const entityConfigs: Record<string, EntityConfig> = {
  news: {
    title: 'Kelola Berita',
    apiPath: 'news',
    itemName: 'Berita',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'category', label: 'Kategori' },
      { key: 'isPublished', label: 'Status' },
      { key: 'createdAt', label: 'Tanggal' },
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'Judul berita', colSpan: 2 },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Kegiatan', value: 'kegiatan' },
        { label: 'PHBI', value: 'phbi' },
        { label: 'Keagamaan', value: 'keagamaan' },
        { label: 'Lomba', value: 'lomba' },
        { label: 'Prestasi', value: 'prestasi' },
      ]},
      { name: 'isPublished', label: 'Dipublikasi', type: 'switch' },
      { name: 'excerpt', label: 'Ringkasan', type: 'textarea', placeholder: 'Ringkasan singkat berita', colSpan: 2 },
      { name: 'image', label: 'Gambar Berita', type: 'image', uploadFolder: 'mdta/news', aspectRatio: 'video', placeholder: 'https://...', colSpan: 2, hint: 'Upload gambar berita (rasio 16:9 disarankan)' },
      { name: 'content', label: 'Konten', type: 'richtext', required: true, placeholder: 'Tulis berita lengkap dengan format...', colSpan: 2 },
    ],
  },
  announcements: {
    title: 'Kelola Pengumuman',
    apiPath: 'announcements',
    itemName: 'Pengumuman',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'type', label: 'Tipe' },
      { key: 'priority', label: 'Prioritas' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'Judul pengumuman', colSpan: 2 },
      { name: 'type', label: 'Tipe', type: 'select', options: [
        { label: 'Umum', value: 'general' },
        { label: 'Ujian', value: 'exam' },
        { label: 'Libur', value: 'holiday' },
        { label: 'Acara', value: 'event' },
        { label: 'PPDB', value: 'ppdb' },
        { label: 'Wali Santri', value: 'wali_santri' },
      ]},
      { name: 'priority', label: 'Prioritas', type: 'number', placeholder: '0' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
      { name: 'content', label: 'Konten', type: 'richtext', required: true, placeholder: 'Tulis pengumuman dengan format...', colSpan: 2 },
      { name: 'attachmentUrl', label: 'Lampiran (Surat/Gambar Pengumuman)', type: 'image', uploadFolder: 'mdta/announcements', aspectRatio: 'portrait', colSpan: 2, hint: 'Upload gambar surat pengumuman, atau klik "Mode URL" untuk paste URL PDF dari Cloudinary' },
    ],
  },
  teachers: {
    title: 'Kelola Guru',
    apiPath: 'teachers',
    itemName: 'Guru',
    columns: [
      { key: 'name', label: 'Nama' },
      { key: 'position', label: 'Jabatan' },
      { key: 'subject', label: 'Mata Pelajaran' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'name', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap guru' },
      { name: 'position', label: 'Jabatan', type: 'text', required: true, placeholder: 'Jabatan/posisi' },
      { name: 'subject', label: 'Mata Pelajaran', type: 'text', placeholder: 'Mata pelajaran yang diampu' },
      { name: 'phone', label: 'No. Telepon', type: 'text', placeholder: '08xxx' },
      { name: 'order', label: 'Urutan', type: 'number', placeholder: '0' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
      { name: 'image', label: 'Foto Guru', type: 'image', uploadFolder: 'mdta/teachers', aspectRatio: 'portrait', placeholder: 'https://...', colSpan: 2, hint: 'Upload foto guru (rasio 3:4 disarankan)' },
    ],
  },
  students: {
    title: 'Kelola Santri',
    apiPath: 'students',
    itemName: 'Santri',
    columns: [
      { key: 'name', label: 'Nama' },
      { key: 'class', label: 'Kelas' },
      { key: 'nis', label: 'NIS' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'name', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap santri' },
      { name: 'class', label: 'Kelas', type: 'text', required: true, placeholder: 'Kelas' },
      { name: 'nis', label: 'NIS', type: 'text', placeholder: 'Nomor Induk Santri' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
    ],
  },
  programs: {
    title: 'Kelola Program',
    apiPath: 'programs',
    itemName: 'Program',
    columns: [
      { key: 'title', label: 'Nama Program' },
      { key: 'category', label: 'Kategori' },
      { key: 'order', label: 'Urutan' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'title', label: 'Nama Program', type: 'text', required: true, placeholder: 'Nama program', colSpan: 2 },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Kelas', value: 'kelas' },
        { label: 'Kurikulum', value: 'kurikulum' },
        { label: 'Unggulan', value: 'unggulan' },
        { label: 'Ekstrakurikuler', value: 'ekstrakurikuler' },
      ]},
      { name: 'order', label: 'Urutan', type: 'number', placeholder: '0' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
      { name: 'icon', label: 'Ikon', type: 'text', placeholder: 'Nama ikon Lucide', colSpan: 2 },
      { name: 'description', label: 'Deskripsi', type: 'textarea', required: true, placeholder: 'Deskripsi program', colSpan: 2 },
    ],
  },
  achievements: {
    title: 'Kelola Prestasi',
    apiPath: 'achievements',
    itemName: 'Prestasi',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'achiever', label: 'Pencapaian Oleh' },
      { key: 'category', label: 'Kategori' },
      { key: 'level', label: 'Tingkat' },
      { key: 'year', label: 'Tahun' },
    ],
    formFields: [
      { name: 'title', label: 'Judul Prestasi', type: 'text', required: true, placeholder: 'Judul prestasi', colSpan: 2 },
      { name: 'achiever', label: 'Pencapaian Oleh', type: 'text', required: true, placeholder: 'Nama orang/kelompok' },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Santri', value: 'santri' },
        { label: 'Guru', value: 'guru' },
      ]},
      { name: 'level', label: 'Tingkat', type: 'select', options: [
        { label: 'Kecamatan', value: 'kecamatan' },
        { label: 'Kabupaten', value: 'kabupaten' },
        { label: 'Provinsi', value: 'provinsi' },
        { label: 'Nasional', value: 'nasional' },
      ]},
      { name: 'year', label: 'Tahun', type: 'text', required: true, placeholder: '2024' },
      { name: 'image', label: 'Foto Prestasi', type: 'image', uploadFolder: 'mdta/achievements', aspectRatio: 'video', placeholder: 'https://...', colSpan: 2, hint: 'Upload foto prestasi/sertifikat' },
      { name: 'description', label: 'Deskripsi', type: 'textarea', placeholder: 'Deskripsi prestasi', colSpan: 2 },
    ],
  },
  gallery: {
    title: 'Kelola Galeri',
    apiPath: 'gallery',
    itemName: 'Galeri',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'category', label: 'Kategori' },
      { key: 'type', label: 'Tipe' },
      { key: 'year', label: 'Tahun' },
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'Judul galeri' },
      { name: 'image', label: 'Gambar Galeri', type: 'image', required: true, uploadFolder: 'mdta/gallery', aspectRatio: 'square', placeholder: 'https://...', hint: 'Upload foto galeri (wajib)' },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Kegiatan', value: 'kegiatan' },
        { label: 'Acara', value: 'acara' },
        { label: 'Tahunan', value: 'tahunan' },
      ]},
      { name: 'type', label: 'Tipe', type: 'select', options: [
        { label: 'Foto', value: 'foto' },
        { label: 'Video', value: 'video' },
      ]},
      { name: 'year', label: 'Tahun', type: 'text', placeholder: '2024', defaultValue: new Date().getFullYear().toString() },
    ],
  },
  events: {
    title: 'Kelola Agenda/Kegiatan',
    apiPath: 'events',
    itemName: 'Agenda',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'date', label: 'Tanggal Masehi' },
      { key: 'location', label: 'Lokasi' },
      { key: 'category', label: 'Kategori' },
    ],
    formFields: [
      { name: 'title', label: 'Judul Agenda/Kegiatan', type: 'text', required: true, placeholder: 'Judul agenda atau kegiatan', colSpan: 2 },
      { name: 'date', label: 'Tanggal (Masehi)', type: 'date', required: true, hint: 'Input tanggal Masehi. Tanggal Hijriah otomatis dihitung sistem.' },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Kegiatan', value: 'kegiatan' },
        { label: 'PHBI', value: 'phbi' },
        { label: 'Keagamaan', value: 'keagamaan' },
        { label: 'Lomba', value: 'lomba' },
      ]},
      { name: 'location', label: 'Lokasi', type: 'text', placeholder: 'Lokasi acara', colSpan: 2 },
      { name: 'image', label: 'Gambar Event', type: 'image', uploadFolder: 'mdta/events', aspectRatio: 'video', placeholder: 'https://...', colSpan: 2, hint: 'Upload gambar event/kegiatan' },
      { name: 'description', label: 'Deskripsi', type: 'textarea', placeholder: 'Deskripsi event', colSpan: 2 },
    ],
  },
  testimonials: {
    title: 'Kelola Testimoni',
    apiPath: 'testimonials',
    itemName: 'Testimoni',
    columns: [
      { key: 'name', label: 'Nama' },
      { key: 'role', label: 'Peran' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'name', label: 'Nama', type: 'text', required: true, placeholder: 'Nama pemberi testimoni' },
      { name: 'role', label: 'Peran', type: 'select', required: true, options: [
        { label: 'Wali Santri', value: 'wali_santri' },
        { label: 'Alumni', value: 'alumni' },
      ]},
      { name: 'isActive', label: 'Aktif', type: 'switch' },
      { name: 'image', label: 'Foto Testimoni', type: 'image', uploadFolder: 'mdta/testimonials', aspectRatio: 'square', placeholder: 'https://...', hint: 'Upload foto penulis testimoni' },
      { name: 'content', label: 'Testimoni', type: 'textarea', required: true, placeholder: 'Isi testimoni', colSpan: 2 },
    ],
  },
  faqs: {
    title: 'Kelola FAQ',
    apiPath: 'faqs',
    itemName: 'FAQ',
    columns: [
      { key: 'question', label: 'Pertanyaan' },
      { key: 'order', label: 'Urutan' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'question', label: 'Pertanyaan', type: 'text', required: true, placeholder: 'Pertanyaan yang sering diajukan', colSpan: 2 },
      { name: 'answer', label: 'Jawaban', type: 'textarea', required: true, placeholder: 'Jawaban pertanyaan', colSpan: 2 },
      { name: 'order', label: 'Urutan', type: 'number', placeholder: '0' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
    ],
  },
  downloads: {
    title: 'Kelola Download',
    apiPath: 'downloads',
    itemName: 'Download',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'category', label: 'Kategori' },
      { key: 'fileUrl', label: 'File', render: (value: unknown) => {
        const url = String(value || '')
        if (!url) return <span className="text-[#404944]/80">-</span>
        const fileName = url.split('/').pop()?.split('?')[0] || 'file.pdf'
        return (
          <a href={url} target="_blank" rel="noopener noreferrer" download
            className="inline-flex items-center gap-1 text-xs text-[#003527] hover:text-[#064e3b] hover:underline max-w-[180px] truncate">
            <FileText className="h-3 w-3 shrink-0 text-[#ba1a1a]" />
            <span className="truncate">{fileName}</span>
          </a>
        )
      }},
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'Judul file download' },
      { name: 'category', label: 'Kategori', type: 'select', required: true, options: [
        { label: 'Formulir', value: 'formulir' },
        { label: 'Kalender', value: 'kalender' },
        { label: 'Tata Tertib', value: 'tata_tertib' },
        { label: 'Jadwal', value: 'jadwal' },
        { label: 'Surat Edaran', value: 'surat_edaran' },
        { label: 'Lainnya', value: 'lainnya' },
      ]},
      { name: 'fileUrl', label: 'File PDF', type: 'pdf', required: true, uploadFolder: 'mdta/downloads', placeholder: 'https://res.cloudinary.com/...', colSpan: 2, hint: 'Upload file PDF (maks 25 MB) — atau klik "Mode URL" untuk input manual' },
    ],
  },
  dakwah: {
    title: 'Kelola Dakwah',
    apiPath: 'dakwah',
    itemName: 'Dakwah',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'category', label: 'Kategori' },
      { key: 'author', label: 'Penulis' },
      { key: 'isPublished', label: 'Status' },
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'Judul dakwah', colSpan: 2 },
      { name: 'category', label: 'Kategori', type: 'select', options: [
        { label: 'Kajian', value: 'kajian' },
        { label: 'Artikel', value: 'artikel' },
        { label: 'Kultum', value: 'kultum' },
        { label: 'Video', value: 'video' },
        { label: 'Materi', value: 'materi' },
      ]},
      { name: 'isPublished', label: 'Dipublikasi', type: 'switch' },
      { name: 'author', label: 'Penulis', type: 'text', placeholder: 'Nama penulis/ustadz' },
      { name: 'videoUrl', label: 'URL Video', type: 'text', placeholder: 'https://youtube.com/...', colSpan: 2 },
      { name: 'image', label: 'Gambar Dakwah', type: 'image', uploadFolder: 'mdta/dakwah', aspectRatio: 'video', placeholder: 'https://...', colSpan: 2, hint: 'Upload gambar artikel/video dakwah' },
      { name: 'content', label: 'Konten', type: 'richtext', required: true, placeholder: 'Tulis dakwah dengan format...', colSpan: 2 },
    ],
  },
  alumni: {
    title: 'Kelola Alumni',
    apiPath: 'alumni',
    itemName: 'Alumni',
    columns: [
      { key: 'name', label: 'Nama' },
      { key: 'year', label: 'Tahun Lulus' },
      { key: 'currentActivity', label: 'Aktivitas Saat Ini' },
    ],
    formFields: [
      { name: 'name', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap alumni' },
      { name: 'year', label: 'Tahun Lulus', type: 'text', required: true, placeholder: '2024' },
      { name: 'currentActivity', label: 'Aktivitas Saat Ini', type: 'text', placeholder: 'Kuliah/Bekerja/dll' },
      { name: 'image', label: 'Foto Alumni', type: 'image', uploadFolder: 'mdta/alumni', aspectRatio: 'square', placeholder: 'https://...', hint: 'Upload foto alumni' },
      { name: 'testimony', label: 'Testimoni', type: 'textarea', placeholder: 'Testimoni alumni', colSpan: 2 },
    ],
  },
  schedules: {
    title: 'Kelola Jadwal',
    apiPath: 'schedules',
    itemName: 'Jadwal',
    columns: [
      { key: 'title', label: 'Mata Pelajaran' },
      { key: 'day', label: 'Hari' },
      { key: 'timeStart', label: 'Mulai' },
      { key: 'timeEnd', label: 'Selesai' },
      { key: 'class', label: 'Kelas' },
    ],
    formFields: [
      { name: 'title', label: 'Mata Pelajaran', type: 'text', required: true, placeholder: 'Nama mata pelajaran' },
      { name: 'day', label: 'Hari', type: 'select', required: true, options: [
        { label: 'Sabtu', value: 'Sabtu' },
        { label: 'Ahad/Minggu', value: 'Ahad' },
        { label: 'Senin', value: 'Senin' },
        { label: 'Selasa', value: 'Selasa' },
        { label: 'Rabu', value: 'Rabu' },
        { label: 'Kamis', value: 'Kamis' },
        { label: 'Jumat (Libur)', value: 'Jumat' },
      ]},
      { name: 'timeStart', label: 'Jam Mulai', type: 'text', required: true, placeholder: '07:00' },
      { name: 'timeEnd', label: 'Jam Selesai', type: 'text', required: true, placeholder: '08:30' },
      { name: 'subject', label: 'Pelajaran', type: 'text', placeholder: 'Nama pelajaran' },
      { name: 'teacher', label: 'Guru', type: 'text', placeholder: 'Nama guru pengajar' },
      { name: 'class', label: 'Kelas', type: 'text', placeholder: 'Kelas' },
    ],
  },
  payments: {
    title: 'Kelola Pembayaran',
    apiPath: 'payments',
    itemName: 'Pembayaran',
    columns: [
      { key: 'title', label: 'Judul' },
      { key: 'amount', label: 'Jumlah' },
      { key: 'dueDate', label: 'Jatuh Tempo' },
      { key: 'isActive', label: 'Status' },
    ],
    formFields: [
      { name: 'title', label: 'Judul', type: 'text', required: true, placeholder: 'SPP Bulan ...', colSpan: 2 },
      { name: 'amount', label: 'Jumlah', type: 'text', required: true, placeholder: 'Rp 150.000' },
      { name: 'dueDate', label: 'Jatuh Tempo', type: 'date' },
      { name: 'isActive', label: 'Aktif', type: 'switch' },
      { name: 'description', label: 'Deskripsi', type: 'textarea', placeholder: 'Keterangan pembayaran', colSpan: 2 },
    ],
  },
}
