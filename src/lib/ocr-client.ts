/**
 * OCR klien — pembacaan dokumen langsung di peramban (Tesseract.js).
 *
 * Kenapa ada jalur ini: model vision di server hanya hidup di lingkungan
 * yang punya akses model. Di hosting publik (Vercel) endpoint server
 * menjawab `available: false`, sehingga formulir memutar pembacaan ke
 * perangkat pendaftar sendiri — tanpa kunci API, tanpa biaya, foto tidak
 * pernah meninggalkan ponsel (bonus privasi).
 *
 * Alur: foto dinormalkan dulu (canvas → JPEG, sisi maks 1600px) supaya
 * Tesseract menerima gambar yang kecil, terpotong EXIF yang bikin rotasi
 * salah, dan pasti tipe image/jpeg. Teks mentah lalu diubah menjadi kolom
 * formulir oleh `src/lib/ocr-parse.ts`.
 */
import { parseAktaText, parseKkText, type OcrFields } from '@/lib/ocr-parse'

const MAX_DIMENSION = 1600
const JPEG_QUALITY = 0.85

/** Konversi foto apa pun (HEIC yang bisa dibaca peramban, WebP, PNG, besar)
 *  menjadi JPEG ternormalisasi siap OCR/unggah. Gagal → kembalikan asli. */
export async function normalizeScanImage(file: File): Promise<File> {
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('baca gagal'))
      reader.readAsDataURL(file)
    })

    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('gambar tidak dapat dibaca'))
      img.src = dataUrl
    })

    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas tidak tersedia')
    // Latar putih supaya foto transparan tidak jadi hitam saat ke JPEG.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('konversi gagal'))),
        'image/jpeg',
        JPEG_QUALITY,
      )
    })

    const baseName = (file.name || 'scan').replace(/\.[^.]+$/, '').slice(0, 60) || 'scan'
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: Date.now() })
  } catch {
    return file // Peramban tidak bisa mendekode — kirim apa adanya.
  }
}

/* ------------------------------------------------------------------ */
/* Tesseract                                                           */
/* ------------------------------------------------------------------ */

/**
 * Aset Tesseract di-host sendiri di /public/ocr — JANGAN pakai default CDN.
 *
 * Default tesseract.js mengunduh worker, core WASM, dan data bahasa dari
 * cdn.jsdelivr.net. CDN itu sering terblokir/berat bagi ISP Indonesia, jadi
 * di praktik OCR selalu gagal memuat ("tidak mendeteksi") padahal engine dan
 * parser lulus uji. Dengan meng-host sendiri (origin Vercel yang sama), semua
 * berkas diunduh dari madinmu.my.id yang selalu dapat dijangkau pendaftar.
 *
 * Isi /public/ocr (versi terkunci pada tesseract.js 7.0.0):
 *  - worker.min.js                          → workerPath
 *  - core/tesseract-core-*-lstm.wasm.js     → corePath (WASM tertanam base64
 *    di dalam .js — berkas .wasm terpisah tidak diperlukan; tiga varian agar
 *    perangkat lama tanpa SIMD tetap bisa jalan)
 *  - tessdata/eng.traineddata.gz            → langPath (model 4.0.0_best_int)
 *
 * Bila suatu saat menaikkan versi tesseract.js, salin ulang ketiga bagian ini.
 */
const OCR_WORKER_PATH = '/ocr/worker.min.js'
const OCR_CORE_PATH = '/ocr/core'
const OCR_LANG_PATH = '/ocr/tessdata'

type TesseractWorker = {
  recognize: (image: Blob | File | string) => Promise<{ data: { text: string } }>
  terminate: () => Promise<unknown>
}

let workerPromise: Promise<TesseractWorker> | null = null

/** Satu worker Tesseract dipakai ulang antar pembacaan (muat WASM sekali). */
async function sharedWorker(): Promise<TesseractWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js')
      // OEM 1 (LSTM_ONLY) — sama dengan default. 'eng' cukup untuk teks
      // Latin + angka (nama & NIK tidak pakai aksara khusus).
      const worker = await createWorker('eng', 1, {
        workerPath: OCR_WORKER_PATH,
        corePath: OCR_CORE_PATH,
        langPath: OCR_LANG_PATH,
      })
      return worker as unknown as TesseractWorker
    })().catch((error) => {
      workerPromise = null // Boleh dicoba lagi pada pembacaan berikutnya.
      throw error
    })
  }
  return workerPromise
}

/** Baca satu berkas menjadi teks mentah (Tesseract di perangkat). */
async function recognizeFile(file: File): Promise<string> {
  const worker = await sharedWorker()
  const result = await worker.recognize(file)
  return result.data.text ?? ''
}

/**
 * Baca dokumen (KK/akta) dari hingga dua foto pertama dan gabungkan hasil
 * terbaiknya — foto pertama kadang halaman belakang atau buram, foto kedua
 * sering lebih jelas.
 */
export async function readDocumentOnDevice(
  kind: 'kk' | 'akta',
  files: File[],
): Promise<{ fields: OcrFields; pagesUsed: number }> {
  const attempts = files.slice(0, 2)
  let best: { fields: OcrFields; score: number } | null = null

  for (const file of attempts) {
    // Satu foto gagal dibaca (rusak/megabyte besar/worker error) tidak boleh
    // membatalkan halaman lain — lanjut ke berikutnya.
    try {
      const text = await recognizeFile(file)
      const fields = kind === 'kk' ? parseKkText(text) : parseAktaText(text)
      const score = Object.values(fields).filter(Boolean).length
      if (score > 0 && (!best || score > best.score)) {
        best = { fields, score }
      }
      if (best && best.score >= 4) break // Sudah cukup — hemat baterai pendaftar.
    } catch {
      continue
    }
  }

  if (!best) return { fields: {}, pagesUsed: attempts.length }
  return { fields: best.fields, pagesUsed: attempts.length }
}

/** Akhiri worker (dipanggil saat formulir ditutup/kirim agar memori bebas). */
export async function disposeOcrWorker(): Promise<void> {
  if (!workerPromise) return
  const promise = workerPromise
  workerPromise = null
  try {
    const worker = await promise
    await worker.terminate()
  } catch {
    // Worker memang belum sempat jalan — tidak masalah.
  }
}
