/**
 * Ekstraksi kolom formulir dari teks mentah OCR (Tesseract di peramban).
 *
 * Dipakai jalur fallback "Baca Otomatis" ketika layanan vision server tidak
 * tersedia (mis. hosting tanpa akses model vision). Tesseract memberi teks
 * mentah; file ini yang mengubahnya menjadi kolom formulir — semua fungsi
 * murni, tanpa I/O, sehingga mudah diperiksa dan dikoreksi.
 *
 * Prinsip: **terlalu sedikit lebih baik daripada salah**. Bila ragu, kembalikan
 * null — pendaftar menulis sendiri kolom itu, bukan mengoreksi nilai karangan.
 */

export interface OcrFields {
  [key: string]: string | null
}

/* ------------------------------------------------------------------ */
/* Pembersihan umum                                                    */
/* ------------------------------------------------------------------ */

/** Baris teks OCR yang sudah dirapikan (spasi, tanda baca liar). */
function cleanLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/[|]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0)
}

/**
 * Cari label di dalam satu baris dengan menoleransi salah-baca huruf yang
 * lazim pada OCR cetakan Indonesia: I ↔ l ("Ibu" terbaca "lbu", "Istri"
 * terbaca "lstri"). Kedua sisi dinormalkan panjangnya sama, sehingga indeks
 * tetap cocok untuk memotong baris asli.
 */
function tolerantIndexOf(line: string, upperLabel: string): number {
  const normalize = (text: string) =>
    text.toUpperCase().replace(/[İIıLl|]/g, 'I').replace(/\s+/g, ' ')
  return normalize(line).indexOf(normalize(upperLabel))
}

/** Cari baris pertama yang memuat label (tanpa memedulikan kapital/tanda). */
function lineAfterLabel(lines: string[], labels: string[]): string | null {
  for (const label of labels) {
    const upperLabel = label.toUpperCase()
    const index = lines.findIndex((line) => tolerantIndexOf(line, upperLabel) !== -1)
    if (index === -1) continue
    const sameLine = stripLabel(lines[index], upperLabel)
    if (sameLine) return sameLine
    // Nilai sering di baris tersendiri di bawah label (borang berkolom).
    for (let next = index + 1; next < Math.min(index + 3, lines.length); next += 1) {
      if (hasLetters(lines[next])) return lines[next]
    }
  }
  return null
}

/** Buang label beserta pemisahnya dari satu baris ("Nama : Budi" → "Budi"). */
function stripLabel(line: string, upperLabel: string): string | null {
  const index = tolerantIndexOf(line, upperLabel)
  if (index === -1) return null
  const rest = line.slice(index + upperLabel.length).replace(/^[\s:.\-–—]+/, '').trim()
  return rest.length > 0 && hasLetters(rest) ? rest : null
}

function hasLetters(line: string | null): boolean {
  return !!line && /[A-Za-z]{3,}/.test(line) && !/^\d+$/.test(line.trim())
}

/* ------------------------------------------------------------------ */
/* Angka & tanggal                                                     */
/* ------------------------------------------------------------------ */

