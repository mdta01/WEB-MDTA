'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, Users, CheckCircle2, ChevronRight, ChevronLeft,
  Send, Loader2, UserCheck,
  Home, Phone, School, MapPin, Calendar,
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

/**
 * PPDBRegistrationForm — Multi-step registration form (3 steps).
 *
 * Steps (matches the madrasah's requested field list, sections A–C):
 *  1. Data Calon Santri
 *     A. Data diri: nama, NIK, nomor KK, tempat/tanggal lahir, jenis kelamin
 *     B. Asal sekolah: nama sekolah, kelas, alamat sekolah
 *  2. Data Orang Tua — "Data Ayah" & "Data Ibu" sub-sections (9 fields each:
 *     nama, status, NIK, tempat/tanggal lahir, pendidikan, pekerjaan,
 *     alamat, no. HP). At least ONE parent phone number is required.
 *  3. Konfirmasi & Kirim — live preview of all entered data + confirmation
 *     checkbox + submit.
 *
 * Berkas persyaratan (KK, Akta, Pas Foto) tidak lagi diunggah melalui
 * form — calon santri menyerahkan berkas secara offline ke panitia.
 * PPDBFileUpload.tsx tetap dipertahankan untuk penggunaan mendatang.
 *
 * Features:
 *  - Progress indicator with clickable completed steps
 *  - Per-step validation (required fields, format checks)
 *  - Live preview of all entered data on step 3
 *  - Framer-motion slide/fade transitions between steps
 *  - Toast notifications on submit success/error
 *  - Submits to /api/ppdb with all entered data
 *
 * Shared sub-components (ProgressIndicator, StepHeader, Field, SubHeading,
 * Preview*) live in ./PPDBFormParts to keep this file under 800 lines.
 */

// ============ Types ============

interface PPDBFormData {
  // A. Data Calon Santri
  name: string
  nik: string
  nokk: string
  gender: string
  birthPlace: string
  birthDate: string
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
}

const EMPTY_FORM: PPDBFormData = {
  name: '', nik: '', nokk: '', gender: '', birthPlace: '', birthDate: '',
  previousSchool: '', schoolClass: '', schoolAddress: '',
  fatherName: '', fatherStatus: 'hidup', fatherNik: '', fatherBirthPlace: '',
  fatherBirthDate: '', fatherEducation: '', fatherJob: '', fatherAddress: '', fatherPhone: '',
  motherName: '', motherStatus: 'hidup', motherNik: '', motherBirthPlace: '',
  motherBirthDate: '', motherEducation: '', motherJob: '', motherAddress: '', motherPhone: '',
}

/** Error map — per-field errors plus a synthetic key for the cross-field phone rule. */
type PPDBFormErrors = Partial<Record<keyof PPDBFormData, string>> & { phoneGroup?: string }

// ============ Shared constants & helpers ============

/** Pendidikan options (same list for ayah & ibu). */
const EDUCATION_OPTIONS = [
  'Tidak Sekolah', 'SD/MI', 'SMP/MTs', 'SMA/MA/SMK', 'Diploma', 'S1', 'S2', 'S3',
] as const

const NIK_RE = /^\d{16}$/
const PHONE_RE = /^\d{8,15}$/

/** Strip common phone formatting chars so "+62 812-..." still validates. */
const cleanPhone = (v: string) => v.replace(/[\s\-+()]/g, '').trim()

/** Digits-only filter for NIK / Nomor KK inputs (inputMode numeric). */
const digitsOnly = (v: string) => v.replace(/\D/g, '').slice(0, 16)

type ParentPrefix = 'father' | 'mother'
type ParentSuffix =
  | 'Name' | 'Status' | 'Nik' | 'BirthPlace' | 'BirthDate'
  | 'Education' | 'Job' | 'Address' | 'Phone'

