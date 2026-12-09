import { broadcastFcm } from '@/lib/firebase-admin'
import { broadcastPushNotification } from '@/lib/webpush'
import { wsCategoryLabel } from '@/lib/wali-santri-categories'

/**
 * Reusable broadcast helper — sends push notification via BOTH FCM and VAPID
 * in parallel. This ensures maximum reach:
 * — FCM: faster, more reliable, supports iOS Safari 16.4+, background delivery
 * — VAPID: fallback for older browsers / users who haven't migrated yet
 *
 * Why both? Some users may have VAPID subscription (legacy) without FCM token.
 * Sending to both ensures they all receive the notification.
 * The SW's deduplication logic prevents showing 2 notifications on devices
 * that somehow have both.
 *
 * Never throws — push failure is logged but doesn't break the caller (CRUD op).
 *
 * Revision #7 — Push notifications are now scoped to FIVE entity types only:
 *   1. Berita                    → 📰 [BERITA]
 *   2. Informasi Dakwah          → 📖 [INFO DAKWAH]
 *   3. Pengumuman (general)      → 📢 [PENGUMUMAN]
 *   4. Event / Kegiatan          → 📅 [EVENT / KEGIATAN]
 *   5. Pengumuman Wali Santri    → 👨‍👩‍👧 [PENGUMUMAN WALI SANTRI]  (priority high)
 *
 * `priority: 'high'` is forwarded to both FCM (as data.priority) and VAPID
 * (as payload.priority) so the service worker can render a more prominent
 * notification (requireInteraction + stronger vibrate) for wali santri items.
 */

export interface NotifyPayload {
  title: string
  body: string
  url?: string
  tag?: string
  icon?: string
  /** 'high' = persistent notification (requireInteraction) — used for wali santri */
  priority?: 'high' | 'normal'
}

/**
 * Broadcast push notification to ALL subscribers (FCM + VAPID) in parallel.
 * Returns combined stats. Never throws.
 */
export async function notifySubscribers(payload: NotifyPayload): Promise<{
  fcmSent: number
  vapidSent: number
  total: number
}> {
  // Truncate to notification display limits
  const title = (payload.title || '').substring(0, 150)
  const body = (payload.body || '').substring(0, 200)
  const url = payload.url || '/'
  const tag = payload.tag || 'mdta-update'
  const icon = payload.icon || '/images/logo-madin-warna.png'
  const priority: 'high' | 'normal' = payload.priority === 'high' ? 'high' : 'normal'

  // Run FCM + VAPID broadcasts in PARALLEL for max speed
  const [fcmResult, vapidResult] = await Promise.allSettled([
    broadcastFcm({ title, body, url, tag, icon, data: { priority } }),
    broadcastPushNotification({ title, body, url, tag, icon, priority }),
  ])

  const fcmSent = fcmResult.status === 'fulfilled' ? fcmResult.value : 0
  const vapidSent = vapidResult.status === 'fulfilled' ? vapidResult.value : 0

  if (fcmResult.status === 'rejected') {
    console.error('[notifySubscribers] FCM broadcast rejected:', fcmResult.reason)
  }
  if (vapidResult.status === 'rejected') {
    console.error('[notifySubscribers] VAPID broadcast rejected:', vapidResult.reason)
  }

  console.info(`[notifySubscribers] Sent: FCM=${fcmSent}, VAPID=${vapidSent}, total=${fcmSent + vapidSent}, priority=${priority}`)

  return {
    fcmSent,
    vapidSent,
    total: fcmSent + vapidSent,
  }
}

// ===== Convenience helpers for common entity types =====

/** Notify on news create/update (only if isPublished=true) */
export async function notifyNewsUpdate(
  news: { id: string; title: string; isPublished: boolean },
  action: 'created' | 'updated'
): Promise<void> {
  if (!news.isPublished) return // don't notify for drafts
  await notifySubscribers({
    title: `📰 [BERITA] ${action === 'created' ? 'Berita Baru' : 'Berita Diperbarui'}`,
    body: news.title,
    url: `/?page=berita`,
    tag: `mdta-news-${news.id}`,
  })
}

/** Notify on dakwah create/update (only if isPublished=true) */
export async function notifyDakwahUpdate(
  dakwah: { id: string; title: string; isPublished: boolean },
  action: 'created' | 'updated'
): Promise<void> {
  if (!dakwah.isPublished) return
  await notifySubscribers({
    title: `📖 [INFO DAKWAH] ${action === 'created' ? 'Dakwah Baru' : 'Dakwah Diperbarui'}`,
    body: dakwah.title,
    url: `/?page=dakwah`,
    tag: `mdta-dakwah-${dakwah.id}`,
  })
}

/** Notify on announcement create/update (only if isActive=true) */
export async function notifyAnnouncementUpdate(
  announcement: {
    id: string
    title: string
    isActive: boolean
    type?: string
    category?: string | null
  },
  action: 'created' | 'updated'
): Promise<void> {
  if (!announcement.isActive) return

  // Wali Santri announcements — high priority, prominent notification.
  if (announcement.type === 'wali_santri') {
    await notifySubscribers({
      title: `👨‍👩‍👧 [PENGUMUMAN WALI SANTRI] ${action === 'created' ? 'Pengumuman Baru' : 'Pengumuman Diperbarui'}`,
      body: `[${wsCategoryLabel(announcement.category)}] ${announcement.title}`,
      url: `/?page=wali-santri`,
      tag: `mdta-ws-announcement-${announcement.id}`,
      priority: 'high',
    })
    return
  }

  // General announcement — normal priority.
  await notifySubscribers({
    title: `📢 [PENGUMUMAN] ${action === 'created' ? 'Pengumuman Baru' : 'Pengumuman Diperbarui'}`,
    body: announcement.title,
    url: `/?page=pengumuman`,
    tag: `mdta-announcement-${announcement.id}`,
  })
}

/** Notify on event create/update */
export async function notifyEventUpdate(
  event: { id: string; title: string },
  action: 'created' | 'updated'
): Promise<void> {
  await notifySubscribers({
    title: `📅 [EVENT / KEGIATAN] ${action === 'created' ? 'Agenda Baru' : 'Agenda Diperbarui'}`,
    body: event.title,
    url: `/?page=berita`,
    tag: `mdta-event-${event.id}`,
  })
}
