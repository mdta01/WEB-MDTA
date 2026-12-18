'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Newspaper, Megaphone, Users, GraduationCap,
  BookOpen, Trophy, ImageIcon, Calendar, MessageSquare, FileText,
  Download, Mail, MailOpen, Lightbulb, Settings, LogOut, Menu, X, Bell,
  ChevronRight, Shield, Loader2, Save, DollarSign, Clock, Star,
  UserCheck, UserX, UserPlus, Eye, Filter, ClipboardList, Phone, MapPin,
  Plus, Pencil, Trash2, Database, Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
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
import CRUDManager, { type FormFieldConfig, type ColumnConfig } from './CRUDManager'
import NewsletterManager from './NewsletterManager'
import { ImageUpload } from './ImageUpload'
import { FileUpload } from './FileUpload'
import { RichTextEditor } from './RichTextEditor'
import AdminDashboard from './AdminDashboard'
import PushNotifManager from './PushNotifManager'
import { WS_CATEGORIES, wsCategoryLabel } from '@/lib/wali-santri-categories'

// --- Types ---

type AdminSection =
  | 'dashboard'
  | 'news'
  | 'announcements'
  | 'teachers'
  | 'students'
  | 'programs'
  | 'achievements'
  | 'gallery'
  | 'events'
  | 'testimonials'
  | 'faqs'
  | 'downloads'
  | 'dakwah'
  | 'alumni'
  | 'schedules'
  | 'payments'
  | 'ppdb'
  | 'wali-santri'
  | 'contact-messages'
  | 'suggestions'
  | 'newsletter'
  | 'push-notif'
  | 'settings'

interface NavItem {
  id: AdminSection
  label: string
  icon: React.ReactNode
  group?: string
}

// --- Navigation Config ---

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'news', label: 'Kelola Berita', icon: <Newspaper className="h-4 w-4" />, group: 'Konten' },
  { id: 'announcements', label: 'Kelola Pengumuman', icon: <Megaphone className="h-4 w-4" />, group: 'Konten' },
  { id: 'dakwah', label: 'Kelola Dakwah', icon: <BookOpen className="h-4 w-4" />, group: 'Konten' },
  { id: 'events', label: 'Kelola Agenda/Kegiatan', icon: <Calendar className="h-4 w-4" />, group: 'Konten' },
  { id: 'gallery', label: 'Kelola Galeri', icon: <ImageIcon className="h-4 w-4" />, group: 'Konten' },
  { id: 'downloads', label: 'Kelola Download', icon: <Download className="h-4 w-4" />, group: 'Konten' },
  { id: 'faqs', label: 'Kelola FAQ', icon: <FileText className="h-4 w-4" />, group: 'Konten' },
  { id: 'teachers', label: 'Kelola Guru', icon: <Users className="h-4 w-4" />, group: 'Akademik' },
  { id: 'students', label: 'Kelola Santri', icon: <GraduationCap className="h-4 w-4" />, group: 'Akademik' },
  { id: 'programs', label: 'Kelola Program', icon: <BookOpen className="h-4 w-4" />, group: 'Akademik' },
  { id: 'schedules', label: 'Kelola Jadwal', icon: <Clock className="h-4 w-4" />, group: 'Akademik' },
  { id: 'achievements', label: 'Kelola Prestasi', icon: <Trophy className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'testimonials', label: 'Kelola Testimoni', icon: <Star className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'alumni', label: 'Kelola Alumni', icon: <GraduationCap className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'payments', label: 'Kelola Pembayaran', icon: <DollarSign className="h-4 w-4" />, group: 'Lainnya' },
  { id: 'ppdb', label: 'Pendaftaran', icon: <ClipboardList className="h-4 w-4" />, group: 'Pendaftaran' },
  { id: 'wali-santri', label: 'Wali Santri', icon: <Users className="h-4 w-4" />, group: 'Pendaftaran' },
  { id: 'contact-messages', label: 'Pesan Kontak', icon: <Mail className="h-4 w-4" />, group: 'Pesan' },
  { id: 'suggestions', label: 'Kritik & Saran', icon: <Lightbulb className="h-4 w-4" />, group: 'Pesan' },
  { id: 'newsletter', label: 'Newsletter', icon: <MailOpen className="h-4 w-4" />, group: 'Pesan' },
  { id: 'push-notif', label: 'Push Notifikasi', icon: <Bell className="h-4 w-4" />, group: 'Sistem' },
  { id: 'settings', label: 'Pengaturan Website', icon: <Settings className="h-4 w-4" />, group: 'Sistem' },
]

