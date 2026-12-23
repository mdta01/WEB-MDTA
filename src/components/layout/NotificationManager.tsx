'use client'

import { NotificationPermission } from '@/components/layout/NotificationPermission'
import { useNotificationPolling } from '@/hooks/useNotificationPolling'
import { useEffect, useState } from 'react'
import { Settings2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { getNotifPermission, ensurePushSubscription } from '@/lib/notification'
import { isFirebaseConfigured, requestFcmToken } from '@/lib/firebase-client'
import {
  DEFAULT_NOTIF_PREFS,
  isWithinQuietHours,
  isValidTimeValue,
  loadNotifPrefs,
  saveNotifPrefs,
  type NotifPrefs,
} from '@/lib/notification-prefs'

/**
 * Manages browser notification lifecycle:
 * 1. Renders the permission prompt (floating bell button)
 * 2. Activates polling hook once permission is granted — but ONLY outside
 *    quiet hours (jam tenang). See quiet-hours coverage notes below.
 * 3. On mount: if permission already granted, ensure FCM subscription is active
 *    (this auto-migrates legacy VAPID subscribers to FCM for faster delivery)
 * 4. Renders the notification settings entry point (gear FAB + dialog) once
 *    permission is granted — the pre-grant bell lives in NotificationPermission
 *    and disappears after granting, so the gear takes over its FAB slot.
 *
 * Mounted in root layout so it runs on every page.
 *
 * ——— Coverage jam tenang (quiet hours) ———
 * Jalur yang dicek (foreground only):
 * 1. Polling notification (useNotificationPolling → showNotification): dicek
 *    DI SINI via NotificationPollingGate — selama jam tenang komponen polling
 *    tidak dipasang, jadi tidak ada notifikasi browser. Update yang terlewat
 *    diantarkan satu kali saat jam tenang berakhir (ditunda, bukan dibuang).
 * 2. FCM foreground toast (onForegroundMessage): dicek di NotificationPermission.tsx
 *    sebelum toast ditampilkan.
 * TIDAK tercakup: push latar belakang via /firebase-messaging-sw.js (saat browser
 * ditutup) — service worker tidak punya akses ke localStorage halaman ini.
 */

/**
 * Wrapper kecil agar hook polling bisa dipasang/hapus secara kondisional:
 * selama jam tenang komponen ini tidak dirender → tidak ada notifikasi polling.
 */
function NotificationPollingGate() {
  // Poll for updates (hook internally checks permission; no-op if not granted)
  useNotificationPolling()
  return null
}

export function NotificationManager() {
  // — Jam tenang & izin notifikasi (client-only, sinkron post-mount agar
  //   tidak ada hydration mismatch: server & render pertama klien sama-sama false)
  const [quietActive, setQuietActive] = useState(false)
  const [notifGranted, setNotifGranted] = useState(false)

  // — Dialog pengaturan
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [draft, setDraft] = useState<NotifPrefs>(DEFAULT_NOTIF_PREFS)

  useEffect(() => {
    // Re-evaluasi berkala: tidak ada event native untuk perubahan
    // Notification.permission, dan batas jam tenang bisa terlewati di tengah
    // sesi (mis. 21:00). setState dengan nilai sama tidak memicu re-render.
    const sync = () => {
      setQuietActive(isWithinQuietHours(loadNotifPrefs()))
      setNotifGranted(getNotifPermission() === 'granted')
    }
    sync()
    const interval = setInterval(sync, 15_000)
    // Sinkron juga saat window kembali fokus (izin bisa diubah di settings browser)
    window.addEventListener('focus', sync)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', sync)
    }
  }, [])

  useEffect(() => {
    if (getNotifPermission() !== 'granted') return

    // If Firebase is configured, prefer FCM (faster, more reliable).
    // This auto-migrates legacy VAPID subscribers to FCM the next time they
    // visit the site. FCM token registration also unsubscribes the legacy
    // VAPID subscription (to prevent duplicate notifications).
    if (isFirebaseConfigured()) {
      requestFcmToken()
        .then((token) => {
          if (token) {
            console.info('[Notifications] FCM token registered successfully')
          } else {
            // FCM failed — fall back to VAPID (legacy web-push)
            console.info('[Notifications] FCM failed, falling back to VAPID')
            ensurePushSubscription().catch(() => {})
          }
        })
        .catch((err) => {
          console.error('[Notifications] FCM init error:', err)
          // Fall back to VAPID on error
          ensurePushSubscription().catch(() => {})
        })
    } else {
      // Firebase not configured — use VAPID only (legacy)
      ensurePushSubscription().catch(() => {})
    }
  }, [])

  const openSettings = () => {
    // Muat preferensi terbaru dari localStorage setiap kali dialog dibuka
    setDraft(loadNotifPrefs())
    setSettingsOpen(true)
  }

  const handleSave = () => {
    if (draft.quietEnabled) {
      if (!isValidTimeValue(draft.start) || !isValidTimeValue(draft.end)) {
        toast.error('Jam tidak valid', {
          description: 'Isi jam mulai dan jam selesai sebelum menyimpan.',
        })
        return
      }
      if (draft.start === draft.end) {
        toast.error('Jam mulai dan selesai tidak boleh sama', {
          description: 'Jendela jam tenang tidak boleh nol panjang.',
        })
        return
      }
    }
    saveNotifPrefs(draft)
    // Terapkan langsung: hentikan / lanjutkan polling sesuai jendela baru
    setQuietActive(isWithinQuietHours(loadNotifPrefs()))
    setSettingsOpen(false)
    toast.success('Preferensi notifikasi tersimpan')
  }

  return (
    <>
      {/* Polling notifikasi foreground — TIDAK dipasang selama jam tenang.
          Saat jam tenang berakhir, gate remount dan mengantar update yang
          terlewat satu kali (lihat catatan coverage di atas). */}
      {!quietActive && <NotificationPollingGate />}

      <NotificationPermission />

      {/* Gear pengaturan — hanya tampil setelah izin notifikasi diaktifkan.
          Memakai slot FAB yang sama dengan lonceng pra-izin (.fab-bell) —
          keduanya tidak pernah tampil bersamaan, dan koordinasi sembunyi
          saat menu WhatsApp terbuka ikut berlaku lewat class yang sama. */}
      {notifGranted && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 15 }}
          onClick={openSettings}
          className="fab-bell w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-[#003527] text-white shadow-lg hover:bg-[#064e3b] flex items-center justify-center cursor-pointer"
          aria-label="Pengaturan notifikasi"
          title="Pengaturan notifikasi"
        >
          <Settings2 className="h-5 w-5" />
        </motion.button>
      )}

      {/* Dialog pengaturan jam tenang */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent
          className="sm:max-w-md"
          aria-labelledby="quiet-hours-title"
          aria-describedby="quiet-hours-description"
        >
          <DialogHeader>
            <DialogTitle id="quiet-hours-title">Pengaturan Notifikasi</DialogTitle>
            <DialogDescription id="quiet-hours-description">
              Atur jam tenang untuk notifikasi yang muncul saat aplikasi dibuka.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-[#e4e2de] p-3">
              <div className="space-y-0.5">
                <Label htmlFor="quiet-enabled">Aktifkan jam tenang</Label>
                <p className="text-xs text-muted-foreground">
                  Notifikasi di layar dihening selama jam yang ditentukan.
                </p>
              </div>
              <Switch
                id="quiet-enabled"
                checked={draft.quietEnabled}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, quietEnabled: checked }))
                }
              />
            </div>

            <div
              className={
                'grid grid-cols-2 gap-3 transition-opacity ' +
                (draft.quietEnabled ? 'opacity-100' : 'opacity-60')
              }
            >
              <div className="space-y-1.5">
                <Label htmlFor="quiet-start">Mulai</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={draft.start}
                  disabled={!draft.quietEnabled}
                  onChange={(e) => setDraft((prev) => ({ ...prev, start: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quiet-end">Selesai</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={draft.end}
                  disabled={!draft.quietEnabled}
                  onChange={(e) => setDraft((prev) => ({ ...prev, end: e.target.value }))}
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Notifikasi di layar akan dihening selama jam ini. Notifikasi penting
              tetap tersedia saat aplikasi dibuka.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleSave}
              className="bg-[#003527] hover:bg-[#003527] text-white"
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
