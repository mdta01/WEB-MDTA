'use client'

import { useRef } from 'react'
import { toast } from 'sonner'
import { Camera, FileText, ImagePlus, Loader2, ScanText, X } from 'lucide-react'
import { RippleButton } from '@/components/ui/ripple-button'

/**
 * PPDBScanUpload — kartu scan dokumen persyaratan (KK / Akta Kelahiran).
 *
 * Pendaftar memotret dokumen lewat kamera ponsel atau memilih dari galeri
 * (boleh beberapa foto → nanti digabung jadi satu PDF multi-halaman).
 * Tombol "Baca Otomatis" mengirim foto pertama ke OCR madinmu untuk
 * mengisi kolom formulir secara otomatis; pendaftar tetap mengoreksi.
 *
 * Komponen ini tidak menyimpan apa pun sendiri — foto dikelola induk
 * (PPDBRegistrationForm) sebagai state formulir.
 */

export interface PPDBScanImage {
  id: string
  file: File
  /** dataURL untuk pratinjau di layar. */
  dataUrl: string
}

interface PPDBScanUploadProps {
  kind: 'kk' | 'akta'
  title: string
  description: string
  images: PPDBScanImage[]
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  onOcr: () => void
  ocrLoading: boolean
  ocrDone: boolean
  disabled?: boolean
}

export function PPDBScanUpload({
  kind,
  title,
  description,
  images,
  onAdd,
  onRemove,
  onOcr,
  ocrLoading,
  ocrDone,
  disabled,
}: PPDBScanUploadProps) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    // Tipe kosong ("") lazim dari kamera HP tertentu — tetap terima; foto
    // dinormalkan ke JPEG di induk (`addScans`) sebelum dipakai apa pun.
    const files = Array.from(fileList).filter((f) => f.size > 0 && (f.type === '' || f.type.startsWith('image/')))
    if (files.length === 0) {
      toast.error('Berkas harus berupa foto (JPG/PNG).', {
        description: 'Berkas PDF tidak bisa di-scan di sini — potret halamannya.',
      })
      return
    }
    onAdd(files)
    // Reset agar memilih file yang sama lagi tetap memicu onChange.
    if (cameraRef.current) cameraRef.current.value = ''
    if (galleryRef.current) galleryRef.current.value = ''
  }

  return (
    <div className="rounded-xl border border-[#e4e2de] bg-[#fbf9f5]/60 p-4 sm:p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 p-2 rounded-lg bg-[#064e3b]/8 text-[#003527]">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#003527]">{title}</h4>
            <p className="text-xs text-[#404944]">{description}</p>
          </div>
        </div>
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#404944]/60">
          Opsional
        </span>
      </div>

      {/* Input kamera & galeri — tersembunyi, dipicu tombol */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="sr-only"
        aria-label={`Ambil foto ${title} dengan kamera`}
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label={`Pilih foto ${title} dari galeri`}
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled}
      />

      {images.length === 0 ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={disabled}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#cca72f]/50 bg-white text-[#003527] text-sm font-semibold hover:bg-[#cca72f]/10 hover:border-[#cca72f] transition-colors disabled:opacity-50 min-h-[44px]"
          >
            <Camera className="h-4 w-4" />
            Foto dengan Kamera
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={disabled}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#e4e2de] bg-white text-[#404944] text-sm font-semibold hover:bg-[#064e3b]/5 hover:border-[#064e3b]/40 transition-colors disabled:opacity-50 min-h-[44px]"
          >
            <ImagePlus className="h-4 w-4" />
            Pilih dari Galeri
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pratinjau halaman */}
          <div className="flex flex-wrap gap-2">
            {images.map((img, index) => (
              <div
                key={img.id}
                className="relative group h-20 w-16 sm:h-24 sm:w-20 rounded-lg overflow-hidden border border-[#e4e2de] bg-white"
              >
                <img src={img.dataUrl} alt={`${title} halaman ${index + 1}`} className="h-full w-full object-cover" />
                <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] text-center py-0.5">
                  hlm. {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(img.id)}
                  disabled={disabled}
                  aria-label={`Hapus ${title} halaman ${index + 1}`}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-red-600 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={disabled}
              aria-label="Tambah halaman foto"
              className="h-20 w-16 sm:h-24 sm:w-20 rounded-lg border-2 border-dashed border-[#e4e2de] text-[#404944]/60 hover:border-[#cca72f] hover:text-[#003527] transition-colors flex flex-col items-center justify-center gap-1 disabled:opacity-50"
            >
              <ImagePlus className="h-4 w-4" />
              <span className="text-[10px] font-semibold">Tambah</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RippleButton
              type="button"
              onClick={onOcr}
              disabled={disabled || ocrLoading}
              className="bg-[#003527] hover:bg-[#064e3b] text-white text-sm font-semibold px-4 rounded-xl min-h-[40px]"
            >
              {ocrLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Membaca dokumen…
                </>
              ) : (
                <>
                  <ScanText className="h-4 w-4" /> Baca Otomatis (OCR)
                </>
              )}
            </RippleButton>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              disabled={disabled}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#003527] hover:underline disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" /> Foto lagi
            </button>
            {ocrDone && !ocrLoading && (
              <span className="text-xs font-semibold text-[#064e3b] bg-[#064e3b]/8 px-2.5 py-1 rounded-full">
                Kolom terisi otomatis — silakan periksa
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Ikon kecil untuk daftar scan pada langkah konfirmasi. */
export function ScanSummaryChip({ label, count }: { label: string; count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#064e3b]/8 text-[#003527] text-xs font-semibold">
      {label}: {count > 0 ? `${count} halaman` : 'belum ada'}
    </span>
  )
}
