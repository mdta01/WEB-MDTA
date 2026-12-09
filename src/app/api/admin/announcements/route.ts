import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyAnnouncementUpdate } from '@/lib/notification-broadcast'
import { WS_CATEGORIES } from '@/lib/wali-santri-categories'

// Allowed values for Announcement.category (revision #7 — wali santri scope).
// Default 'umum' is used when caller provides an unknown / missing value.
const ALLOWED_CATEGORIES = WS_CATEGORIES.map((c) => c.value)
function normalizeCategory(v: unknown): string {
  return typeof v === 'string' && ALLOWED_CATEGORIES.includes(v as never)
    ? v
    : 'umum'
}

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const announcements = await db.announcement.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(announcements)
  } catch (error) {
    console.error('Admin announcements fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const body = await request.json()
    const { title, content, type, isActive, priority, attachmentUrl, category } = body

    if (!title || !content) {
      return NextResponse.json({ error: 'Judul dan konten harus diisi' }, { status: 400 })
    }

    // Auto-detect attachment type from URL extension
    let attachmentType: string | null = null
    if (attachmentUrl) {
      const extMatch = attachmentUrl.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|txt)(\?|$)/i)
      attachmentType = extMatch ? 'pdf' : 'image'
    }

    const announcement = await db.announcement.create({
      data: {
        title,
        content,
        type: type || 'general',
        category: normalizeCategory(category),
        isActive: isActive !== undefined ? isActive : true,
        priority: priority || 0,
        attachmentUrl: attachmentUrl || null,
        attachmentType,
      },
    })

    // Send push notification via FCM + VAPID (only if active)
    // Fire-and-forget — don't break the create if push fails
    notifyAnnouncementUpdate(announcement, 'created').catch((err) =>
      console.error('[admin/announcements POST] notify failed:', err)
    )

    return NextResponse.json(announcement, { status: 201 })
  } catch (error) {
    console.error('Admin announcement create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
