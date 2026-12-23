'use client'

import { useState, useEffect } from 'react'
import { Bell, BellOff, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import {
  getNotifPermission,
  requestNotifPermission,
  isNotifDismissed,
  dismissNotifPrompt,
  type NotifPermission,
} from '@/lib/notification'
import {
  isFirebaseConfigured,
  requestFcmToken,
  onForegroundMessage,
} from '@/lib/firebase-client'
import { isWithinQuietHours, loadNotifPrefs } from '@/lib/notification-prefs'

/**
 * Floating notification permission prompt.
 * Shows a small bell button in the bottom-right corner.
 * When clicked, asks browser for notification permission.
 *
 * If Firebase env vars are set: uses FCM (more reliable, supports iOS Safari,
 * background delivery even when browser is closed).
 * Falls back to VAPID web-push if Firebase not configured.
 *
 * Once granted, hides itself and the polling hook takes over.
 */
export function NotificationPermission() {
  const [permission, setPermission] = useState<NotifPermission>('default')
  const [dismissed, setDismissed] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)
  const [requesting, setRequesting] = useState(false)

  // Detect which notification system is active
  const fcmEnabled = isFirebaseConfigured()

  // Sync state on mount + when window refocuses (user may change permission in browser settings)
  useEffect(() => {
    const sync = () => {
      setPermission(getNotifPermission())
      setDismissed(isNotifDismissed())
    }
    sync()
    window.addEventListener('focus', sync)
    return () => window.removeEventListener('focus', sync)
  }, [])

  // Show floating prompt after 15s delay — don't annoy user immediately.
  // 15s gives user time to read hero + scroll a bit before being asked.
  // Previous 3s was too aggressive (popup appeared before user finished reading hero).
  useEffect(() => {
    if (permission === 'granted' || permission === 'unsupported') return
    if (dismissed) return
    const timer = setTimeout(() => setShowPrompt(true), 15000)
    return () => clearTimeout(timer)
  }, [permission, dismissed])

  // Listen for foreground messages if FCM is enabled & permission granted
  useEffect(() => {
    if (permission !== 'granted' || !fcmEnabled) return

    let unsub: (() => void) | null = null
    onForegroundMessage((payload) => {
      console.info('[FCM] Foreground message:', payload)
      // Jam tenang: heningkan toast foreground saat berada di dalam jendela jam
      // tenang (lihat catatan coverage di src/lib/notification-prefs.ts).
      if (isWithinQuietHours(loadNotifPrefs())) {
        console.info('[FCM] Foreground toast diheningkan (jam tenang aktif)')
        return
      }
      // Show in-app toast (since browser notification might be missed in foreground)
      const title = payload.notification?.title || 'Update Baru'
      const body = payload.notification?.body || ''
      toast(title, {
        description: body,
        icon: <Bell className="h-4 w-4 text-[#cca72f]" />,
        duration: 8000,
      })
    }).then((u) => {
      unsub = u
    })

    return () => {
      if (unsub) unsub()
    }
  }, [permission, fcmEnabled])

  const handleEnable = async () => {
    setRequesting(true)

    // Step 1: Request browser notification permission
    // Wrap in try-catch karena browser bisa throw error jika ada overlay
    // dari app lain (Facebook Messenger bubble, aksesibilitas overlay, dll).
    // Error: "Situs ini tidak dapat meminta izin Anda" — browser blocks
    // permission request when another app overlay is active.
    let result: NotifPermission
    try {
      result = await requestNotifPermission()
    } catch {
      // Browser threw error (overlay blocking, etc.)
      toast.error('Tidak dapat meminta izin notifikasi', {
        description: 'Tutup balon/overlay aplikasi lain di layar Anda, lalu coba lagi. Atau aktifkan manual via pengaturan browser → Situs → Notifikasi → Izinkan.',
        duration: 8000,
      })
      setRequesting(false)
      return
    }
    setPermission(result)

    if (result === 'granted') {
      // Step 2: Register for push notifications
      // Try FCM first (if configured), fall back to VAPID web-push
      if (fcmEnabled) {
        toast.info('Mendaftarkan ke Firebase Cloud Messaging...', {
          description: 'Notifikasi akan aktif bahkan saat browser ditutup.',
        })
        try {
          const fcmToken = await requestFcmToken()

          if (fcmToken) {
            toast.success('Notifikasi berhasil diaktifkan!', {
              description: 'Anda akan mendapat notifikasi bahkan saat browser ditutup.',
              duration: 5000,
            })
            // Show a test notification (sengaja TIDAK diheningkan jam tenang —
            // ini konfirmasi langsung atas aksi user, bukan notifikasi masuk)
            import('@/lib/notification').then(({ showNotification }) => {
              showNotification({
                title: 'Notifikasi Aktif',
                body: 'Anda akan menerima update terbaru dari MDTA Miftahul Ulum 01.',
                tag: 'mdta-test',
              })
            })
          } else {
            // FCM token gagal — fall back ke VAPID
            toast.info('Mencoba metode alternatif...', {
              description: 'Firebase tidak tersedia, mencoba Web Push.',
            })
            import('@/lib/notification').then(({ subscribeToPushNotifications }) => {
              subscribeToPushNotifications().then((ok) => {
                if (ok) {
                  toast.success('Notifikasi diaktifkan via Web Push!')
                } else {
                  // Push gagal tapi izin notifikasi tetap aktif.
                  // User tetap dapat notifikasi saat website dibuka (foreground).
                  toast.warning('Notifikasi aktif (hanya saat situs dibuka)', {
                    description: 'Push notifikasi latar belakang tidak tersedia di browser ini. Anda tetap akan mendapat notifikasi saat website dibuka.',
                    duration: 6000,
                  })
                }
              })
            })
          }
        } catch {
          // FCM registration error (service worker, network, dll)
          toast.warning('Notifikasi aktif (hanya saat situs dibuka)', {
            description: 'Push notifikasi latar belakang gagal. Anda tetap akan mendapat notifikasi saat website dibuka.',
            duration: 6000,
          })
        }
      } else {
        // Firebase not configured — use VAPID only
        toast.success('Notifikasi diaktifkan!', {
          description: 'Anda akan mendapat notifikasi saat admin memperbarui konten.',
        })
        import('@/lib/notification').then(({ subscribeToPushNotifications }) => {
          subscribeToPushNotifications().catch(() => {})
        })
      }

      setShowPrompt(false)
    } else if (result === 'denied') {
      toast.error('Notifikasi diblokir', {
        description: 'Anda dapat mengaktifkannya kembali nanti melalui pengaturan browser → Situs → Notifikasi → Izinkan.',
        duration: 6000,
      })
      setShowPrompt(false)
    } else {
      // result === 'default' — user dismissed the browser prompt without choosing
      toast.info('Izin notifikasi ditutup', {
        description: 'Anda bisa mengaktifkan notifikasi nanti dengan klik ikon lonceng.',
      })
    }

    setRequesting(false)
  }

  const handleDismiss = () => {
    dismissNotifPrompt()
    setDismissed(true)
    setShowPrompt(false)
  }

  // Don't render anything if permission already granted or unsupported
  if (permission === 'granted' || permission === 'unsupported') {
    return null
  }

  // Don't render if dismissed (but still allow re-showing via bell icon click)
  return (
    <>
      {/* Floating bell button — uses .fab-bell class for coordinated positioning
          with the WhatsApp button (.fab-wa). 12px gap maintained between them. */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 2, type: 'spring', stiffness: 200, damping: 15 }}
        onClick={() => setShowPrompt(true)}
        className="fab-bell w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-[#003527] text-white shadow-lg hover:bg-[#003527] hover:scale-110 transition-all flex items-center justify-center"
        aria-label="Aktifkan notifikasi"
        title="Aktifkan notifikasi"
      >
        <Bell className="h-5 w-5" />
        {/* Pulse ring */}
        <span className="absolute inset-0 rounded-full bg-[#064e3b]/80 animate-ping opacity-30" />
        {/* FCM badge (subtle indicator that Firebase is active) */}
        {fcmEnabled && (
          <span
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#cca72f] border border-white"
            title="Firebase Cloud Messaging aktif"
          />
        )}
      </motion.button>

      {/* Permission prompt card — uses .fab-bell-prompt for coordinated positioning
          (sits above bell button, never covers WhatsApp button) */}
      <AnimatePresence>
        {showPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fab-bell-prompt w-[calc(100vw-2rem)] sm:w-80 bg-[#ffffff] rounded-2xl shadow-2xl border border-[#e4e2de] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#003527] to-[#064e3b] p-4 text-white relative">
              <button
                onClick={handleDismiss}
                className="absolute top-2 right-2 text-white/70 hover:text-white"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 mb-1">
                <Bell className="h-5 w-5 text-[#cca72f]" />
                <h3 className="font-bold text-sm">Aktifkan Notifikasi</h3>
              </div>
              <p className="text-xs text-[#b0f0d6]/90">
                Dapatkan pemberitahuan instan saat ada berita, pengumuman, atau kegiatan baru.
              </p>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3">
              <ul className="space-y-2 text-xs text-[#404944]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#064e3b] mt-0.5 shrink-0" />
                  <span>Berita &amp; pengumuman terbaru</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#064e3b] mt-0.5 shrink-0" />
                  <span>Kegiatan &amp; event madrasah</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#064e3b] mt-0.5 shrink-0" />
                  <span>Prestasi santri &amp; galeri foto</span>
                </li>
                {fcmEnabled && (
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#cca72f] mt-0.5 shrink-0" />
                    <span className="text-[#895033]">
                      <strong>Firebase Cloud Messaging aktif</strong> — notifikasi tetap masuk bahkan saat browser ditutup
                    </span>
                  </li>
                )}
              </ul>

              {permission === 'denied' && (
                <div className="flex flex-col gap-2 bg-[#cca72f]/8 border border-[#cca72f]/25 rounded-lg p-3 text-xs text-[#895033]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold mb-1">Notifikasi diblokir browser</p>
                      <p className="text-[#404944] leading-relaxed">
                        Untuk mengaktifkan:
                      </p>
                      <ol className="list-decimal pl-4 mt-1 space-y-0.5 text-[#404944]">
                        <li>Buka pengaturan browser</li>
                        <li>Cari "madinmu.my.id"</li>
                        <li>Notifikasi → Izinkan</li>
                      </ol>
                      <p className="mt-1 text-[#404944]">
                        Atau klik ikon 🔒 di address bar → Notifikasi → Izinkan.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleEnable}
                  disabled={requesting || permission === 'denied'}
                  className="flex-1 bg-[#003527] hover:bg-[#003527] text-white text-sm min-h-[44px]"
                  size="sm"
                >
                  {requesting ? (
                    <>
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span className="ml-2">Memproses...</span>
                    </>
                  ) : permission === 'denied' ? (
                    <>
                      <BellOff className="h-4 w-4 mr-1" />
                      Diblokir
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4 mr-1" />
                      Aktifkan
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleDismiss}
                  variant="outline"
                  size="sm"
                  className="text-[#404944] min-h-[44px]"
                >
                  Nanti
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
