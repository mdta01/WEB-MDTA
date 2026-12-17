// Hijri calendar utilities — Kemenag-accurate calculation + Islamic holidays list
//
// Architecture:
// 1. KEMENAG TABLE (primary): official Indonesian month-start dates for 1446–1448 H,
//    sourced from Kemenag/Sidang Isbat announcements. Exact match with the printed
//    Kemenag calendar (the authority for madrasah sites) — ±0 days.
// 2. TABULAR FALLBACK: classic Kuwaiti algorithm for years outside the table range.
//
// All conversions operate on the CIVIL day (local Y/M/D), not UTC epoch math.
// This fixes the bug where hijri dates shifted a day behind between 00:00–07:00 WIB.

// Hijri month names (Indonesian)
export const hijriMonthNames = [
  'Muharram', 'Safar', "Rabi'ul Awal", "Rabi'ul Akhir",
  'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban",
  'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah',
]

// Masehi month names (Indonesian)
export const masehiMonthNames = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

// Weekday names (Indonesian) — Sunday-first to match Date.getDay()
export const weekdayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
export const weekdayNamesFull = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export interface HijriDate {
  day: number
  month: number // 1-12
  year: number
}

// ---------------------------------------------------------------------------
// Low-level Julian Day Number utilities (timezone-safe civil-day math)
// ---------------------------------------------------------------------------

/** Julian Day Number (integer, noon-based) for a civil Gregorian date. */
function civilToJdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12)
  const y2 = y + 4800 - a
  const m2 = m + 12 * a - 3
  return (
    d +
    Math.floor((153 * m2 + 2) / 5) +
    365 * y2 +
    Math.floor(y2 / 4) -
    Math.floor(y2 / 100) +
    Math.floor(y2 / 400) -
    32045
  )
}

/** Inverse of civilToJdn — civil Gregorian Y/M/D from a Julian Day Number. */
function jdnToCivil(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  const c = a - Math.floor((146097 * b) / 4)
  const d = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * d) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  return {
    day: e - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: 100 * b + d - 4800 + Math.floor(m / 10),
  }
}

/** Parse 'YYYY-MM-DD' into a JDN (no Date object, no timezone involved). */
function isoToJdn(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return civilToJdn(y, m, d)
}

// ---------------------------------------------------------------------------
// Kemenag official month-start table (1446–1448 H)
// Sources: Kemenag Sidang Isbat announcements, Setneg, official holiday anchors
// (Isra Mikraj, Maulid, Nuzulul Quran, Idul Fitri/Adha via SKB 3 Menteri).
// 1448 H Ramadhan onward = Kemenag hisab calendar (pre-isbat official values).
// ---------------------------------------------------------------------------

/** Start date of each hijri month, index 0 = Muharram … index 11 = Dzulhijjah. */
const KEMENAG_MONTH_STARTS: Record<number, string[]> = {
  // 1 Muharram 1446 = 7 Juli 2024 (Kemenag) … 1 Muharram 1447 = 27 Juni 2025
  1446: [
    '2024-07-07', '2024-08-06', '2024-09-05', '2024-10-04',
    '2024-11-03', '2024-12-03', '2025-01-01', '2025-01-31',
    '2025-03-01', '2025-03-31', '2025-04-29', '2025-05-28',
  ],
  // 1 Muharram 1447 = 27 Juni 2025 … 1 Muharram 1448 = 16 Juni 2026
  1447: [
    '2025-06-27', '2025-07-26', '2025-08-25', '2025-09-23',
    '2025-10-23', '2025-11-22', '2025-12-21', '2026-01-20',
    '2026-02-19', '2026-03-21', '2026-04-19', '2026-05-18',
  ],
  // 1 Muharram 1448 = 16 Juni 2026 … 1 Muharram 1449 = 6 Juni 2027 (Kemenag kalender)
  1448: [
    '2026-06-16', '2026-07-16', '2026-08-14', '2026-09-13',
    '2026-10-12', '2026-11-11', '2026-12-10', '2027-01-09',
    '2027-02-08', '2027-03-10', '2027-04-08', '2027-05-08',
  ],
}

/** 1 Muharram of the FOLLOWING hijri year (needed for Dzulhijjah month length). */
const KEMENAG_YEAR_ENDS: Record<number, string> = {
  1446: '2025-06-27',
  1447: '2026-06-16',
  1448: '2027-06-06',
}

