/**
 * Estimasi waktu baca untuk artikel Bahasa Indonesia.
 *
 * Rata-rata kecepatan baca dewasa: 200 kata/menit (referensi umum).
 * Dipakai di BeritaSection & DakwahSection dialog untuk menampilkan
 * perkiraan "X menit baca" di sebelah tanggal/kategori.
 */
const WORDS_PER_MINUTE = 200

/**
 * Hitung estimasi menit baca dari konten artikel.
 *
 * Menerima plain text, markdown, maupun HTML (tag akan dibersihkan).
 * Selalu mengembalikan minimal 1 (tidak pernah 0/negatif).
 */
export function readingTime(htmlOrText: string): number {
  if (!htmlOrText) return 1
  // Strip HTML tags, decode entities, collapse whitespace.
  const text = htmlOrText
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return 1
  const words = text.split(' ').length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

/**
 * Format durasi baca menjadi label Bahasa Indonesia yang ramah UI.
 * Contoh: `3 menit baca`, `< 1 menit baca`.
 */
export function formatReadingTime(minutes: number): string {
  if (minutes < 1) return '< 1 menit baca'
  return `${minutes} menit baca`
}
