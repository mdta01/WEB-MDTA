'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, Users, CheckCircle2, ChevronRight, ChevronLeft,
  Send, Loader2, UserCheck,
  Home, Phone, School, MapPin, Calendar, ScanText,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { RippleButton } from '@/components/ui/ripple-button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  STEPS, ProgressIndicator, StepHeader, Field, SubHeading,
  PreviewSection, PreviewRow,
  formatDate, formatGender, formatStatus,
} from './PPDBFormParts'
import { PPDBScanUpload, ScanSummaryChip, type PPDBScanImage } from './PPDBScanUpload'
import { normalizeScanImage, readDocumentOnDevice, disposeOcrWorker } from '@/lib/ocr-client'

/**
 * PPDBRegistrationForm — Multi-step registration form (5 langkah).
 *
 * Langkah (mengikuti borang resmi panitia):
 *  1. Data Calon Santri — identitas (nama, NIK, NISN, nomor KK, tempat/
 *     tanggal lahir, jenis kelamin, alamat, jumlah saudara, anak ke-) +
 *     asal sekolah (nama, kelas, alamat).
 *  2. Data Orang Tua — Data Ayah & Data Ibu (nama, status hidup/meninggal,
 *     NIK, tempat/tanggal lahir, pendidikan, pekerjaan, alamat, no. HP).
 *  3. Wali & Domisili — data wali (opsional) + status tempat tinggal
 *     (status rumah, tinggal bersama, nomor HP/WA).
 *  4. Scan Berkas — foto KK & akta lewat kamera, dibaca otomatis (OCR)
 *     untuk mengisi kolom, digabung jadi PDF saat dikirim.
 *  5. Konfirmasi & Kirim — pratinjau semua data + pernyataan kebenaran.
 *
 * Satu pintu PPDB: bila NEXT_PUBLIC_PPDB_API_URL di-set, seluruh data +
 * berkas (multipart) dikirim langsung ke server SIMADIN (D1 + R2, dikelola
 * panel admin SIMADIN). Kosong = perilaku lama (API madinmu + Cloudinary).
 */

// ============ Types ============

interface PPDBFormData {
  // A. Data Calon Santri
  name: string
  nik: string
  nisn: string
  nokk: string
  gender: string
  birthPlace: string
  birthDate: string
  address: string
  siblingsCount: string
  childOrder: string
  // B. Asal Sekolah
  previousSchool: string
  schoolClass: string
  schoolAddress: string
  // C. Data Ayah
  fatherName: string
  fatherStatus: string
  fatherNik: string
  fatherBirthPlace: string
  fatherBirthDate: string
  fatherEducation: string
  fatherJob: string
  fatherAddress: string
  fatherPhone: string
  // C. Data Ibu
  motherName: string
  motherStatus: string
  motherNik: string
  motherBirthPlace: string
  motherBirthDate: string
  motherEducation: string
  motherJob: string
  motherAddress: string
  motherPhone: string
  // D. Data Wali
  guardianName: string
  guardianNik: string
  guardianBirthPlace: string
  guardianBirthDate: string
  guardianEducation: string
  guardianJob: string
  guardianAddress: string
  // E. Status Tempat Tinggal & Kontak
  housingStatus: string
  livingWith: string
  contactPhone: string
}

const EMPTY_FORM: PPDBFormData = {
  name: '', nik: '', nisn: '', nokk: '', gender: '', birthPlace: '', birthDate: '',
  address: '', siblingsCount: '', childOrder: '',
  previousSchool: '', schoolClass: '', schoolAddress: '',
  fatherName: '', fatherStatus: 'hidup', fatherNik: '', fatherBirthPlace: '',
  fatherBirthDate: '', fatherEducation: '', fatherJob: '', fatherAddress: '', fatherPhone: '',
  motherName: '', motherStatus: 'hidup', motherNik: '', motherBirthPlace: '',
  motherBirthDate: '', motherEducation: '', motherJob: '', motherAddress: '', motherPhone: '',
  guardianName: '', guardianNik: '', guardianBirthPlace: '', guardianBirthDate: '',
  guardianEducation: '', guardianJob: '', guardianAddress: '',
  housingStatus: '', livingWith: '', contactPhone: '',
}

/** Error map — per-field errors plus a synthetic key for the cross-field phone rule. */
type PPDBFormErrors = Partial<Record<keyof PPDBFormData, string>> & { phoneGroup?: string }

// ============ Shared constants & helpers ============

/** Pendidikan options (same list for ayah, ibu, wali). */
const EDUCATION_OPTIONS = [
  'Tidak Sekolah', 'SD/MI', 'SMP/MTs', 'SMA/MA/SMK', 'Diploma', 'S1', 'S2', 'S3',
] as const

/** Status rumah — borang bagian 7 (nilai dikirim apa adanya ke server). */
const HOUSING_OPTIONS = [
  { value: 'nenek', label: 'Rumah Nenek' },
  { value: 'orang_tua', label: 'Rumah Orang Tua' },
  { value: 'saudara', label: 'Rumah Saudara' },
  { value: 'dinas', label: 'Rumah Dinas' },
  { value: 'sewa', label: 'Sewa/Kontrak' },
] as const

/** Tinggal bersama — borang bagian 7. */
const LIVING_WITH_OPTIONS = [
  { value: 'orang_tua', label: 'Orang Tua' },
  { value: 'wali', label: 'Wali' },
  { value: 'saudara', label: 'Saudara' },
  { value: 'panti', label: 'Panti' },
  { value: 'pesantren', label: 'Pesantren' },
] as const

const NIK_RE = /^\d{16}$/
const NISN_RE = /^\d{10}$/
const PHONE_RE = /^\d{8,15}$/

/** Strip common phone formatting chars so "+62 812-..." still validates. */
const cleanPhone = (v: string) => v.replace(/[\s\-+()]/g, '').trim()

/** Digits-only filter for NIK / Nomor KK / NISN inputs (inputMode numeric). */
const digitsOnly = (v: string, max = 16) => v.replace(/\D/g, '').slice(0, max)

type ParentPrefix = 'father' | 'mother'
type ParentSuffix =
  | 'Name' | 'Status' | 'Nik' | 'BirthPlace' | 'BirthDate'
  | 'Education' | 'Job' | 'Address' | 'Phone'

/** Maps ('father', 'Nik') → 'fatherNik' form key. */
function parentKey(prefix: ParentPrefix, suffix: ParentSuffix): keyof PPDBFormData {
  return `${prefix}${suffix}` as keyof PPDBFormData
}

/** dataURL untuk pratinjau foto scan. */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('gagal membaca file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Gabungkan foto-foto scan menjadi SATU berkas PDF (A4, satu halaman per
 * foto, foto pas-pas halaman). Dipanggil saat formulir dikirim sehingga
 * server SIMADIN/R2 menerima PDF rapi — bukan tumpukan JPG.
 *
 * jsPDF dimuat dinamis (hanya saat benar-benar dikirim) agar tidak membebani
 * bundle awal halaman PPDB.
 */