/**
 * 13 JDNs for a hijri year: index 0–11 = month starts, index 12 = next Muharram.
 * Returns null for years outside the Kemenag table.
 */
function kemenagYearJdns(hijriYear: number): number[] | null {
  const starts = KEMENAG_MONTH_STARTS[hijriYear]
  if (!starts) return null
  const jdns = starts.map(isoToJdn)
  const end = KEMENAG_YEAR_ENDS[hijriYear]
  jdns.push(end ? isoToJdn(end) : jdns[11] + tabularMonthLength(hijriYear, 12))
  return jdns
}

// ---------------------------------------------------------------------------
// Tabular (Kuwaiti) algorithm — fallback outside the Kemenag table range
// ---------------------------------------------------------------------------

function tabularGregorianToHijri(jdn: number): HijriDate {
  const l0 = jdn - 1948440 + 10632
  const n = Math.floor((l0 - 1) / 10631)
  let l = l0 - 10631 * n + 354
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238)
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29
  const month = Math.floor((24 * l) / 709)
  const day = l - Math.floor((709 * month) / 24)
  const year = 30 * n + j - 30
  return { day, month, year }
}

function tabularHijriToJdn(year: number, month: number, day: number): number {
  return (
    Math.floor((11 * year + 3) / 30) +
    354 * year +
    30 * month -
    Math.floor((month - 1) / 2) +
    day +
    1948440 -
    385
  )
}

function tabularMonthLength(year: number, month: number): number {
  // Standard alternating pattern: odd months = 30, even months = 29
  // Last month (Dzulhijjah) is 30 in tabular leap years, 29 otherwise
  if (month === 12) {
    const leapYears = [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29]
    return leapYears.includes(((year % 30) + 30) % 30) ? 30 : 29
  }
  return month % 2 === 1 ? 30 : 29
}

// ---------------------------------------------------------------------------
// Public API (signatures unchanged from the previous version)
// ---------------------------------------------------------------------------

/**
 * Convert Gregorian date to Hijri (Islamic) date.
 * Uses the official Kemenag calendar for 1446–1448 H (exact for Indonesia);
 * falls back to the Kuwaiti algorithm outside that range.
 * Operates on the local civil day — immune to time-of-day / timezone shifts.
 */
export function gregorianToHijri(date: Date): HijriDate {
  const jdn = civilToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate())

  // 1) Kemenag table lookup (1446–1448 H)
  for (let hy = 1446; hy <= 1448; hy++) {
    const jdns = kemenagYearJdns(hy)
    if (!jdns) continue
    if (jdn < jdns[0] || jdn >= jdns[12]) continue
    for (let i = 11; i >= 0; i--) {
      if (jdn >= jdns[i]) {
        return { day: jdn - jdns[i] + 1, month: i + 1, year: hy }
      }
    }
  }

  // 2) Fallback: tabular (Kuwaiti) algorithm on civil-day JDN
  return tabularGregorianToHijri(jdn)
}

/**
 * Convert Hijri date to Gregorian date.
 * Uses the Kemenag table when the year is covered; otherwise the tabular
 * algorithm. Always returns a local-midnight Date (civil day) — safe for
 * getDay()/getDate() comparisons in any timezone.
 */
export function hijriToGregorian(h: HijriDate): Date {
  const jdns = kemenagYearJdns(h.year)
  if (jdns && h.month >= 1 && h.month <= 12) {
    const monthLen = jdns[h.month] - jdns[h.month - 1]
    if (h.day >= 1 && h.day <= monthLen) {
      const civil = jdnToCivil(jdns[h.month - 1] + (h.day - 1))
      return new Date(civil.year, civil.month - 1, civil.day)
    }
  }
  const civil = jdnToCivil(tabularHijriToJdn(h.year, h.month, h.day))
  return new Date(civil.year, civil.month - 1, civil.day)
}

/**
 * Get number of days in a Hijri month.
 * Derived from month-start differences (exact for Kemenag years 1446–1448 H),
 * tabular rule otherwise.
 */
export function getHijriMonthLength(year: number, month: number): number {
  const jdns = kemenagYearJdns(year)
  if (jdns && month >= 1 && month <= 12) {
    return jdns[month] - jdns[month - 1]
  }
  return tabularMonthLength(year, month)
}

// Islamic holidays — fixed by Hijri month/day (work for any year)
export interface IslamicHoliday {
  day: number
  month: number // 1-12
  name: string
  emoji: string
}