/** Maps ('father', 'Nik') → 'fatherNik' form key. */
function parentKey(prefix: ParentPrefix, suffix: ParentSuffix): keyof PPDBFormData {
  return `${prefix}${suffix}` as keyof PPDBFormData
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

  // Single-source-of-truth field updater
  const updateField = useCallback(
    <K extends keyof PPDBFormData>(key: K, val: PPDBFormData[K]) => {
      setFormData((prev) => ({ ...prev, [key]: val }))
      // Clear field-specific error on edit; also clear the cross-field
      // "at least one phone" error when either parent phone is edited.
      setErrors((prev) => {
        const isPhoneKey = key === 'fatherPhone' || key === 'motherPhone'
        if (!prev[key] && !(isPhoneKey && prev.phoneGroup)) return prev
        const next: PPDBFormErrors = { ...prev }
        next[key] = ''
        if (isPhoneKey) next.phoneGroup = ''
        return next
      })
    },
    []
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
        // NIK & Nomor KK — optional, but exactly 16 digits when filled
        const nik = formData.nik.trim()
        if (nik && !NIK_RE.test(nik)) newErrors.nik = 'NIK harus tepat 16 digit angka'
        const nokk = formData.nokk.trim()
        if (nokk && !NIK_RE.test(nokk)) newErrors.nokk = 'Nomor KK harus tepat 16 digit angka'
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
        // No. HP ayah/ibu — optional per field, but AT LEAST ONE is required
        const fatherPhoneClean = cleanPhone(formData.fatherPhone)
        if (fatherPhoneClean && !PHONE_RE.test(fatherPhoneClean)) {
          newErrors.fatherPhone = 'Format nomor HP ayah tidak valid'
        }
        const motherPhoneClean = cleanPhone(formData.motherPhone)
        if (motherPhoneClean && !PHONE_RE.test(motherPhoneClean)) {
          newErrors.motherPhone = 'Format nomor HP ibu tidak valid'
        }
        if (!fatherPhoneClean && !motherPhoneClean) {
          newErrors.phoneGroup = 'Minimal satu nomor HP orang tua wajib diisi'
        }
      }

      if (currentStep === 2) {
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
   * dikirim langsung ke server SIMADIN (data masuk ke D1 + dikelola di
   * panel admin SIMADIN). Kosong = perilaku lama (API madinmu). Dokumen
   * persyaratan tetap diserahkan offline ke panitia.
   */
  const SIMADIN_API_URL = (process.env.NEXT_PUBLIC_PPDB_API_URL ?? '').replace(/\/$/, '')

  const handleSubmit = async () => {
    // Final validation — run all steps
    for (let i = 0; i < 2; i++) {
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
      // Payload — keys exactly as accepted by POST /api/ppdb
      const payload = {
        // A. Data Calon Santri
        name: formData.name.trim(),
        nik: formData.nik.trim() || null,
        nokk: formData.nokk.trim() || null,
        gender: formData.gender,
        birthPlace: formData.birthPlace.trim(),
        birthDate: formData.birthDate,
        // B. Asal Sekolah
        previousSchool: formData.previousSchool.trim() || null,
        schoolClass: formData.schoolClass.trim() || null,
        schoolAddress: formData.schoolAddress.trim() || null,
        // C. Data Ayah
        fatherName: formData.fatherName.trim() || null,
        fatherStatus: formData.fatherStatus || null,
        fatherNik: formData.fatherNik.trim() || null,
        fatherBirthPlace: formData.fatherBirthPlace.trim() || null,
        fatherBirthDate: formData.fatherBirthDate || undefined,
        fatherEducation: formData.fatherEducation || null,
        fatherJob: formData.fatherJob.trim() || null,
        fatherAddress: formData.fatherAddress.trim() || null,
        fatherPhone: formData.fatherPhone.trim() || null,
        // C. Data Ibu
        motherName: formData.motherName.trim() || null,
        motherStatus: formData.motherStatus || null,
        motherNik: formData.motherNik.trim() || null,
        motherBirthPlace: formData.motherBirthPlace.trim() || null,
        motherBirthDate: formData.motherBirthDate || undefined,
        motherEducation: formData.motherEducation || null,
        motherJob: formData.motherJob.trim() || null,
        motherAddress: formData.motherAddress.trim() || null,
        motherPhone: formData.motherPhone.trim() || null,
      }

      const res = SIMADIN_API_URL
        ? await fetch(`${SIMADIN_API_URL}/api/ppdb/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              // Pemetaan nama kolom formulir → tipe domain SIMADIN.
              fullName: formData.name.trim(),
              nik: formData.nik.trim() || null,
              familyCardNumber: formData.nokk.trim() || null,
              gender: formData.gender,
              birthPlace: formData.birthPlace.trim(),
              birthDate: formData.birthDate,
              previousSchool: formData.previousSchool.trim() || null,
              previousSchoolClass: formData.schoolClass.trim() || null,
              previousSchoolAddress: formData.schoolAddress.trim() || null,
              fatherName: formData.fatherName.trim() || null,
              fatherStatus: formData.fatherStatus || null,
              fatherNik: formData.fatherNik.trim() || null,
              fatherBirthPlace: formData.fatherBirthPlace.trim() || null,
              fatherBirthDate: formData.fatherBirthDate || undefined,
              fatherEducation: formData.fatherEducation || null,
              fatherJob: formData.fatherJob.trim() || null,
              fatherAddress: formData.fatherAddress.trim() || null,
              fatherPhone: formData.fatherPhone.trim() || null,
              motherName: formData.motherName.trim() || null,
              motherStatus: formData.motherStatus || null,
              motherNik: formData.motherNik.trim() || null,
              motherBirthPlace: formData.motherBirthPlace.trim() || null,
              motherBirthDate: formData.motherBirthDate || undefined,
              motherEducation: formData.motherEducation || null,
              motherJob: formData.motherJob.trim() || null,
              motherAddress: formData.motherAddress.trim() || null,
              motherPhone: formData.motherPhone.trim() || null,
            }),
          })
        : await fetch('/api/ppdb', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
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
        setSubmitted(true)
        setFormData(EMPTY_FORM)
        setStep(0)
        setConfirmChecked(false)
        setErrors({})
      } else {
        const errData = await res.json().catch(() => ({}))
        toast.error('Gagal mengirim pendaftaran', {
          description: errData?.error || 'Silakan coba lagi atau hubungi panitia.',
        })
      }
    } catch {
      toast.error('Gagal mengirim pendaftaran', {
        description: 'Periksa koneksi internet Anda dan coba lagi.',
      })
    } finally {
      setSubmitting(false)
    }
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
            Isi data dengan benar. Berkas persyaratan diserahkan offline ke panitia.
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
                <Step3Konfirmasi
                  formData={formData}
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

// ============ Step 1 — Data Calon Santri (sections A + B) ============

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
        title="A. Data Calon Santri"
        subtitle="Data diri calon santri"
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
      <div className="grid sm:grid-cols-2 gap-4">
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

      {/* B. Asal Sekolah */}
      <div className="space-y-4 pt-2">
        <SubHeading icon={School} title="B. Asal Sekolah" hint="Opsional" />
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

// ============ Step 2 — Data Orang Tua (section C) ============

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
        title="C. Data Orang Tua"
        subtitle="Data ayah & ibu — minimal satu nomor HP orang tua wajib diisi"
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
 * at least one of the two No. HP fields must be filled (enforced in
 * validateStep via the `phoneGroup` error, surfaced on both phone inputs).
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
          hint="Minimal satu No. HP (ayah/ibu) wajib diisi"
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

// ============ Step 3 — Konfirmasi & Kirim ============

function Step3Konfirmasi({
  formData,
  confirmChecked,
  setConfirmChecked,
}: {
  formData: PPDBFormData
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
        <PreviewSection icon={User} title="Data Calon Santri">
          <PreviewRow label="Nama" value={formData.name || '-'} />
          <PreviewRow label="NIK" value={formData.nik || '-'} />
          <PreviewRow label="Nomor KK" value={formData.nokk || '-'} />
          <PreviewRow label="Jenis Kelamin" value={formatGender(formData.gender) || '-'} />
          <PreviewRow icon={MapPin} label="Tempat Lahir" value={formData.birthPlace || '-'} />
          <PreviewRow icon={Calendar} label="Tanggal Lahir" value={formatDate(formData.birthDate) || '-'} />
        </PreviewSection>

        <PreviewSection icon={School} title="Asal Sekolah">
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