async function scansToPdfFile(images: PPDBScanImage[], fileName: string): Promise<File> {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const margin = 24
  const pageW = pdf.internal.pageSize.getWidth() - margin * 2
  const pageH = pdf.internal.pageSize.getHeight() - margin * 2

  for (let i = 0; i < images.length; i++) {
    // Normalisasi ke JPEG via canvas: downscale foto besar, lepas EXIF,
    // konversi WebP/HEIC-ish → JPEG yang pasti dikenal jsPDF.
    const jpegDataUrl = await new Promise<string>((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const maxDim = 2000
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
        const w = Math.max(1, Math.round(img.naturalWidth * scale))
        const h = Math.max(1, Math.round(img.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('canvas tidak tersedia'))
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
        URL.revokeObjectURL(img.src)
      }
      img.onerror = () => reject(new Error('foto tidak dapat dibaca'))
      img.src = URL.createObjectURL(images[i].file)
    })

    if (i > 0) pdf.addPage('a4', 'portrait')
    // Ukuran asli gambar (dari dataURL) untuk fit contain.
    const size = await new Promise<{ w: number; h: number }>((resolve) => {
      const probe = new Image()
      probe.onload = () => resolve({ w: probe.naturalWidth || 1, h: probe.naturalHeight || 1 })
      probe.src = jpegDataUrl
    })
    const fitScale = Math.min(pageW / size.w, pageH / size.h)
    const drawW = size.w * fitScale
    const drawH = size.h * fitScale
    const x = margin + (pageW - drawW) / 2
    const y = margin + (pageH - drawH) / 2
    pdf.addImage(jpegDataUrl, 'JPEG', x, y, drawW, drawH)
  }

  const blob = pdf.output('blob')
  return new File([blob], fileName, { type: 'application/pdf' })
}

/** Unggah berkas (PDF hasil scan) langsung ke Cloudinary via tanda tangan. */
async function uploadScanToCloudinary(file: File, resourceType: 'image' | 'raw'): Promise<string> {
  const sigRes = await fetch('/api/ppdb/upload-signature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resourceType }),
  })
  if (!sigRes.ok) throw new Error('signature')
  const sig = await sigRes.json()

  const form = new FormData()
  form.append('file', file)
  form.append('api_key', String(sig.api_key))
  form.append('timestamp', String(sig.timestamp))
  form.append('signature', String(sig.signature))
  form.append('folder', String(sig.folder))
  const res = await fetch(String(sig.upload_url), { method: 'POST', body: form })
  if (!res.ok) throw new Error('upload')
  const data = await res.json()
  return String(data.secure_url)
}

// ============ Main Component ============