// --- Entity Configurations ---

interface EntityConfig {
  title: string
  apiPath: string
  itemName: string
  columns: ColumnConfig[]
  formFields: FormFieldConfig[]
  canCreate?: boolean
  canDelete?: boolean
  canEdit?: boolean
}

const entityConfigs: Record<string, EntityConfig> = {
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

// --- Special Components ---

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

function PPDBManager() {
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
          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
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
          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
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
          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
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
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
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
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditSchedule(s)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteSchedule(s)}>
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
                {selectedReg.address && <p><span className="text-[#404944]">Alamat:</span> {selectedReg.address as string}</p>}
                {selectedReg.previousSchool && <p><span className="text-[#404944]">Sekolah Asal:</span> {selectedReg.previousSchool as string}</p>}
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

function WaliSantriManager() {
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
          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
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
          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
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
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditMeeting(m)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteMeeting(m)}>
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
                            <Button variant="ghost" size="sm" className="text-[#003527] hover:bg-[#f5f3ef] h-8" onClick={() => openEditAnnouncement(a)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-[#ba1a1a] hover:bg-[#ba1a1a]/8 h-8" onClick={() => setDeleteAnnouncement(a)}>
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

function ContactMessagesManager() {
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
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        {!msg.isRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#003527] hover:text-[#064e3b]"
                            onClick={() => markReadMutation.mutate(msg.id as string)}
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

function SuggestionsManager() {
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
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        {!item.isRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#003527]"
                            onClick={() => markReadMutation.mutate(item.id as string)}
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

function SettingsManager() {
  const queryClient = useQueryClient()

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const res = await fetch('/api/admin/settings')
      if (!res.ok) return []
      return res.json()
    },
  })

  const { data: statisticsData, isLoading: statsLoading } = useQuery({
    queryKey: ['admin', 'statistics'],
    queryFn: async () => {
      const res = await fetch('/api/admin/statistics')
      if (!res.ok) return []
      return res.json()
    },
  })

  const { data: institutionData, isLoading: institutionLoading } = useQuery({
    queryKey: ['admin', 'institution'],
    queryFn: async () => {
      const res = await fetch('/api/admin/institution')
      if (!res.ok) return []
      return res.json()
    },
  })

  // Track local edits separate from API data
  const [settingsEdits, setSettingsEdits] = useState<Record<string, string>>({})
  const [statsEdits, setStatsEdits] = useState<Record<string, string>>({})
  const [institutionEdits, setInstitutionEdits] = useState<Record<string, { value: string; label: string }>>({})

  // Derive current values from API data + local edits
  const settingsValues = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(settingsData)) {
      settingsData.forEach((s: { key: string; value: string }) => { map[s.key] = s.value })
    }
    return { ...map, ...settingsEdits }
  }, [settingsData, settingsEdits])

  // Map of setting key -> label from API
  const settingsLabels = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(settingsData)) {
      settingsData.forEach((s: { key: string; value: string; label?: string }) => { map[s.key] = s.label || '' })
    }
    return map
  }, [settingsData])

  const statsValues = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(statisticsData)) {
      statisticsData.forEach((s: { key: string; value: string }) => { map[s.key] = s.value })
    }
    return { ...map, ...statsEdits }
  }, [statisticsData, statsEdits])

  const institutionValues = useMemo(() => {
    const map: Record<string, { value: string; label: string }> = {}
    if (Array.isArray(institutionData)) {
      institutionData.forEach((s: { key: string; value: string; label: string }) => {
        map[s.key] = { value: s.value, label: s.label }
      })
    }
    // Merge edits
    const merged = { ...map }
    Object.entries(institutionEdits).forEach(([key, val]) => {
      merged[key] = { ...merged[key], ...val }
    })
    return merged
  }, [institutionData, institutionEdits])

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const settings = Object.entries(settingsValues).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan pengaturan')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
      toast.success('Pengaturan berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan pengaturan')
    },
  })

  const saveStatsMutation = useMutation({
    mutationFn: async () => {
      const statistics = Object.entries(statsValues).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/admin/statistics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statistics }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan statistik')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'statistics'] })
      toast.success('Statistik berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan statistik')
    },
  })

  const saveInstitutionMutation = useMutation({
    mutationFn: async () => {
      const data = Object.entries(institutionValues).map(([key, { value, label }]) => ({ key, value, label }))
      const res = await fetch('/api/admin/institution', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan data lembaga')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'institution'] })
      toast.success('Data lembaga berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan data lembaga')
    },
  })

  const [activeTab, setActiveTab] = useState<'settings' | 'statistics' | 'institution'>('settings')

  // Ping-sitemap-to-Bing action state (SEO & Webmaster group).
  // 'idle' | 'loading' | 'success' | 'error'
  const [pingState, setPingState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [pingMessage, setPingMessage] = useState<string>('')

  const handlePingSitemap = async () => {
    setPingState('loading')
    setPingMessage('Mem-ping sitemap ke Bing...')
    try {
      const res = await fetch('/api/admin/ping-sitemap', { method: 'POST' })
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (!res.ok || !data.ok) {
        const errMsg = (typeof data.error === 'string' && data.error) || `HTTP ${res.status}`
        throw new Error(errMsg)
      }
      const bingStatus = typeof data.bingStatus === 'number' ? data.bingStatus : 0
      const bingResponse = typeof data.bingResponse === 'string' ? data.bingResponse : ''
      const bingOk = bingStatus >= 200 && bingStatus < 300
      // Bing's /ping endpoint was deprecated in 2023 and now returns 410 Gone.
      // We still surface the actual response so the admin knows Bing's status.
      // The route itself succeeded (we reached Bing and got a response), so we
      // keep pingState='success' and let the message + toast convey nuance.
      setPingState('success')
      const sitemapUrl = typeof data.sitemapUrl === 'string' ? data.sitemapUrl : ''
      setPingMessage(
        (bingOk
          ? `Sitemap berhasil di-ping ke Bing (HTTP ${bingStatus}). ${bingResponse}`.trim()
          : `Ping terkirim ke Bing, tapi Bing merespons HTTP ${bingStatus} (kemungkinan endpoint deprecated — sitemap tetap terdeteksi via robots.txt). ${bingResponse}`.trim()
        ) + (sitemapUrl ? ` — ${sitemapUrl}` : '')
      )
      if (bingOk) {
        toast.success('Sitemap berhasil di-ping ke Bing')
      } else {
        toast.warning(`Ping terkirim, tapi Bing merespons HTTP ${bingStatus}`)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mem-ping sitemap'
      setPingState('error')
      setPingMessage(msg)
      toast.error(msg)
    }
  }

  if (settingsLoading || statsLoading || institutionLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-[#003527]" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a]">Pengaturan Website</h2>
        <p className="text-sm text-[#404944]">Kelola pengaturan dan data website</p>
      </div>

      {/* Tab selector */}
      <div className="flex gap-2 border-b pb-2">
        {[
          { id: 'settings' as const, label: 'Pengaturan' },
          { id: 'statistics' as const, label: 'Statistik' },
          { id: 'institution' as const, label: 'Data Lembaga' },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'default' : 'ghost'}
            size="sm"
            className={activeTab === tab.id ? 'bg-[#003527] hover:bg-[#064e3b]' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Pengaturan Website</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveSettingsMutation.mutate()}
                disabled={saveSettingsMutation.isPending}
              >
                {saveSettingsMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Image Settings - Cloudinary Upload */}
            {(['madrasah_principal_photo', 'madrasah_hero_image', 'madrasah_logo'] as const).map((imgKey) =>
              settingsValues[imgKey] !== undefined && (
                <div key={imgKey} className="mb-4 p-4 border border-[#cca72f]/30 bg-[#cca72f]/5 rounded-lg flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="shrink-0">
                    <ImageUpload
                      value={settingsValues[imgKey] || ''}
                      onChange={(url) => setSettingsEdits((prev) => ({ ...prev, [imgKey]: url }))}
                      folder={`mdta/settings/${imgKey.replace('madrasah_', '').replace('_photo', '').replace('_image', '')}`}
                      label={imgKey === 'madrasah_principal_photo' ? 'Foto Kepala' :
                             imgKey === 'madrasah_hero_image' ? 'Hero' : 'Logo'}
                      placeholder="/images/... atau upload baru"
                      aspectRatio={imgKey === 'madrasah_logo' ? 'square' : imgKey === 'madrasah_hero_image' ? 'wide' : 'portrait'}
                      hint="Upload atau klik 'Mode URL'"
                      maxWidth={
                        imgKey === 'madrasah_principal_photo' ? 'w-32 sm:w-36' :
                        imgKey === 'madrasah_logo' ? 'w-24 sm:w-28' :
                        'w-full sm:w-64'
                      }
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#895033]">
                      {imgKey === 'madrasah_principal_photo' ? 'Foto Kepala Madrasah' :
                       imgKey === 'madrasah_hero_image' ? 'Gambar Hero Beranda' : 'Logo Madrasah'}
                    </p>
                    <p className="text-xs text-[#895033]/80">
                      {imgKey === 'madrasah_principal_photo'
                        ? 'Foto profil kepala madrasah. Rasio 3:4 (portrait) disarankan.'
                        : imgKey === 'madrasah_hero_image'
                        ? 'Gambar latar belakang section hero di halaman beranda. Rasio 16:9 (wide) disarankan.'
                        : 'Logo madrasah. Format persegi (1:1) dengan latar transparan (PNG/SVG) disarankan.'}
                    </p>
                    <p className="text-[11px] text-[#895033]/70 mt-2">
                      Format: JPEG, PNG, WebP, GIF, SVG. Maksimal 10 MB.
                    </p>
                  </div>
                </div>
              )
            )}

            {/* Grouped Settings */}
            {(() => {
              const imageKeys = ['madrasah_principal_photo', 'madrasah_hero_image', 'madrasah_logo']
              const longTextKeys = ['madrasah_history', 'madrasah_welcome', 'madrasah_mission', 'madrasah_goals', 'madrasah_struktur_organisasi', 'ppdb_requirements', 'wali_santri_meeting_schedule']
              const richtextKeys = ['madrasah_welcome', 'madrasah_history', 'madrasah_vision', 'madrasah_mission', 'madrasah_goals']
              const filteredEntries = Object.entries(settingsValues).filter(([key]) => !imageKeys.includes(key))
              
              const groups: Record<string, string[]> = {
                'Identitas Madrasah': ['madrasah_name', 'madrasah_subtitle', 'madrasah_description', 'madrasah_history_year', 'madrasah_footer_description', 'madrasah_copyright'],
                'Kontak & Sosial Media': ['madrasah_address', 'madrasah_phone', 'madrasah_email', 'madrasah_service_hours', 'madrasah_facebook', 'madrasah_instagram', 'madrasah_youtube', 'madrasah_tiktok', 'madrasah_whatsapp_number', 'madrasah_whatsapp_message'],
                'Profil Madrasah': ['madrasah_welcome', 'madrasah_vision', 'madrasah_mission', 'madrasah_goals', 'madrasah_history', 'madrasah_struktur_organisasi', 'madrasah_principals_name'],
                'Kelembagaan': ['madrasah_yayasan', 'madrasah_nsdt', 'madrasah_sk', 'madrasah_izin', 'madrasah_akreditasi', 'madrasah_maps', 'madrasah_maps_embed_url', 'madrasah_gps_lat', 'madrasah_gps_lng'],
                // PPDB settings dikelola di tab 'Pengaturan PPDB' pada menu Pendaftaran (tidak duplikat di sini)
                'Wali Santri': ['wali_santri_meeting_schedule'],
              }

              const groupedKeys = new Set(Object.values(groups).flat())
              const otherEntries = filteredEntries.filter(([key]) => !groupedKeys.has(key))

              return (
                <div className="space-y-6">
                  {Object.entries(groups).map(([groupName, keys]) => {
                    const groupEntries = keys.filter(k => settingsValues[k] !== undefined).map(k => [k, settingsValues[k]] as [string, string])
                    if (groupEntries.length === 0) return null
                    return (
                      <div key={groupName}>
                        <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                          <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                          {groupName}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {groupEntries.map(([key, value]) => (
                            <div key={key} className={longTextKeys.includes(key) ? 'md:col-span-2' : ''}>
                              <Label className="text-xs text-[#404944]">
                                {settingsLabels[key] || key.replace(/_/g, ' ').replace(/madrasah/g, '').trim() || key}
                              </Label>
                              {richtextKeys.includes(key) ? (
                                <div className="mt-1">
                                  <RichTextEditor
                                    value={value}
                                    onChange={(val) => setSettingsEdits((prev) => ({ ...prev, [key]: val }))}
                                    label=""
                                  />
                                </div>
                              ) : longTextKeys.includes(key) ? (
                                <Textarea
                                  value={value}
                                  onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                                  rows={4}
                                  className="mt-1"
                                />
                              ) : (
                                <Input
                                  value={value}
                                  onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                                  className="mt-1"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                  {otherEntries.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                        <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                        Lainnya
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {otherEntries.map(([key, value]) => (
                          <div key={key}>
                            <Label className="text-xs text-[#404944]">
                              {settingsLabels[key] || key.replace(/_/g, ' ').replace(/madrasah/g, '').trim() || key}
                            </Label>
                            <Input
                              value={value}
                              onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                              className="mt-1"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {Object.keys(settingsValues).length === 0 && (
                    <p className="text-sm text-[#404944] text-center py-4">
                      Belum ada pengaturan. Data akan muncul setelah pertama kali disimpan.
                    </p>
                  )}
                </div>
              )
            })()}

            {/* ============ SEO & Webmaster ============
                Always-visible custom group (not driven by the dynamic
                groups map above) so the fields render even before the
                admin first saves a value. The two verification fields
                are stored as SiteSetting rows:
                  google_site_verification  → content attr of
                                              <meta name="google-site-verification">
                  bing_site_verification    → content attr of
                                              <meta name="msvalidate.01">
                They're rendered as <meta> tags by layout.tsx generateMetadata()
                only when non-empty. The "Ping Sitemap ke Bing" button hits
                POST /api/admin/ping-sitemap (note: Bing deprecated the /ping
                endpoint in 2023 — the route still calls it and surfaces the
                actual HTTP status for diagnostics; sitemap is auto-discovered
                via the robots.txt `Sitemap:` directive regardless). */}
            <div className="mt-6 pt-6 border-t border-[#003527]/10">
              <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                SEO &amp; Webmaster
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Google Search Console verification */}
                <div className="space-y-1">
                  <Label className="text-xs text-[#404944]" htmlFor="google_site_verification">
                    Google Search Console (kode verifikasi)
                  </Label>
                  <Input
                    id="google_site_verification"
                    value={settingsValues['google_site_verification'] || ''}
                    onChange={(e) => setSettingsEdits((prev) => ({ ...prev, google_site_verification: e.target.value }))}
                    placeholder="Contoh: google-site-verification=ABC123…  → tempel 'ABC123…'"
                    className="mt-1 font-mono text-xs"
                  />
                  <p className="text-[11px] text-[#895033]/80 mt-1 leading-snug">
                    Tempel kode verifikasi dari Google Search Console — yaitu
                    nilai atribut <code className="bg-[#cca72f]/10 px-1 rounded">content</code> pada
                    meta tag <code className="bg-[#cca72f]/10 px-1 rounded">&lt;meta name=&quot;google-site-verification&quot; content=&quot;…&quot;&gt;</code>.
                    Contoh: jika Google memberi
                    <code className="bg-[#cca72f]/10 px-1 rounded"> google-site-verification=ABC123xyz</code>,
                    tempel hanya <code className="bg-[#cca72f]/10 px-1 rounded">ABC123xyz</code>.
                  </p>
                </div>

                {/* Bing Webmaster Tools verification */}
                <div className="space-y-1">
                  <Label className="text-xs text-[#404944]" htmlFor="bing_site_verification">
                    Bing Webmaster Tools (kode verifikasi)
                  </Label>
                  <Input
                    id="bing_site_verification"
                    value={settingsValues['bing_site_verification'] || ''}
                    onChange={(e) => setSettingsEdits((prev) => ({ ...prev, bing_site_verification: e.target.value }))}
                    placeholder="Contoh: msvalidate.01=DEF456…  → tempel 'DEF456…'"
                    className="mt-1 font-mono text-xs"
                  />
                  <p className="text-[11px] text-[#895033]/80 mt-1 leading-snug">
                    Tempel kode verifikasi dari Bing Webmaster Tools — yaitu
                    nilai atribut <code className="bg-[#cca72f]/10 px-1 rounded">content</code> pada
                    meta tag <code className="bg-[#cca72f]/10 px-1 rounded">&lt;meta name=&quot;msvalidate.01&quot; content=&quot;…&quot;&gt;</code>.
                    Hanya tempel nilai content-nya saja.
                  </p>
                </div>
              </div>

              {/* Ping Sitemap ke Bing — one-click action */}
              <div className="mt-4 p-3 border border-[#003527]/15 bg-[#003527]/5 rounded-lg flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#003527]">Ping Sitemap ke Bing</p>
                  <p className="text-[11px] text-[#404944] mt-0.5 leading-snug">
                    Mengirim notifikasi ke Bing agar segera meng-crawl
                    <code className="bg-[#003527]/10 px-1 rounded mx-0.5">/sitemap.xml</code>.
                    Google tidak mendukung ping — sitemap Google otomatis terdeteksi
                    lewat <code className="bg-[#003527]/10 px-1 rounded mx-0.5">robots.txt</code>.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-[#003527]/30 text-[#003527] hover:bg-[#003527]/10 shrink-0"
                  onClick={handlePingSitemap}
                  disabled={pingState === 'loading'}
                >
                  {pingState === 'loading' ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {pingState === 'loading' ? 'Mem-ping...' : 'Ping ke Bing'}
                </Button>
              </div>
              {pingMessage && (
                <p
                  className={`text-xs mt-2 px-3 py-2 rounded-lg border ${
                    pingState === 'success'
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : pingState === 'error'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-[#003527]/5 border-[#003527]/15 text-[#003527]'
                  }`}
                >
                  {pingMessage}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics Tab */}
      {activeTab === 'statistics' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Statistik Website</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveStatsMutation.mutate()}
                disabled={saveStatsMutation.isPending}
              >
                {saveStatsMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(statsValues).map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-[#404944] capitalize">
                    {key.replace(/_/g, ' ')}
                  </Label>
                  <Input
                    value={value}
                    onChange={(e) => setStatsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                  />
                </div>
              ))}
              {Object.keys(statsValues).length === 0 && (
                <p className="text-sm text-[#404944] col-span-2 text-center py-4">
                  Belum ada statistik. Data akan muncul setelah pertama kali disimpan.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Institution Tab */}
      {activeTab === 'institution' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Data Kelembagaan</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveInstitutionMutation.mutate()}
                disabled={saveInstitutionMutation.isPending}
              >
                {saveInstitutionMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(institutionValues).map(([key, { value, label }]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-[#404944]">{label || key.replace(/_/g, ' ')}</Label>
                  <Input
                    value={value}
                    onChange={(e) => setInstitutionEdits((prev) => ({
                      ...prev,
                      [key]: { ...prev[key], value: e.target.value },
                    }))}
                  />
                </div>
              ))}
              {Object.keys(institutionValues).length === 0 && (
                <p className="text-sm text-[#404944] col-span-2 text-center py-4">
                  Belum ada data lembaga. Data akan muncul setelah pertama kali disimpan.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// --- Main AdminPanel Component ---

interface AdminPanelProps {
  adminName?: string
  onLogout?: () => void
}

export default function AdminPanel({ adminName: adminNameProp, onLogout }: AdminPanelProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const adminName = adminNameProp || 'Admin'

  // Use refs to track current state inside popstate handler (avoids re-running effect)
  const activeSectionRef = useRef<AdminSection>('dashboard')
  const sidebarOpenRef = useRef(false)

  // Keep refs in sync with state
  useEffect(() => {
    activeSectionRef.current = activeSection
  }, [activeSection])
  useEffect(() => {
    sidebarOpenRef.current = sidebarOpen
  }, [sidebarOpen])

  // Manage sidebar transform via direct DOM manipulation (not Tailwind utilities).
  // Tailwind v4 uses CSS `translate` property which has inconsistent behavior in
  // TWA WebView. Using `transform: translateX()` via inline style is more reliable.
  useEffect(() => {
    const sidebar = document.getElementById('admin-sidebar')
    if (!sidebar) return

    const updateTransform = () => {
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches
      if (isDesktop) {
        // Desktop: sidebar is static, no transform needed
        sidebar.style.transform = 'none'
      } else {
        // Mobile: slide in/out based on sidebarOpen
        sidebar.style.transform = sidebarOpen ? 'translateX(0)' : 'translateX(-100%)'
      }
    }

    updateTransform()
    window.addEventListener('resize', updateTransform)
    return () => window.removeEventListener('resize', updateTransform)
  }, [sidebarOpen])

  // Handle Android back button (TWA DelegationService forwards back press to web)
  // This effect runs ONCE on mount (empty deps) to set up the popstate listener.
  // It uses refs to read current state, so it doesn't re-run on every state change.
  useEffect(() => {
    // Push initial state so back button doesn't exit app immediately
    window.history.pushState({ adminInit: true }, '')

    const handlePopState = () => {
      // Read current state from refs (not from closure)
      if (sidebarOpenRef.current) {
        // Sidebar is open → close it (stay in app)
        setSidebarOpen(false)
        window.history.pushState({ adminInit: true }, '')
      } else if (activeSectionRef.current !== 'dashboard') {
        // Not on dashboard → go back to dashboard (stay in app)
        setActiveSection('dashboard')
        window.history.pushState({ adminInit: true }, '')
      }
      // If on dashboard with sidebar closed → don't re-push, let app exit
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, []) // EMPTY deps — run once only

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    if (onLogout) {
      onLogout()
    } else {
      window.location.href = '/admin'
    }
  }

  const handleNavigate = (section: string) => {
    setActiveSection(section as AdminSection)
    setSidebarOpen(false)
  }

  // Get breadcrumb
  const getBreadcrumb = () => {
    const item = navItems.find((n) => n.id === activeSection)
    return item?.label || 'Dashboard'
  }

  // Render content
  const renderContent = () => {
    if (activeSection === 'dashboard') {
      return <AdminDashboard onNavigate={handleNavigate} />
    }
    if (activeSection === 'ppdb') {
      return <PPDBManager />
    }
    if (activeSection === 'wali-santri') {
      return <WaliSantriManager />
    }
    if (activeSection === 'contact-messages') {
      return <ContactMessagesManager />
    }
    if (activeSection === 'suggestions') {
      return <SuggestionsManager />
    }
    if (activeSection === 'newsletter') {
      return <NewsletterManager />
    }
    if (activeSection === 'push-notif') {
      return <PushNotifManager />
    }
    if (activeSection === 'settings') {
      return <SettingsManager />
    }
    const config = entityConfigs[activeSection]
    if (config) {
      return (
        <CRUDManager
          title={config.title}
          apiPath={config.apiPath}
          columns={config.columns}
          formFields={config.formFields}
          itemName={config.itemName}
          canCreate={config.canCreate}
          canDelete={config.canDelete}
          canEdit={config.canEdit}
        />
      )
    }
    return <AdminDashboard onNavigate={handleNavigate} />
  }

  // Group nav items
  const groupedNav: { group: string; items: NavItem[] }[] = []
  let currentGroup = '__none__'
  navItems.forEach((item) => {
    const group = item.group || ''
    if (group !== currentGroup) {
      groupedNav.push({ group, items: [item] })
      currentGroup = group
    } else {
      groupedNav[groupedNav.length - 1].items.push(item)
    }
  })

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-[#fbf9f5]">
      {/* Sidebar Overlay (mobile) */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar — fixed full-height on desktop, slide-in drawer on mobile.
          Uses inline style for transform (not Tailwind translate utilities)
          because Tailwind v4's translate uses CSS `translate` property
          which has inconsistent behavior in TWA WebView.
          On desktop (lg+), sidebar is always visible (static, no transform). */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-[80vw] max-w-[280px] bg-[#003527] text-white transition-all duration-300 ease-out lg:static lg:h-screen lg:z-auto lg:w-64 shrink-0 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto'
        }`}
      >
        {/* Kraton pattern overlay */}
        <div className="absolute inset-0 kraton-pattern opacity-[0.07] pointer-events-none" aria-hidden />
        <div className="relative flex flex-col h-full">
          {/* Logo — fixed at top, tidak scroll */}
          <div className="p-3 lg:p-4 border-b border-[#064e3b] shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 lg:gap-3 min-w-0">
                <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-lg overflow-hidden shadow shrink-0">
                  <img src="/images/logo-madin-warna.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-xs lg:text-sm leading-tight truncate">MDTA Miftahul Ulum</p>
                  <p className="text-[#ffe088] text-[10px] lg:text-xs">Admin Panel</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-[#b0f0d6] hover:text-white hover:bg-[#064e3b] h-8 w-8 shrink-0"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Navigation — scroll sendiri, tidak ikut halaman */}
          <div className="flex-1 overflow-y-auto py-2 min-h-0 overscroll-contain">
            <div className="px-2 lg:px-3">
              {groupedNav.map((group) => (
                <div key={group.group || 'main'} className="mb-1">
                  {group.group && (
                    <p className="text-[#ffe088]/70 text-[10px] font-semibold uppercase tracking-wider px-3 py-2 mt-1 hidden sm:block">
                      {group.group}
                    </p>
                  )}
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors relative ${
                        activeSection === item.id
                          ? 'active-nav-pill bg-[#064e3b] text-[#ffe088] font-medium'
                          : 'text-[#b0f0d6] hover:bg-[#064e3b]/30 hover:text-white active:bg-[#064e3b]/50'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* User & Logout — fixed at bottom, tidak scroll */}
          <div className="p-3 lg:p-4 border-t border-[#064e3b] shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0">
                  <img src="/images/logo-madin-warna.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs lg:text-sm font-medium truncate">{adminName || 'Admin'}</p>
                  <p className="text-[10px] lg:text-xs text-[#ffe088]/70">Administrator</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-[#ffe088] hover:text-white hover:bg-[#064e3b] h-8 w-8 shrink-0"
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
            <a
              href="/"
              className="flex items-center gap-2 text-xs text-[#b0f0d6] hover:text-[#ffe088] transition-colors"
            >
              ← Kembali ke Website
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content — full height, internal scroll (sidebar stays fixed) */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        {/* Top Bar — fixed at top of main content (not window) */}
        <header className="shrink-0 z-30 bg-[#fbf9f5]/95 backdrop-blur-md border-b border-[#e4e2de]/30 shadow-sm">
          <div className="flex items-center justify-between h-12 lg:h-14 px-2 sm:px-4 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-9 w-9 shrink-0"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-1.5 text-xs lg:text-sm text-[#404944] min-w-0">
                <LayoutDashboard className="h-4 w-4 shrink-0 hidden sm:block" />
                <span className="hidden sm:inline">Admin</span>
                <ChevronRight className="h-3 w-3 shrink-0 hidden sm:block" />
                <span className="text-[#1b1c1a] font-medium truncate">{getBreadcrumb()}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <a href="/" target="_blank" rel="noopener noreferrer">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#003527] hover:text-[#064e3b] hover:bg-[#f5f3ef] border-[#e4e2de] h-8 px-2 sm:px-3"
                >
                  <span className="hidden sm:inline">Lihat Website</span>
                  <span className="sm:hidden text-xs">Web</span>
                </Button>
              </a>
              <div className="hidden md:flex items-center gap-2 text-sm text-[#404944]">
                <div className="w-7 h-7 rounded-full bg-[#003527]/15 flex items-center justify-center text-[#003527] font-bold text-xs">
                  {(adminName || 'A').charAt(0).toUpperCase()}
                </div>
                <span className="truncate max-w-[100px]">{adminName || 'Admin'}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="text-[#ba1a1a] hover:text-[#ba1a1a] hover:bg-[#ba1a1a]/10 border-[#ba1a1a]/30 h-8 px-2 sm:px-3"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">Keluar</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Page Content — scrolls independently, sidebar + topbar stay fixed */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-y-auto overflow-x-hidden overscroll-contain">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