export const islamicHolidays: IslamicHoliday[] = [
  { day: 1, month: 1, name: 'Tahun Baru Hijriyah', emoji: '🌙' },
  { day: 10, month: 1, name: 'Hari Asyura', emoji: '🕯️' },
  { day: 12, month: 3, name: 'Maulid Nabi Muhammad ﷺ', emoji: '🕌' },
  { day: 27, month: 7, name: "Isra Mi'raj Nabi ﷺ", emoji: '✨' },
  { day: 15, month: 8, name: "Nisfu Sya'ban", emoji: '🌟' },
  { day: 1, month: 9, name: 'Awal Ramadhan', emoji: '🌙' },
  { day: 27, month: 9, name: 'Lailatul Qadr (perkiraan)', emoji: '🤲' },
  { day: 1, month: 10, name: 'Idul Fitri', emoji: '🎉' },
  { day: 2, month: 10, name: 'Hari Raya Idul Fitri', emoji: '🎉' },
  { day: 9, month: 12, name: 'Hari Arafah', emoji: '🕋' },
  { day: 10, month: 12, name: 'Idul Adha', emoji: '🐑' },
  { day: 11, month: 12, name: 'Hari Raya Idul Adha', emoji: '🐑' },
  { day: 12, month: 12, name: 'Hari Raya Idul Adha', emoji: '🐑' },
  { day: 13, month: 12, name: 'Hari Tasyrik', emoji: '🐑' },
]

// Indonesian national holidays — fixed by Masehi month/day
export interface MasehiHoliday {
  day: number
  month: number
  name: string
  emoji: string
}

export const masehiHolidays: MasehiHoliday[] = [
  { day: 1, month: 1, name: 'Tahun Baru Masehi', emoji: '🎊' },
  { day: 1, month: 5, name: 'Hari Buruh Internasional', emoji: '👷' },
  { day: 1, month: 6, name: 'Hari Lahir Pancasila', emoji: '🇮🇩' },
  { day: 17, month: 8, name: 'Hari Kemerdekaan RI', emoji: '🇮🇩' },
  { day: 2, month: 10, name: 'Hari Batik Nasional', emoji: '🎨' },
  { day: 28, month: 10, name: 'Hari Sumpah Pemuda', emoji: '🇮🇩' },
  { day: 10, month: 11, name: 'Hari Pahlawan', emoji: '🎖️' },
  { day: 25, month: 12, name: 'Hari Natal', emoji: '🎄' },
]

/**
 * Get Islamic holidays for a given Hijri year.
 * Returns sorted by Gregorian date.
 */
export function getIslamicHolidaysForYear(hijriYear: number): Array<IslamicHoliday & { gregorian: Date }> {
  return islamicHolidays
    .map((h) => ({
      ...h,
      gregorian: hijriToGregorian({ day: h.day, month: h.month, year: hijriYear }),
    }))
    .sort((a, b) => a.gregorian.getTime() - b.gregorian.getTime())
}

/**
 * Get all Islamic holidays in a given Gregorian month.
 * Checks each day of the month for Islamic holidays.
 */
export function getIslamicHolidaysInMonth(year: number, month: number): Array<{
  day: number
  name: string
  emoji: string
}> {
  const result: Array<{ day: number; name: string; emoji: string }> = []
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const hijri = gregorianToHijri(date)
    const holiday = islamicHolidays.find(
      (h) => h.day === hijri.day && h.month === hijri.month
    )
    if (holiday) {
      result.push({ day, name: holiday.name, emoji: holiday.emoji })
    }
  }
  return result
}

/**
 * Get Masehi (national) holidays in a given Gregorian month.
 */
export function getMasehiHolidaysInMonth(year: number, month: number): Array<{
  day: number
  name: string
  emoji: string
}> {
  return masehiHolidays
    .filter((h) => h.month === month + 1)
    .map((h) => ({ day: h.day, name: h.name, emoji: h.emoji }))
}

/**
 * Get Hijri date info for a Gregorian date.
 */
export function getHijriInfo(date: Date): HijriDate & { monthName: string; fullString: string } {
  const h = gregorianToHijri(date)
  const monthName = hijriMonthNames[h.month - 1] || 'Muharram'
  return {
    ...h,
    monthName,
    fullString: `${h.day} ${monthName} ${h.year} H`,
  }
}