/** Perbaiki salah-baca angka yang lazim: O→0, I/l→1, S→5, B→8, Z→2. */
function fixDigits(raw: string): string {
  return raw
    .replace(/[OoQq]/g, '0')
    .replace(/[Iil|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .replace(/[Zz]/g, '2')
    .replace(/[Gg]/g, '6')
    .replace(/\D/g, '')
}

/** Semua deret 16 digit (NIK / nomor KK) dalam urutan kemunculan. */
export function extractSixteenDigitNumbers(raw: string): string[] {
  const found: string[] = []
  const pattern = /\d[\d\s.-]{14,30}\d/g
  for (const match of raw.match(pattern) ?? []) {
    const digits = fixDigits(match)
    // Deret panjang bisa menggabungkan dua angka — potong per 16.
    for (let i = 0; i + 16 <= digits.length; i += 16) {
      found.push(digits.slice(i, i + 16))
    }
    if (digits.length < 16 && digits.length >= 12) found.push(digits.padStart(16, '0'))
  }
  return [...new Set(found)]
}

const MONTHS: Record<string, string> = {
  JANUARI: '01', JAN: '01', FEBRUARI: '02', FEB: '02', PEBRUARI: '02',
  MARET: '03', MAR: '03', APRIL: '04', APR: '04', MEI: '05', JUNI: '06',
  JUN: '06', JULI: '07', JUL: '07', AGUSTUS: '08', AGT: '08', AGU: '08',
  SEPTEMBER: '09', SEP: '09', OKTOBER: '10', OKT: '10', NOVEMBER: '11',
  NOV: '11', DESEMBER: '12', DES: '12', JANUARY: '01', FEBRUARY: '02',
  MARCH: '03', MAY: '05', JUNE: '06', JULY: '07', AUGUST: '08',
  DECEMBER: '12',
}

/** Tanggal dari "12-05-2019", "12/05/2019", "12 Mei 2019", "12 05 2019". */
export function extractDate(raw: string): string | null {
  const text = raw.replace(/\s+/g, ' ')

  const monthName = text.match(
    /\b(\d{1,2})\s+([A-Za-z]{3,9})\.?\s+(\d{4})\b/,
  )
  if (monthName) {
    const month = MONTHS[monthName[2].toUpperCase()]
    if (month) {
      const day = monthName[1].padStart(2, '0')
      return `${monthName[3]}-${month}-${day}`
    }
  }

  const numeric = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/)
  if (numeric) {
    const day = numeric[1].padStart(2, '0')
    const month = numeric[2].padStart(2, '0')
    if (Number(month) >= 1 && Number(month) <= 12) return `${numeric[3]}-${month}-${day}`
  }

  const spaced = text.match(/\b(\d{1,2})\s+(\d{1,2})\s+(\d{4})\b/)
  if (spaced) {
    const day = spaced[1].padStart(2, '0')
    const month = spaced[2].padStart(2, '0')
    if (Number(month) >= 1 && Number(month) <= 12) return `${spaced[3]}-${month}-${day}`
  }

  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

  return null
}

/* ------------------------------------------------------------------ */
/* Kartu Keluarga (KK)                                                 */
/* ------------------------------------------------------------------ */

export interface KkFields extends OcrFields {
  nokk: string | null
  address: string | null
  fatherName: string | null
  fatherNik: string | null
  motherName: string | null
  motherNik: string | null
}

/**
 * Baca KK dari teks mentah.
 *
 * Layout KK: nomor kartu tercetak dekat label "No./Nomor KK" di kepala kartu,
 * lalu tabel keanggotaan — kepala keluarga baris pertama, istri di bawahnya;
 * NIK 16 digit berdampingan dengan nama (satu baris atau baris berikut).
 * Alamat diambil dari blok "ALAMAT".
 */
export function parseKkText(raw: string): KkFields {
  const lines = cleanLines(raw)
  const upper = lines.map((line) => line.toUpperCase())

  const numbers = extractSixteenDigitNumbers(raw)

  // Nomor KK: label "No./Nomor KK" — muncul di hampir semua KK nyata dan
  // membedakan nomor kartu dari NIK anggota.
  let nokk: string | null =
    raw.match(/(?:NOMOR|NO\.?)\s*KK?\s*[:.]?\s*(\d{16})/i)?.[1] ?? null
  if (!nokk) {
    const labeledKk = upper.findIndex((line) => /NOMOR\s*KK|NO\.?\s*KK|NOMOR\s*KARTU/.test(line))
    if (labeledKk !== -1) {
      const nearby = [upper[labeledKk], upper[labeledKk + 1] ?? '', upper[labeledKk + 2] ?? ''].join(' ')
      const digitsFromLabel = extractSixteenDigitNumbers(nearby)
      if (digitsFromLabel.length) nokk = digitsFromLabel[0]
    }
  }
  if (!nokk && numbers.length) nokk = numbers[0]

  // Posisi (indeks baris) anggota: kepala keluarga dulu, lalu istri.
  const fatherNameLine = firstLineOf(lines, ['NAMA KEPALA KELUARGA', 'KEPALA KELUARGA'])
  const motherNameLine = firstLineOf(lines, ['NAMA ISTRI', 'ISTRI'])
  const fatherName = plausibleName(fatherNameLine?.value ?? nameAfterNik(lines, 0))
  const motherName = plausibleName(motherNameLine?.value ?? nameAfterNik(lines, 1))

  // Anggota-NIK: angka 16 digit berurutan TANPA nomor kartu, dipasangkan ke
  // nama lewat posisi baris — NIK bisa satu baris dengan nama atau di
  // baris tepat di bawahnya.
  const memberNikEntries = lines
    .map((line, index) => ({ index, numbers: extractSixteenDigitNumbers(line) }))
    .filter((entry) => entry.numbers.some((n) => n !== nokk))
  const memberNumbers = memberNikEntries
    .flatMap((entry) => entry.numbers)
    .filter((n) => n !== nokk)

  const fatherNik =
    firstNumberFrom(lines, memberNumbers, fatherName?.nameLine, nokk) ??
    memberNumbers[0] ??
    null
  const motherNik =
    firstNumberFrom(lines, memberNumbers, motherName?.nameLine, nokk, fatherNik) ??
    memberNumbers.find((n) => n !== fatherNik) ??
    null

  // Alamat: blok ALAMAT — sering multi-baris, gabungkan sampai baris DUSUN/RT.
  let address: string | null = null
  const addrIndex = upper.findIndex((line) => /^ALAMAT\b|:\s*ALAMAT\b/.test(line))
  if (addrIndex !== -1) {
    const first = stripLabel(lines[addrIndex], 'ALAMAT') ?? lines[addrIndex + 1] ?? ''
    const parts = [first]
    for (let next = addrIndex + 1; next < Math.min(addrIndex + 4, lines.length); next += 1) {
      const line = lines[next]
      if (/^(RT|RW|DUSUN|DESA|KELURAHAN|KECAMATAN|KABUPATEN|PROVINSI)\b/i.test(line)) {
        parts.push(line)
      } else if (next > addrIndex && !/^(NAMA|NIK|KEPALA|STATUS|PEKERJAAN)/i.test(line) && parts.length === 1) {
        parts.push(line)
      }
    }
    const joined = parts.map((p) => p.replace(/^ALAMAT\s*:?\s*/i, '').trim()).filter(Boolean).join(', ')
    address = joined.length >= 8 ? joined : null
  }

  return { nokk, address, fatherName, fatherNik, motherName, motherNik }
}

/** Baris pertama yang memuat label — beserta sisa teksnya sebagai nama. */
function firstLineOf(lines: string[], labels: string[]): { value: string; nameLine: number } | null {
  for (const label of labels) {
    const upperLabel = label.toUpperCase()
    const index = lines.findIndex((line) => tolerantIndexOf(line, upperLabel) !== -1)
    if (index === -1) continue
    const sameLine = stripLabel(lines[index], upperLabel)
    if (sameLine && hasLetters(sameLine)) return { value: sameLine, nameLine: index }
    for (let next = index + 1; next < Math.min(index + 3, lines.length); next += 1) {
      if (hasLetters(lines[next])) return { value: lines[next], nameLine: next }
    }
    return { value: '', nameLine: index }
  }
  return null
}

/**
 * NIK untuk satu anggota: angka 16 digit pertama yang muncul pada baris
 * nama tersebut atau sesudahnya (kecuali nomor kartu dan yang sudah dipakai
 * anggota lain) — layout NIK-di-samping-nama maupun NIK-di-bawah-nama.
 */
function firstNumberFrom(
  lines: string[],
  candidates: string[],
  nameLine: number | undefined,
  nokk: string | null,
  exclude?: string | null,
): string | null {
  const usable = (n: string) => n !== nokk && (!exclude || n !== exclude)
  if (nameLine !== undefined) {
    for (let index = nameLine; index < lines.length && index <= nameLine + 2; index += 1) {
      const found = extractSixteenDigitNumbers(lines[index]).find(usable)
      if (found) return found
    }
  }
  return candidates.find(usable) ?? null
}

/** Nama wajar: huruf ≥3, bukan angka, bukan label borang. */
function plausibleName(raw: string | null | undefined): string | null {
  if (!raw) return null
  const name = raw
    .replace(/^(NAMA|NAMA LENGKAP|KEPALA KELUARGA|NAMA KEPALA KELUARGA|ISTRI|NAMA ISTRI)\s*:?\s*/i, '')
    .replace(/[^A-Za-z' .,\u2019-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (name.replace(/[^A-Za-z]/g, '').length < 3) return null
  // Buang sisa label yang menempel ("Nama Budi" → "Budi").
  const stripped = name.replace(/^(NAMA|LENGKAP|KEPALA|KELUARGA|ISTRI)\b\s*/ig, '').trim()
  return stripped.length >= 3 ? stripped : null
}

/** Nama pada baris setelah NIK ke-n (urutan baris tabel keanggotaan). */
function nameAfterNik(lines: string[], nikIndex: number): string | null {
  let seen = 0
  for (const line of lines) {
    if (/\d{6,}/.test(line.replace(/\D/g, '')) && line.replace(/\D/g, '').length >= 12) {
      if (seen === nikIndex) {
        // Nama bisa dalam baris yang sama (setelah NIK) atau baris berikut.
        const sameLine = line.replace(/[\d\s.\-]+/g, ' ').replace(/\s+/g, ' ').trim()
        if (hasLetters(sameLine)) return sameLine
        const index = lines.indexOf(line)
        return lines[index + 1] ?? null
      }
      seen += 1
    }
  }
  return null
}

/* ------------------------------------------------------------------ */
/* Akta Kelahiran                                                      */
/* ------------------------------------------------------------------ */

export interface AktaFields extends OcrFields {
  name: string | null
  birthPlace: string | null
  birthDate: string | null
  gender: string | null
  fatherName: string | null
  motherName: string | null
}

export function parseAktaText(raw: string): AktaFields {
  const lines = cleanLines(raw)

  const name = plausibleName(
    lineAfterLabel(lines, ['NAMA LENGKAP', 'NAMA ANAK', 'NAMA BAYI', 'NAMA']) ?? null,
  )
  const birthPlace = rawPlace(lineAfterLabel(lines, ['TEMPAT LAHIR', 'TEMPAT KELAHIRAN', 'TEMPAT']))
  const birthDate = extractDate(raw)

  const upper = raw.toUpperCase()
  let gender: string | null = null
  if (/\bLAKI[-\s]?LAKI\b|\bLAKI\b/.test(upper)) gender = 'laki-laki'
  else if (/\bPEREMPUAN\b|\bWANITA\b/.test(upper)) gender = 'perempuan'

  const fatherName = plausibleName(lineAfterLabel(lines, ['NAMA AYAH', 'AYAH', 'Nama Bapak']))
  const motherName = plausibleName(lineAfterLabel(lines, ['NAMA IBU', 'IBU', 'Nama Ibu Kandung', 'IBU KANDUNG']))

  return { name, birthPlace, birthDate, gender, fatherName, motherName }
}

/** Tempat lahir: buang label & tanggal yang menempel. */
function rawPlace(raw: string | null | undefined): string | null {
  if (!raw) return null
  const place = raw
    .replace(/^TEMPAT\s*(LAHIR|KELAHIRAN)?\s*:?\s*/i, '')
    .replace(/\b\d{1,2}[-/\s.]\d{1,2}[-/\s.]\d{4}\b/g, '')
    .replace(/\b\d{4}\b/g, '')
    .replace(/[^\w\s'.,-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return place.length >= 3 ? place : null
}
