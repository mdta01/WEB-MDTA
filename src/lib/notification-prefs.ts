// Preferensi notifikasi lokal (jam tenang / quiet hours) — disimpan di localStorage.
//
// Coverage jam tenang (jalur yang dicek):
// 1. Notifikasi polling foreground (useNotificationPolling → showNotification):
//    dicek di NotificationManager.tsx — komponen polling TIDAK dipasang selama
//    jam tenang, sehingga notifikasi browser tidak muncul. Update yang masuk
//    selama jam tenang tetap tercatat sebagai "belum dilihat" dan akan
//    diantarkan SATU kali saat jam tenang berakhir (ditunda, tidak dibuang).
// 2. Toast pesan FCM foreground (onForegroundMessage di NotificationPermission.tsx):
//    dicek langsung sebelum toast ditampilkan — diheningkan saat jam tenang.
// 3. TIDAK tercakup: push latar belakang via /firebase-messaging-sw.js (notifikasi
//    saat browser/tab ditutup). Service worker berjalan di context terpisah tanpa
//    akses ke localStorage halaman ini. Teks bantuan di UI mencerminkan batasan
//    ini ("notifikasi di layar").
//
// Default: quietEnabled = false — tidak ada perubahan perilaku sampai user
// mengaktifkan jam tenang lewat pengaturan.

export type NotifPrefs = {
  quietEnabled: boolean
  /** Awal jam tenang, format "HH:mm" 24 jam. Contoh: "21:00" */
  start: string
  /** Akhir jam tenang, format "HH:mm" 24 jam. Contoh: "06:00" */
  end: string
}

/** Default OFF — perilaku notifikasi tidak berubah sampai user opt-in. */
export const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  quietEnabled: false,
  start: '21:00',
  end: '06:00',
}

export const STORAGE_KEY = 'simadin_notif_prefs_v1'

/** Format "HH:mm" 24 jam yang valid (00:00 – 23:59). */
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** Validasi nilai jam "HH:mm" (dipakai juga oleh form pengaturan). */
export function isValidTimeValue(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value)
}

/** Gabungkan data mentah dengan default; buang field yang tidak valid. */
function sanitizePrefs(raw: unknown): NotifPrefs {
  const defaults = { ...DEFAULT_NOTIF_PREFS }
  if (!raw || typeof raw !== 'object') return defaults
  const obj = raw as Partial<Record<keyof NotifPrefs, unknown>>
  return {
    quietEnabled:
      typeof obj.quietEnabled === 'boolean' ? obj.quietEnabled : defaults.quietEnabled,
    start: isValidTimeValue(obj.start) ? obj.start : defaults.start,
    end: isValidTimeValue(obj.end) ? obj.end : defaults.end,
  }
}

/**
 * Muat preferensi dari localStorage.
 * SSR-safe: kembalikan default saat window tidak ada (render server).
 * JSON rusak / format tidak valid → kembali ke default (tidak pernah throw).
 */
export function loadNotifPrefs(): NotifPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_NOTIF_PREFS }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_NOTIF_PREFS }
    return sanitizePrefs(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_NOTIF_PREFS }
  }
}

/**
 * Simpan preferensi ke localStorage (di-sanitasi dulu, tidak pernah throw
 * meski localStorage penuh/diblokir mode privat).
 */
export function saveNotifPrefs(prefs: NotifPrefs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizePrefs(prefs)))
  } catch {
    // Abaikan — kegagalan penyimpanan tidak boleh merusak UI.
  }
}

/**
 * Cek apakah `now` berada di dalam jam tenang.
 * - quietEnabled false → selalu false (default: tidak ada perubahan perilaku).
 * - Jendela melewati tengah malam didukung: 21:00 → 06:00 berarti tenang dari
 *   21:00 sampai sebelum 06:00 (jam berakhir eksklusif).
 * - Jendela dalam hari yang sama didukung: 13:00 → 15:00.
 * - start === end → dianggap nol panjang → TIDAK pernah tenang.
 */
export function isWithinQuietHours(prefs: NotifPrefs, now: Date = new Date()): boolean {
  if (!prefs || !prefs.quietEnabled) return false
  if (!isValidTimeValue(prefs.start) || !isValidTimeValue(prefs.end)) return false
  if (prefs.start === prefs.end) return false

  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  const current = now.getHours() * 60 + now.getMinutes()
  const start = toMinutes(prefs.start)
  const end = toMinutes(prefs.end)

  if (start < end) {
    // Jendela dalam hari yang sama, mis. 13:00 → 15:00.
    return current >= start && current < end
  }
  // Jendela melewati tengah malam, mis. 21:00 → 06:00.
  return current >= start || current < end
}
