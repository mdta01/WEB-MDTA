import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyAnnouncementUpdate } from '@/lib/notification-broadcast'
import { WS_CATEGORIES } from '@/lib/wali-santri-categories'

// Allowed values for Announcement.category (revision #7 — wali santri scope).
const ALLOWED_CATEGORIES = WS_CATEGORIES.map((c) => c.value)
function normalizeCategory(v: unknown): string | undefined {
  if (v === undefined) return undefined // don't touch field if not provided
  return typeof v === 'string' && ALLOWED_CATEGORIES.includes(v as never)
    ? v
    : 'umum'
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    const announcement = await db.announcement.findUnique({ where: { id } })

    if (!announcement) {
      return NextResponse.json({ error: 'Pengumuman tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(announcement)
  } catch (error) {
    console.error('Admin announcement fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    // Auto-detect attachment type from URL extension
    if (body.attachmentUrl !== undefined) {
      if (body.attachmentUrl) {
        const extMatch = body.attachmentUrl.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|txt)(\?|$)/i)
        body.attachmentType = extMatch ? 'pdf' : 'image'
      } else {
        body.attachmentType = null
      }
    }

    // Normalize category if provided — validate against the 4 allowed values
    // (revision #7). Unknown values fall back to 'umum'.
    const normalizedCategory = normalizeCategory(body.category)
    if (normalizedCategory !== undefined) {
      body.category = normalizedCategory
    }

    const announcement = await db.announcement.update({
      where: { id },
      data: body,
    })

    // Send push notification via FCM + VAPID (only if active)
    // Fire-and-forget — don't break the update if push fails
    notifyAnnouncementUpdate(announcement, 'updated').catch((err) =>
      console.error('[admin/announcements PUT] notify failed:', err)
    )

    return NextResponse.json(announcement)
  } catch (error) {
    console.error('Admin announcement update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    await db.announcement.delete({ where: { id } })

    return NextResponse.json({ message: 'Pengumuman berhasil dihapus' })
  } catch (error) {
    console.error('Admin announcement delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
