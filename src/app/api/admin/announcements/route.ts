import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyAnnouncementUpdate } from '@/lib/notification-broadcast'
import { WS_CATEGORIES } from '@/lib/wali-santri-categories'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  optionalIntSchema,
  optionalUrlSchema,
  parseJsonBody,
  textSchema,
  titleSchema,
} from '@/lib/validation'

// Allowed values for Announcement.category (revision #7 — wali santri scope).
// Default 'umum' is used when caller provides an unknown / missing value.
const ALLOWED_CATEGORIES = WS_CATEGORIES.map((c) => c.value)
function normalizeCategory(v: unknown): string {
  return typeof v === 'string' && ALLOWED_CATEGORIES.includes(v as never)
    ? v
    : 'umum'
}

const announcementCreateSchema = z.object({
  title: titleSchema(),
  content: textSchema(100000),
  type: z.string().trim().max(20).optional(),
  category: z.string().trim().max(30).optional(),
  isActive: boolSchema.optional(),
  priority: optionalIntSchema,
  attachmentUrl: optionalUrlSchema,
})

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

    const parsed = await parseJsonBody(request, announcementCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    // Auto-detect attachment type from URL extension
    let attachmentType: string | null = null
    if (body.attachmentUrl) {
      const extMatch = body.attachmentUrl.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|txt)(\?|$)/i)
      attachmentType = extMatch ? 'pdf' : 'image'
    }

    const announcement = await db.announcement.create({
      data: {
        title: body.title,
        content: body.content,
        type: body.type || 'general',
        category: normalizeCategory(body.category),
        isActive: body.isActive !== undefined ? body.isActive : true,
        priority: body.priority || 0,
        attachmentUrl: body.attachmentUrl || null,
        attachmentType,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'announcement',
      entityId: announcement.id,
      ip: getClientIp(request.headers),
      meta: { title: announcement.title },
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