export function PPDBRegistrationForm() {
  const [step, setStep] = useState(0)
  const [formData, setFormData] = useState<PPDBFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<PPDBFormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  /** Nomor pendaftaran dari SIMADIN (ditampilkan di layar sukses bila ada). */
  const [submittedRegistrationNumber, setSubmittedRegistrationNumber] = useState<string | null>(null)
  const [confirmChecked, setConfirmChecked] = useState(false)

  /** Foto scan per dokumen — digabung menjadi PDF saat dikirim. */
  const [kkScans, setKkScans] = useState<PPDBScanImage[]>([])
  const [aktaScans, setAktaScans] = useState<PPDBScanImage[]>([])
  const [ocrLoading, setOcrLoading] = useState<{ kk: boolean; akta: boolean }>({ kk: false, akta: false })
  const [ocrDone, setOcrDone] = useState<{ kk: boolean; akta: boolean }>({ kk: false, akta: false })

  // Single-source-of-truth field updater
  const updateField = useCallback(
    <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => {
      setFormData((prev) => ({ ...prev, [key]: val }))
      // Clear field-specific error on edit; also clear the cross-field
      // "at least one phone" error when any contact field is edited.
      setErrors((prev) => {
        const isPhoneKey = key === 'fatherPhone' || key === 'motherPhone' || key === 'contactPhone'
        if (!prev[key] && !(isPhoneKey && prev.phoneGroup)) return prev
        const next: PPDBFormErrors = { ...prev }
        next[key] = ''
        if (isPhoneKey) next.phoneGroup = ''
        return next
      })
    },
    []
  )

  // ============ Scan handlers ============

  const addScans = useCallback(async (kind: 'kk' | 'akta', files: File[]) => {
    const mapped: PPDBScanImage[] = []
    for (const file of files) {
      try {
        // Normalkan dulu: JPEG sisi maks 1600px — HEIC dari iPhone, foto
        // jumbo, dan tipe kosong dari kamera HP menjadi satu bentuk yang
        // dikenal semua jalur (OCR server, OCR peramban, PDF, unggahan).
        const normalized = await normalizeScanImage(file)
        mapped.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, file: normalized, dataUrl: await fileToDataUrl(normalized) })
      } catch {
        toast.error('Ada foto yang gagal dibaca. Coba ambil ulang.')
      }
    }
    if (mapped.length === 0) return
    if (kind === 'kk') setKkScans((prev) => [...prev, ...mapped])
    else setAktaScans((prev) => [...prev, ...mapped])
    if (kind === 'kk') setOcrDone((prev) => ({ ...prev, kk: false }))
    else setOcrDone((prev) => ({ ...prev, akta: false }))
    toast.success(`${files.length} foto ${kind === 'kk' ? 'KK' : 'akta'} ditambahkan`, {
      description: 'Jadi satu PDF saat pendaftaran dikirim.',
    })
  }, [])

  const removeScan = useCallback((kind: 'kk' | 'akta', id: string) => {
    if (kind === 'kk') setKkScans((prev) => prev.filter((img) => img.id !== id))
    else setAktaScans((prev) => prev.filter((img) => img.id !== id))
  }, [])

  /** Isi hanya kolom yang masih kosong — jangan menimpa isian manual. */
  const fillFromOcr = useCallback(
    (fields: Record<string, string | null>): number => {
      let filled = 0
      for (const [key, value] of Object.entries(fields)) {
        if (!value) continue
        const formKey = key as keyof PPDBFormData
        if (key === 'gender' && !formData.gender) {
          updateField('gender', value)
          filled += 1
          continue
        }
        if (typeof formData[formKey] === 'string' && !(formData[formKey] as string).trim()) {
          updateField(formKey, value as never)
          filled += 1
        }
      }
      return filled
    },
    [formData, updateField]
  )

  /**
   * Baca otomatis (OCR) — dua jalur berurutan:
   *   1. server (model vision) — paling teliti bila tersedia;
   *   2. peramban (Tesseract di perangkat pendaftar) — jalur utama di hosting
   *      publik; foto tidak pernah meninggalkan ponsel.
   * Keduanya gagal → pesan yang menenangkan, formulir tetap bisa manual.
   */
  const runOcr = useCallback(
    async (kind: 'kk' | 'akta') => {
      const scans = kind === 'kk' ? kkScans : aktaScans
      if (scans.length === 0) return
      setOcrLoading((prev) => ({ ...prev, [kind]: true }))
      try {
        // --- Jalur 1: server vision ---
        const fd = new FormData()
        fd.append('kind', kind)
        fd.append('file', scans[0].file)
        const res = await fetch('/api/ppdb/ocr', { method: 'POST', body: fd })
        const body = await res.json().catch(() => ({}))
        if (res.ok && body?.data?.fields) {
          const filled = fillFromOcr(body.data.fields as Record<string, string | null>)
          setOcrDone((prev) => ({ ...prev, [kind]: true }))
          if (filled > 0) {
            toast.success(`${filled} kolom terisi otomatis dari ${kind === 'kk' ? 'KK' : 'akta'}`, {
              description: 'Periksa kembali hasil bacaan sebelum mengirim.',
            })
          } else {
            toast.info('Tidak ada kolom baru yang terisi', {
              description: 'Semua kolom hasil bacaan sudah terisi manual.',
            })
          }
          return
        }

        // Berkas salah (bukan foto) — tidak ada gunanya mencoba di perangkat.
        if (!res.ok && res.status === 422) {
          toast.error('Pembacaan otomatis gagal', {
            description: body?.error ?? 'Silakan isi kolom secara manual.',
          })
          return
        }

        // --- Jalur 2: peramban (Tesseract) — server tidak tersedia/gagal ---
        toast.info('Membaca dokumen di perangkat Anda…', {
          description: 'Ini butuh beberapa detik pertama kali (memuat pembaca teks).',
        })
        const { fields } = await readDocumentOnDevice(
          kind,
          scans.slice(0, 2).map((img) => img.file),
        )
        const filled = fillFromOcr(fields)
        if (filled > 0) {
          setOcrDone((prev) => ({ ...prev, [kind]: true }))
          toast.success(`${filled} kolom terisi otomatis dari ${kind === 'kk' ? 'KK' : 'akta'}`, {
            description: 'Dibaca di perangkat — periksa dan koreksi sebelum mengirim.',
          })
        } else {
          toast.info('Dokumen tidak dapat dibaca otomatis', {
            description: 'Foto kurang jelas. Coba ambil ulang (lebih terang & tegak lurus) atau isi manual.',
          })
        }
      } catch {
        toast.error('Pembacaan otomatis gagal', {
          description: 'Periksa koneksi internet dan coba lagi, atau isi manual.',
        })
      } finally {
        setOcrLoading((prev) => ({ ...prev, [kind]: false }))
      }
    },
    [kkScans, aktaScans, fillFromOcr]
  )

  // ============ Per-step validation ============
  const validateStep = useCallback(
    (currentStep: number): boolean => {
      const newErrors: PPDBFormErrors = {}

      if (currentStep === 0) {
        if (!formData.name.trim()) newErrors.name = 'Nama lengkap wajib diisi'
        if (!formData.gender) newErrors.gender = 'Pilih jenis kelamin'
        if (!formData.birthPlace.trim()) newErrors.birthPlace = 'Tempat lahir wajib diisi'
        if (!formData.birthDate) newErrors.birthDate = 'Tanggal lahir wajib diisi'
        else {
          const d = new Date(formData.birthDate)
          if (isNaN(d.getTime()) || d > new Date()) {
            newErrors.birthDate = 'Tanggal lahir tidak valid'
          }
        }
        // NIK, Nomor KK — optional, exactly 16 digits when filled
        const nik = formData.nik.trim()
        if (nik && !NIK_RE.test(nik)) newErrors.nik = 'NIK harus tepat 16 digit angka'
        const nokk = formData.nokk.trim()
        if (nokk && !NIK_RE.test(nokk)) newErrors.nokk = 'Nomor KK harus tepat 16 digit angka'
        // NISN — optional, exactly 10 digits when filled
        const nisn = formData.nisn.trim()
        if (nisn && !NISN_RE.test(nisn)) newErrors.nisn = 'NISN harus tepat 10 digit angka'
        // Jumlah saudara / anak ke- — optional, angka wajar
        const siblings = formData.siblingsCount.trim()
        if (siblings && (!/^\d+$/.test(siblings) || Number(siblings) > 30)) {
          newErrors.siblingsCount = 'Jumlah saudara harus angka 0-30'
        }
        const childOrder = formData.childOrder.trim()
        if (childOrder && (!/^\d+$/.test(childOrder) || Number(childOrder) < 1 || Number(childOrder) > 30)) {
          newErrors.childOrder = '"Anak ke-" harus angka 1-30'
        }
      }

      if (currentStep === 1) {
        // NIK ayah/ibu — optional, exactly 16 digits when filled
        const fatherNik = formData.fatherNik.trim()
        if (fatherNik && !NIK_RE.test(fatherNik)) {
          newErrors.fatherNik = 'NIK ayah harus tepat 16 digit angka'
        }
        const motherNik = formData.motherNik.trim()
        if (motherNik && !NIK_RE.test(motherNik)) {
          newErrors.motherNik = 'NIK ibu harus tepat 16 digit angka'
        }
        // Kontak: No. HP ayah/ibu opsional per field, tetapi minimal SATU
        // nomor harus ada — bisa juga No. HP/WA di langkah Wali & Domisili.
        const fatherPhoneClean = cleanPhone(formData.fatherPhone)
        if (fatherPhoneClean && !PHONE_RE.test(fatherPhoneClean)) {
          newErrors.fatherPhone = 'Format nomor HP ayah tidak valid'
        }
        const motherPhoneClean = cleanPhone(formData.motherPhone)
        if (motherPhoneClean && !PHONE_RE.test(motherPhoneClean)) {
          newErrors.motherPhone = 'Format nomor HP ibu tidak valid'
        }
        const contactClean = cleanPhone(formData.contactPhone)
        if (!fatherPhoneClean && !motherPhoneClean && !contactClean) {
          newErrors.phoneGroup = 'Minimal satu nomor kontak (HP ayah/ibu atau HP/WA di langkah berikutnya)'
        }
      }

      if (currentStep === 2) {
        // NIK wali — optional, 16 digit bila diisi
        const guardianNik = formData.guardianNik.trim()
        if (guardianNik && !NIK_RE.test(guardianNik)) {
          newErrors.guardianNik = 'NIK wali harus tepat 16 digit angka'
        }
        // Nomor HP/WA utama — wajib (kontak panitia menghubungi via WA)
        const contactClean = cleanPhone(formData.contactPhone)
        if (!contactClean) {
          newErrors.contactPhone = 'Nomor HP/WA wajib diisi (panitia menghubungi via WhatsApp)'
        } else if (!PHONE_RE.test(contactClean)) {
          newErrors.contactPhone = 'Format nomor HP/WA tidak valid'
        }
      }

      if (currentStep === 4) {
        if (!confirmChecked) {
          toast.error('Harap centang pernyataan kebenaran data sebelum mengirim')
          return false
        }
      }

      setErrors(newErrors)
      if (Object.keys(newErrors).length > 0) {
        const missing = Object.values(newErrors).filter(Boolean)
        toast.error('Lengkapi data terlebih dahulu', {
          description: missing.slice(0, 3).join(' • ') + (missing.length > 3 ? ' …' : ''),
        })
        return false
      }
      return true
    },
    [formData, confirmChecked]
  )

  const handleNext = () => {
    if (!validateStep(step)) return
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1)
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          document.getElementById('ppdb-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        })
      }
    }
  }

  const handlePrev = () => {
    if (step > 0) setStep((s) => s - 1)
  }

  const handleStepClick = (target: number) => {
    // Only allow going to completed steps (current or earlier)
    if (target < step) {
      setStep(target)
    } else if (target > step) {
      // Forward navigation: validate all intermediate steps
      for (let i = step; i < target; i++) {
        if (!validateStep(i)) return
      }
      setStep(target)
    }
  }

  // ============ Form submission ============
  /**
   * Satu pintu PPDB: bila NEXT_PUBLIC_PPDB_API_URL di-set, pendaftaran
   * (data + PDF hasil scan) dikirim multipart langsung ke server SIMADIN.
   * Kosong = perilaku lama: PDF diunggah ke Cloudinary lalu URL-nya
   * disimpan lewat API madinmu.
   */
  const SIMADIN_API_URL = (process.env.NEXT_PUBLIC_PPDB_API_URL ?? '').replace(/\/$/, '')

  const handleSubmit = async () => {
    // Final validation — run all data steps
    for (let i = 0; i < 4; i++) {
      if (!validateStep(i)) {
        setStep(i)
        return
      }
    }
    if (!confirmChecked) {
      toast.error('Harap centang pernyataan kebenaran data')
      return
    }

    setSubmitting(true)
    try {
      // --- Siapkan PDF hasil scan (bila ada foto) ---
      let kkPdf: File | null = null
      let aktaPdf: File | null = null
      const hasScans = kkScans.length > 0 || aktaScans.length > 0
      if (hasScans) {
        if (kkScans.length > 0) {
          kkPdf = await scansToPdfFile(kkScans, 'kartu-keluarga.pdf')
        }
        if (aktaScans.length > 0) {
          aktaPdf = await scansToPdfFile(aktaScans, 'akta-kelahiran.pdf')
        }
      }

      // --- Susun payload dari formulir ---
      const trim = (v: string) => v.trim() || null
      const genderSimadin = formData.gender === 'laki-laki' ? 'L' : formData.gender === 'perempuan' ? 'P' : null
      const numOrNull = (v: string) => {
        const n = Number(v.trim())
        return v.trim() && Number.isFinite(n) ? n : null
      }

      if (SIMADIN_API_URL) {
        // Jalur SIMADIN — multipart satu permintaan (data + berkas PDF).
        const fd = new FormData()
        fd.set('fullName', formData.name.trim())
        fd.set('birthPlace', formData.birthPlace.trim())
        fd.set('birthDate', formData.birthDate)
        if (genderSimadin) fd.set('gender', genderSimadin)
        const simadinFields: [string, string | null][] = [
          ['nik', trim(formData.nik)],
          ['nisn', trim(formData.nisn)],
          ['familyCardNumber', trim(formData.nokk)],
          ['address', trim(formData.address)],
          ['siblingsCount', formData.siblingsCount.trim() ? String(numOrNull(formData.siblingsCount)) : null],
          ['childOrder', formData.childOrder.trim() ? String(numOrNull(formData.childOrder)) : null],
          ['previousSchool', trim(formData.previousSchool)],
          ['previousSchoolClass', trim(formData.schoolClass)],
          ['previousSchoolAddress', trim(formData.schoolAddress)],
          ['fatherName', trim(formData.fatherName)],
          ['fatherStatus', trim(formData.fatherStatus)],
          ['fatherNik', trim(formData.fatherNik)],
          ['fatherBirthPlace', trim(formData.fatherBirthPlace)],
          ['fatherBirthDate', trim(formData.fatherBirthDate)],
          ['fatherEducation', trim(formData.fatherEducation)],
          ['fatherJob', trim(formData.fatherJob)],
          ['fatherAddress', trim(formData.fatherAddress)],
          ['fatherPhone', trim(formData.fatherPhone)],
          ['motherName', trim(formData.motherName)],
          ['motherStatus', trim(formData.motherStatus)],
          ['motherNik', trim(formData.motherNik)],
          ['motherBirthPlace', trim(formData.motherBirthPlace)],
          ['motherBirthDate', trim(formData.motherBirthDate)],
          ['motherEducation', trim(formData.motherEducation)],
          ['motherJob', trim(formData.motherJob)],
          ['motherAddress', trim(formData.motherAddress)],
          ['motherPhone', trim(formData.motherPhone)],
          ['guardianName', trim(formData.guardianName)],
          ['guardianNik', trim(formData.guardianNik)],
          ['guardianBirthPlace', trim(formData.guardianBirthPlace)],
          ['guardianBirthDate', trim(formData.guardianBirthDate)],
          ['guardianEducation', trim(formData.guardianEducation)],
          ['guardianJob', trim(formData.guardianJob)],
          ['guardianAddress', trim(formData.guardianAddress)],
          ['housingStatus', trim(formData.housingStatus)],
          ['livingWith', trim(formData.livingWith)],
          ['contactPhone', trim(formData.contactPhone)],
        ]
        for (const [key, value] of simadinFields) {
          if (value) fd.set(key, value)
        }
        if (kkPdf) fd.set('kk', kkPdf)
        if (aktaPdf) fd.set('akta', aktaPdf)

        const res = await fetch(`${SIMADIN_API_URL}/api/ppdb/register`, {
          method: 'POST',
          body: fd,
        })

        if (res.ok) {
          const okData = await res.json().catch(() => ({}))
          setSubmittedRegistrationNumber(okData?.data?.registrationNumber ?? null)
          toast.success('Pendaftaran berhasil dikirim!', {
            description: okData?.data?.registrationNumber
              ? `Nomor pendaftaran Anda: ${okData.data.registrationNumber}. Panitia akan menghubungi Anda via WhatsApp.`
              : 'Panitia akan menghubungi Anda via WhatsApp.',
            duration: 8000,
          })
          finishSubmission()
        } else {
          const errData = await res.json().catch(() => ({}))
          toast.error('Gagal mengirim pendaftaran', {
            description: errData?.error?.message || errData?.error || 'Silakan coba lagi atau hubungi panitia.',
          })
        }
      } else {
        // Jalur lama (API madinmu) — PDF diunggah ke Cloudinary, URL disimpan.
        // Scan adalah pelengkap, bukan syarat: kegagalan unggah TIDAK boleh
        // menghalangi pendaftaran — data inti tetap terkirim, panitia tinggal
        // meminta berkasnya saat verifikasi offline.
        let kkUrl: string | null = null
        let aktaUrl: string | null = null
        try {
          if (kkPdf) kkUrl = await uploadScanToCloudinary(kkPdf, 'raw')
          if (aktaPdf) aktaUrl = await uploadScanToCloudinary(aktaPdf, 'raw')
        } catch {
          toast.warning('Berkas scan tidak terkirim', {
            description: 'Data pendaftaran tetap dikirim tanpa berkas. Panitia akan meminta scan KK/akta saat verifikasi.',
            duration: 7000,
          })
        }

        const payload = {
          // A. Data Calon Santri
          name: formData.name.trim(),
          nik: trim(formData.nik),
          nisn: trim(formData.nisn),
          nokk: trim(formData.nokk),
          gender: formData.gender,
          birthPlace: formData.birthPlace.trim(),
          birthDate: formData.birthDate,
          address: trim(formData.address),
          siblingsCount: numOrNull(formData.siblingsCount),
          childOrder: numOrNull(formData.childOrder),
          // B. Asal Sekolah
          previousSchool: trim(formData.previousSchool),
          schoolClass: trim(formData.schoolClass),
          schoolAddress: trim(formData.schoolAddress),
          // C. Data Ayah
          fatherName: trim(formData.fatherName),
          fatherStatus: trim(formData.fatherStatus),
          fatherNik: trim(formData.fatherNik),
          fatherBirthPlace: trim(formData.fatherBirthPlace),
          fatherBirthDate: formData.fatherBirthDate || undefined,
          fatherEducation: trim(formData.fatherEducation),
          fatherJob: trim(formData.fatherJob),
          fatherAddress: trim(formData.fatherAddress),
          fatherPhone: trim(formData.fatherPhone),
          // C. Data Ibu
          motherName: trim(formData.motherName),
          motherStatus: trim(formData.motherStatus),
          motherNik: trim(formData.motherNik),
          motherBirthPlace: trim(formData.motherBirthPlace),
          motherBirthDate: formData.motherBirthDate || undefined,
          motherEducation: trim(formData.motherEducation),
          motherJob: trim(formData.motherJob),
          motherAddress: trim(formData.motherAddress),
          motherPhone: trim(formData.motherPhone),
          // D. Data Wali
          guardianName: trim(formData.guardianName),
          guardianNik: trim(formData.guardianNik),
          guardianBirthPlace: trim(formData.guardianBirthPlace),
          guardianBirthDate: formData.guardianBirthDate || undefined,
          guardianEducation: trim(formData.guardianEducation),
          guardianJob: trim(formData.guardianJob),
          guardianAddress: trim(formData.guardianAddress),
          // E. Status Tempat Tinggal & Kontak
          housingStatus: trim(formData.housingStatus),
          livingWith: trim(formData.livingWith),
          contactPhone: trim(formData.contactPhone),
          // Berkas hasil scan (URL Cloudinary)
          kkUrl,
          aktaUrl,
        }

        const res = await fetch('/api/ppdb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })

        if (res.ok) {
          toast.success('Pendaftaran berhasil dikirim!', {
            description: 'Panitia akan menghubungi Anda via WhatsApp.',
            duration: 8000,
          })
          finishSubmission()
        } else {
          const errData = await res.json().catch(() => ({}))
          toast.error('Gagal mengirim pendaftaran', {
            description: errData?.error || 'Silakan coba lagi atau hubungi panitia.',
          })
        }
      }
    } catch {
      toast.error('Gagal mengirim pendaftaran', {
        description: 'Periksa koneksi internet Anda dan coba lagi.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  /** Bersihkan form + scan setelah sukses. */
  function finishSubmission() {
    setSubmitted(true)
    setFormData(EMPTY_FORM)
    setKkScans([])
    setAktaScans([])
    setOcrDone({ kk: false, akta: false })
    setStep(0)
    setConfirmChecked(false)
    setErrors({})
  }

  // ============ Success state ============
  if (submitted) {
    return (
      <Card id="ppdb-form-card" className="border-0 shadow-premium wood-carved-shadow rounded-2xl overflow-hidden">
        <CardContent className="p-8 sm:p-12 text-center">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', duration: 0.7 }}
            className="inline-flex"
          >
            <div className="p-4 rounded-full bg-gradient-to-br from-[#064e3b] to-[#003527] shadow-lg">
              <CheckCircle2 className="h-12 w-12 text-[#ffe088]" />
            </div>
          </motion.div>
          <h4 className="mt-5 text-2xl font-bold text-[#003527] font-display">
            Pendaftaran Berhasil Dikirim
          </h4>
          {submittedRegistrationNumber && (
            <p className="mt-3 inline-block px-5 py-2.5 rounded-xl bg-[#003527] text-[#ffe088] font-mono text-lg font-bold tracking-wider">
              {submittedRegistrationNumber}
            </p>
          )}
          <p className="mt-2 text-[#404944] font-body max-w-md mx-auto">
            Terima kasih. Data pendaftaran Anda telah kami terima. Tim panitia PPDB
            akan menghubungi Anda melalui nomor WhatsApp yang tercantum dalam 1×24 jam.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#cca72f]/15 text-[#003527] text-sm font-medium">
            <Phone className="h-4 w-4" />
            Pantau WhatsApp Anda untuk info selanjutnya
          </div>
          <div className="mt-6">
            <Button
              variant="outline"
              onClick={() => setSubmitted(false)}
              className="border-[#003527] text-[#003527] hover:bg-[#003527] hover:text-white rounded-xl"
            >
              Daftar Santri Lain
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // ============ Main form render ============
  return (
    <Card
      id="ppdb-form-card"
      className="border-0 shadow-premium wood-carved-shadow rounded-2xl overflow-hidden bg-white"
    >
      <CardContent className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#064e3b]/8 text-[#003527] text-xs font-semibold uppercase tracking-wider mb-2">
            <Send className="h-3.5 w-3.5 text-[#cca72f]" />
            Formulir Pendaftaran Online
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#003527] font-display">
            Daftar Jadi Santri Baru
          </h3>
          <p className="mt-1 text-sm text-[#404944] font-body">
            Isi data dengan benar. Scan KK &amp; akta langsung dari ponsel — dibaca otomatis.
          </p>
        </div>

        {/* Progress indicator */}
        <ProgressIndicator currentStep={step} onStepClick={handleStepClick} />

        {/* Step content — animated slide+fade */}
        <div className="relative min-h-[280px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
            >
              {step === 0 && (
                <Step1DataCalonSantri
                  formData={formData}
                  errors={errors}
                  updateField={updateField}
                />
              )}
              {step === 1 && (
                <Step2DataOrangTua
                  formData={formData}
                  errors={errors}
                  updateField={updateField}
                />
              )}
              {step === 2 && (
                <Step3WaliDomisili
                  formData={formData}
                  errors={errors}
                  updateField={updateField}
                />
              )}
              {step === 3 && (
                <Step4ScanBerkas
                  kkScans={kkScans}
                  aktaScans={aktaScans}
                  onAdd={addScans}
                  onRemove={removeScan}
                  onOcr={runOcr}
                  ocrLoading={ocrLoading}
                  ocrDone={ocrDone}
                />
              )}
              {step === 4 && (
                <Step5Konfirmasi
                  formData={formData}
                  kkCount={kkScans.length}
                  aktaCount={aktaScans.length}
                  confirmChecked={confirmChecked}
                  setConfirmChecked={setConfirmChecked}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e4e2de]">
          <Button
            type="button"
            variant="ghost"
            onClick={handlePrev}
            disabled={step === 0 || submitting}
            className="text-[#003527] hover:bg-[#064e3b]/8 disabled:opacity-40 rounded-xl"
          >
            <ChevronLeft className="h-4 w-4" /> Sebelumnya
          </Button>

          {step < STEPS.length - 1 ? (
            <RippleButton
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="bg-[#003527] hover:bg-[#064e3b] text-white font-semibold px-6 rounded-xl"
            >
              Selanjutnya <ChevronRight className="h-4 w-4" />
            </RippleButton>
          ) : (
            <RippleButton
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !confirmChecked}
              className="bg-[#cca72f] hover:bg-[#b8962a] text-[#003527] font-bold px-6 rounded-xl shadow-md"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Mengirim...
                </>
              ) : (
                <>
                  Kirim Pendaftaran <Send className="h-4 w-4" />
                </>
              )}
            </RippleButton>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ============ Step 1 — Data Calon Santri (identitas + asal sekolah) ============

function Step1DataCalonSantri({
  formData,
  errors,
  updateField,
}: {
  formData: PPDBFormData
  errors: PPDBFormErrors
  updateField: <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => void
}) {
  return (
    <div className="space-y-5">
      {/* A. Data Calon Santri */}
      <StepHeader
        icon={User}
        title="A. Identitas Santri"
        subtitle="Data diri calon santri sesuai akta kelahiran"
      />
      <Field label="Nama Lengkap" required error={errors.name}>
        <Input
          value={formData.name}
          onChange={(e) => updateField('name', e.target.value)}
          placeholder="Nama lengkap sesuai akta"
          autoComplete="name"
          className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
          aria-invalid={!!errors.name}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="NIK" hint="Opsional — 16 digit angka" error={errors.nik}>
          <Input
            inputMode="numeric"
            value={formData.nik}
            onChange={(e) => updateField('nik', digitsOnly(e.target.value))}
            placeholder="Masukkan 16 digit NIK"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.nik}
          />
        </Field>
        <Field label="NISN" hint="Opsional — 10 digit angka" error={errors.nisn}>
          <Input
            inputMode="numeric"
            value={formData.nisn}
            onChange={(e) => updateField('nisn', digitsOnly(e.target.value, 10))}
            placeholder="Masukkan 10 digit NISN"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.nisn}
          />
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Nomor KK" hint="Opsional — 16 digit angka" error={errors.nokk}>
          <Input
            inputMode="numeric"
            value={formData.nokk}
            onChange={(e) => updateField('nokk', digitsOnly(e.target.value))}
            placeholder="Masukkan 16 digit nomor KK"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.nokk}
          />
        </Field>
        <Field label="Jenis Kelamin" required error={errors.gender}>
          <Select
            value={formData.gender}
            onValueChange={(v) => updateField('gender', v)}
          >
            <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
              <SelectValue placeholder="Pilih jenis kelamin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="laki-laki">Laki-laki</SelectItem>
              <SelectItem value="perempuan">Perempuan</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Tempat Lahir" required error={errors.birthPlace}>
          <Input
            value={formData.birthPlace}
            onChange={(e) => updateField('birthPlace', e.target.value)}
            placeholder="Kota/kabupaten kelahiran"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.birthPlace}
          />
        </Field>
        <Field label="Tanggal Lahir" required error={errors.birthDate}>
          <Input
            type="date"
            value={formData.birthDate}
            onChange={(e) => updateField('birthDate', e.target.value)}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.birthDate}
          />
        </Field>
      </div>
      <Field label="Alamat" hint="Alamat tempat tinggal calon santri/keluarga">
        <Textarea
          value={formData.address}
          onChange={(e) => updateField('address', e.target.value)}
          placeholder="Jalan, RT/RW, desa/kelurahan, kecamatan, kabupaten"
          rows={2}
          className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30 resize-none"
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Jumlah Saudara" hint="Opsional — tanpa pendaftar sendiri" error={errors.siblingsCount}>
          <Input
            inputMode="numeric"
            value={formData.siblingsCount}
            onChange={(e) => updateField('siblingsCount', digitsOnly(e.target.value, 2))}
            placeholder="contoh: 2"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.siblingsCount}
          />
        </Field>
        <Field label="Anak ke-" hint="Opsional — 1 berarti sulung" error={errors.childOrder}>
          <Input
            inputMode="numeric"
            value={formData.childOrder}
            onChange={(e) => updateField('childOrder', digitsOnly(e.target.value, 2))}
            placeholder="contoh: 2"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!errors.childOrder}
          />
        </Field>
      </div>

      {/* B. Asal Sekolah */}
      <div className="space-y-4 pt-2">
        <SubHeading icon={School} title="B. Pendidikan Saat Ini" hint="Opsional" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Nama Sekolah">
            <Input
              value={formData.previousSchool}
              onChange={(e) => updateField('previousSchool', e.target.value)}
              placeholder="Nama sekolah sebelumnya"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
          <Field label="Kelas">
            <Input
              value={formData.schoolClass}
              onChange={(e) => updateField('schoolClass', e.target.value)}
              placeholder="contoh: 6"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
        </div>
        <Field label="Alamat Sekolah">
          <Textarea
            value={formData.schoolAddress}
            onChange={(e) => updateField('schoolAddress', e.target.value)}
            placeholder="Alamat sekolah sebelumnya"
            rows={2}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30 resize-none"
          />
        </Field>
      </div>
    </div>
  )
}

// ============ Step 2 — Data Orang Tua ============

function Step2DataOrangTua({
  formData,
  errors,
  updateField,
}: {
  formData: PPDBFormData
  errors: PPDBFormErrors
  updateField: <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => void
}) {
  return (
    <div className="space-y-4">
      <StepHeader
        icon={Users}
        title="Data Ayah & Ibu"
        subtitle="Status (hidup/meninggal), NIK, pendidikan, pekerjaan, dan kontak"
      />
      <ParentFieldsBlock
        prefix="father"
        title="Data Ayah"
        icon={User}
        formData={formData}
        errors={errors}
        updateField={updateField}
      />
      <ParentFieldsBlock
        prefix="mother"
        title="Data Ibu"
        icon={UserCheck}
        formData={formData}
        errors={errors}
        updateField={updateField}
      />
    </div>
  )
}

/**
 * ParentFieldsBlock — the 9 requested fields for one parent ("Data Ayah"
 * or "Data Ibu"). All fields are optional except the cross-field rule that
 * at least one contact number must exist overall (No. HP/WA di langkah
 * Wali & Domisili juga dihitung).
 */
function ParentFieldsBlock({
  prefix,
  title,
  icon,
  formData,
  errors,
  updateField,
}: {
  prefix: ParentPrefix
  title: string
  icon: React.ElementType
  formData: PPDBFormData
  errors: PPDBFormErrors
  updateField: <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => void
}) {
  const get = (suffix: ParentSuffix) => formData[parentKey(prefix, suffix)]
  const getErr = (suffix: ParentSuffix) => errors[parentKey(prefix, suffix)]
  const set = (suffix: ParentSuffix, value: string) =>
    updateField(parentKey(prefix, suffix), value)

  const personLabel = prefix === 'father' ? 'ayah' : 'ibu'
  const phoneError = getErr('Phone') || errors.phoneGroup

  return (
    <div className="rounded-xl border border-[#e4e2de] bg-[#fbf9f5]/60 p-4 sm:p-5 space-y-4">
      <SubHeading icon={icon} title={title} />
      <div className="grid sm:grid-cols-2 gap-4">
        {/* 1. Nama */}
        <Field label="Nama">
          <Input
            value={get('Name')}
            onChange={(e) => set('Name', e.target.value)}
            placeholder={`Nama lengkap ${personLabel}`}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
          />
        </Field>
        {/* 2. Status */}
        <Field label="Status">
          <Select value={get('Status')} onValueChange={(v) => set('Status', v)}>
            <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
              <SelectValue placeholder="Pilih status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hidup">Hidup</SelectItem>
              <SelectItem value="meninggal">Meninggal</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {/* 3. NIK */}
        <Field label="NIK" hint="Opsional — 16 digit angka" error={getErr('Nik')}>
          <Input
            inputMode="numeric"
            value={get('Nik')}
            onChange={(e) => set('Nik', digitsOnly(e.target.value))}
            placeholder="Masukkan 16 digit NIK"
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            aria-invalid={!!getErr('Nik')}
          />
        </Field>
        {/* 4. Tempat Lahir */}
        <Field label="Tempat Lahir">
          <Input
            value={get('BirthPlace')}
            onChange={(e) => set('BirthPlace', e.target.value)}
            placeholder={`Tempat lahir ${personLabel}`}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
          />
        </Field>
        {/* 5. Tanggal Lahir */}
        <Field label="Tanggal Lahir">
          <Input
            type="date"
            value={get('BirthDate')}
            onChange={(e) => set('BirthDate', e.target.value)}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
          />
        </Field>
        {/* 6. Pendidikan */}
        <Field label="Pendidikan">
          <Select value={get('Education')} onValueChange={(v) => set('Education', v)}>
            <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
              <SelectValue placeholder="Pilih pendidikan" />
            </SelectTrigger>
            <SelectContent>
              {EDUCATION_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {/* 7. Pekerjaan */}
        <Field label="Pekerjaan">
          <Input
            value={get('Job')}
            onChange={(e) => set('Job', e.target.value)}
            placeholder={`Pekerjaan ${personLabel}`}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
          />
        </Field>
        {/* 8. Alamat */}
        <div className="sm:col-span-2">
          <Field label="Alamat">
            <Textarea
              value={get('Address')}
              onChange={(e) => set('Address', e.target.value)}
              placeholder={`Alamat ${personLabel}`}
              rows={2}
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30 resize-none"
            />
          </Field>
        </div>
        {/* 9. No. HP */}
        <Field
          label="No. HP"
          hint="Atau isi No. HP/WA di langkah Wali & Domisili"
          error={phoneError}
        >
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#404944]" />
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={get('Phone')}
              onChange={(e) => set('Phone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="pl-10 rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
              aria-invalid={!!phoneError}
            />
          </div>
        </Field>
      </div>
    </div>
  )
}

// ============ Step 3 — Wali & Domisili ============

function Step3WaliDomisili({
  formData,
  errors,
  updateField,
}: {
  formData: PPDBFormData
  errors: PPDBFormErrors
  updateField: <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => void
}) {
  return (
    <div className="space-y-4">
      <StepHeader
        icon={UserCheck}
        title="D. Data Wali"
        subtitle="Pengasuh selain orang tua — kosongkan bila tinggal dengan orang tua"
      />
      <div className="rounded-xl border border-[#e4e2de] bg-[#fbf9f5]/60 p-4 sm:p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Nama Wali">
            <Input
              value={formData.guardianName}
              onChange={(e) => updateField('guardianName', e.target.value)}
              placeholder="Nama lengkap wali"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
          <Field label="NIK Wali" hint="Opsional — 16 digit angka" error={errors.guardianNik}>
            <Input
              inputMode="numeric"
              value={formData.guardianNik}
              onChange={(e) => updateField('guardianNik', digitsOnly(e.target.value))}
              placeholder="Masukkan 16 digit NIK wali"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
              aria-invalid={!!errors.guardianNik}
            />
          </Field>
          <Field label="Tempat Lahir Wali">
            <Input
              value={formData.guardianBirthPlace}
              onChange={(e) => updateField('guardianBirthPlace', e.target.value)}
              placeholder="Kota/kabupaten kelahiran wali"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
          <Field label="Tanggal Lahir Wali">
            <Input
              type="date"
              value={formData.guardianBirthDate}
              onChange={(e) => updateField('guardianBirthDate', e.target.value)}
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
          <Field label="Pendidikan Wali">
            <Select
              value={formData.guardianEducation}
              onValueChange={(v) => updateField('guardianEducation', v)}
            >
              <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
                <SelectValue placeholder="Pilih pendidikan" />
              </SelectTrigger>
              <SelectContent>
                {EDUCATION_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Pekerjaan Wali">
            <Input
              value={formData.guardianJob}
              onChange={(e) => updateField('guardianJob', e.target.value)}
              placeholder="Pekerjaan wali"
              className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
            />
          </Field>
        </div>
        <Field label="Alamat Wali">
          <Textarea
            value={formData.guardianAddress}
            onChange={(e) => updateField('guardianAddress', e.target.value)}
            placeholder="Alamat lengkap wali"
            rows={2}
            className="rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30 resize-none"
          />
        </Field>
      </div>

      <StepHeader
        icon={Home}
        title="E. Status Tempat Tinggal"
        subtitle="Kondisi domisili calon santri dan kontak utama keluarga"
      />
      <div className="rounded-xl border border-[#e4e2de] bg-[#fbf9f5]/60 p-4 sm:p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Status Rumah">
            <Select
              value={formData.housingStatus}
              onValueChange={(v) => updateField('housingStatus', v)}
            >
              <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
                <SelectValue placeholder="Pilih status rumah" />
              </SelectTrigger>
              <SelectContent>
                {HOUSING_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Tinggal Bersama">
            <Select
              value={formData.livingWith}
              onValueChange={(v) => updateField('livingWith', v)}
            >
              <SelectTrigger className="w-full rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30">
                <SelectValue placeholder="Pilih tempat tinggal bersama" />
              </SelectTrigger>
              <SelectContent>
                {LIVING_WITH_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field
          label="Nomor HP/WA"
          required
          hint="Nomor aktif — panitia menghubungi via WhatsApp"
          error={errors.contactPhone}
        >
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#404944]" />
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={formData.contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="pl-10 rounded-xl border-[#e4e2de] focus-visible:ring-[#cca72f]/30"
              aria-invalid={!!errors.contactPhone}
            />
          </div>
        </Field>
      </div>
    </div>
  )
}

// ============ Step 4 — Scan Berkas (OCR → PDF) ============

function Step4ScanBerkas({
  kkScans,
  aktaScans,
  onAdd,
  onRemove,
  onOcr,
  ocrLoading,
  ocrDone,
}: {
  kkScans: PPDBScanImage[]
  aktaScans: PPDBScanImage[]
  onAdd: (kind: 'kk' | 'akta', files: File[]) => void
  onRemove: (kind: 'kk' | 'akta', id: string) => void
  onOcr: (kind: 'kk' | 'akta') => void
  ocrLoading: { kk: boolean; akta: boolean }
  ocrDone: { kk: boolean; akta: boolean }
}) {
  return (
    <div className="space-y-4">
      <StepHeader
        icon={ScanText}
        title="Scan Kartu Keluarga & Akta Kelahiran"
        subtitle="Foto lewat kamera — teks dibaca otomatis untuk mengisi formulir, digabung menjadi PDF untuk panitia"
      />
      <div className="rounded-xl border border-[#cca72f]/30 bg-[#cca72f]/8 px-4 py-3 text-[0.8rem] text-[#003527] font-medium">
        Foto dokumen di langkah ini tidak wajib, tapi sangat membantu panitia.
        Setelah difoto, tekan <strong>&quot;Baca Otomatis (OCR)&quot;</strong> agar nomor KK,
        alamat, dan data kelahiran terisi sendiri — tinggal diperiksa.
      </div>
      <PPDBScanUpload
        kind="kk"
        title="Kartu Keluarga (KK)"
        description="Foto halaman pertama KK — jelas dan tidak terpotong"
        images={kkScans}
        onAdd={(files) => onAdd('kk', files)}
        onRemove={(id) => onRemove('kk', id)}
        onOcr={() => onOcr('kk')}
        ocrLoading={ocrLoading.kk}
        ocrDone={ocrDone.kk}
      />
      <PPDBScanUpload
        kind="akta"
        title="Akta Kelahiran"
        description="Foto halaman akta atas nama calon santri"
        images={aktaScans}
        onAdd={(files) => onAdd('akta', files)}
        onRemove={(id) => onRemove('akta', id)}
        onOcr={() => onOcr('akta')}
        ocrLoading={ocrLoading.akta}
        ocrDone={ocrDone.akta}
      />
    </div>
  )
}

// ============ Step 5 — Konfirmasi & Kirim ============

function Step5Konfirmasi({
  formData,
  kkCount,
  aktaCount,
  confirmChecked,
  setConfirmChecked,
}: {
  formData: PPDBFormData
  kkCount: number
  aktaCount: number
  confirmChecked: boolean
  setConfirmChecked: (v: boolean) => void
}) {
  return (
    <div className="space-y-4">
      <StepHeader
        icon={CheckCircle2}
        title="Konfirmasi & Kirim"
        subtitle="Periksa data di bawah sebelum mengirim pendaftaran."
      />

      <div className="grid sm:grid-cols-2 gap-3">
        <PreviewSection icon={User} title="Identitas Santri">
          <PreviewRow label="Nama" value={formData.name || '-'} />
          <PreviewRow label="NIK" value={formData.nik || '-'} />
          <PreviewRow label="NISN" value={formData.nisn || '-'} />
          <PreviewRow label="Nomor KK" value={formData.nokk || '-'} />
          <PreviewRow label="Jenis Kelamin" value={formatGender(formData.gender) || '-'} />
          <PreviewRow icon={MapPin} label="Tempat Lahir" value={formData.birthPlace || '-'} />
          <PreviewRow icon={Calendar} label="Tanggal Lahir" value={formatDate(formData.birthDate) || '-'} />
          <PreviewRow icon={Home} label="Alamat" value={formData.address || '-'} multiline />
          <PreviewRow label="Jumlah Saudara" value={formData.siblingsCount || '-'} />
          <PreviewRow label="Anak ke-" value={formData.childOrder || '-'} />
        </PreviewSection>

        <PreviewSection icon={School} title="Pendidikan Saat Ini">
          <PreviewRow label="Nama Sekolah" value={formData.previousSchool || '-'} />
          <PreviewRow label="Kelas" value={formData.schoolClass || '-'} />
          <PreviewRow icon={MapPin} label="Alamat Sekolah" value={formData.schoolAddress || '-'} multiline />
        </PreviewSection>

        <PreviewSection icon={User} title="Data Ayah">
          <PreviewRow label="Nama" value={formData.fatherName || '-'} />
          <PreviewRow label="Status" value={formatStatus(formData.fatherStatus) || '-'} />
          <PreviewRow label="NIK" value={formData.fatherNik || '-'} />
          <PreviewRow icon={MapPin} label="Tempat Lahir" value={formData.fatherBirthPlace || '-'} />
          <PreviewRow icon={Calendar} label="Tanggal Lahir" value={formatDate(formData.fatherBirthDate) || '-'} />
          <PreviewRow label="Pendidikan" value={formData.fatherEducation || '-'} />
          <PreviewRow label="Pekerjaan" value={formData.fatherJob || '-'} />
          <PreviewRow icon={Home} label="Alamat" value={formData.fatherAddress || '-'} multiline />
          <PreviewRow icon={Phone} label="No. HP" value={formData.fatherPhone || '-'} />
        </PreviewSection>

        <PreviewSection icon={UserCheck} title="Data Ibu">
          <PreviewRow label="Nama" value={formData.motherName || '-'} />
          <PreviewRow label="Status" value={formatStatus(formData.motherStatus) || '-'} />
          <PreviewRow label="NIK" value={formData.motherNik || '-'} />
          <PreviewRow icon={MapPin} label="Tempat Lahir" value={formData.motherBirthPlace || '-'} />
          <PreviewRow icon={Calendar} label="Tanggal Lahir" value={formatDate(formData.motherBirthDate) || '-'} />
          <PreviewRow label="Pendidikan" value={formData.motherEducation || '-'} />
          <PreviewRow label="Pekerjaan" value={formData.motherJob || '-'} />
          <PreviewRow icon={Home} label="Alamat" value={formData.motherAddress || '-'} multiline />
          <PreviewRow icon={Phone} label="No. HP" value={formData.motherPhone || '-'} />
        </PreviewSection>

        <PreviewSection icon={UserCheck} title="Data Wali">
          <PreviewRow label="Nama" value={formData.guardianName || '-'} />
          <PreviewRow label="NIK" value={formData.guardianNik || '-'} />
          <PreviewRow icon={MapPin} label="Tempat Lahir" value={formData.guardianBirthPlace || '-'} />
          <PreviewRow icon={Calendar} label="Tanggal Lahir" value={formatDate(formData.guardianBirthDate) || '-'} />
          <PreviewRow label="Pendidikan" value={formData.guardianEducation || '-'} />
          <PreviewRow label="Pekerjaan" value={formData.guardianJob || '-'} />
          <PreviewRow icon={Home} label="Alamat" value={formData.guardianAddress || '-'} multiline />
        </PreviewSection>

        <PreviewSection icon={Home} title="Tempat Tinggal & Kontak">
          <PreviewRow label="Status Rumah" value={HOUSING_OPTIONS.find((o) => o.value === formData.housingStatus)?.label ?? formData.housingStatus ?? '-'} />
          <PreviewRow label="Tinggal Bersama" value={LIVING_WITH_OPTIONS.find((o) => o.value === formData.livingWith)?.label ?? formData.livingWith ?? '-'} />
          <PreviewRow icon={Phone} label="Nomor HP/WA" value={formData.contactPhone || '-'} />
          <div className="pt-1">
            <div className="flex flex-wrap gap-1.5">
              <ScanSummaryChip label="Scan KK" count={kkCount} />
              <ScanSummaryChip label="Scan Akta" count={aktaCount} />
            </div>
            <p className="mt-1 text-[0.7rem] text-[#404944]/70">
              Scan digabung menjadi PDF otomatis saat dikirim.
            </p>
          </div>
        </PreviewSection>
      </div>

      {/* Confirmation checkbox */}
      <label
        htmlFor="ppdb-confirm"
        className="flex items-start gap-3 p-4 rounded-xl bg-[#064e3b]/5 border border-[#064e3b]/15 cursor-pointer hover:bg-[#064e3b]/8 transition-colors"
      >
        <Checkbox
          id="ppdb-confirm"
          checked={confirmChecked}
          onCheckedChange={(v) => setConfirmChecked(v === true)}
          className="mt-0.5 border-[#003527] data-[state=checked]:bg-[#003527] data-[state=checked]:border-[#003527]"
        />
        <span className="text-sm text-[#003527] font-body leading-relaxed">
          Saya menyatakan bahwa data yang dimasukkan adalah <strong>benar</strong> dan
          dapat dipertanggungjawabkan. Jika dikemudian hari terdapat data yang tidak
          sesuai, saya siap menanggung konsekuensinya termasuk pembatalan pendaftaran.
        </span>
      </label>
    </div>
  )
}
