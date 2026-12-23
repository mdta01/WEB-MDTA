'use client'

/**
 * PushNotifPanel — wrapper tipis di atas PushNotifManager.
 * Tab push notifikasi hanya menampilkan komponen manager yang sudah ada.
 */
import PushNotifManager from '../PushNotifManager'

export default function PushNotifPanel() {
  return <PushNotifManager />
}
