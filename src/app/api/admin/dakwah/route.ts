import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyDakwahUpdate } from '@/lib/notification-broadcast'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableTextSchema,
  nullableUrlSchema,
  parseJsonBody,
  textSchema,
  titleSchema,
} from '@/lib/validation'

const dakwahCreateSchema = z.object({
  title: titleSchema(),
  content: textSchema(100000),
  category: z.string().trim().max(30).optional(),
  author: nullableTextSchema(100),
  videoUrl: nullableUrlSchema,
  image: nullableUrlSchema,
  isPublished: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const dakwah = await db.dakwah.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(dakwah)
  } catch (error) {
    console.error('Admin dakwah fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, dakwahCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const dakwah = await db.dakwah.create({
      data: {
        title: body.title,
        content: body.content,
        category: body.category || 'artikel',
        author: body.author || null,
        videoUrl: body.videoUrl || null,
        image: body.image || null,
        isPublished: body.isPublished !== undefined ? body.isPublished : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'dakwah',
      entityId: dakwah.id,
      ip: getClientIp(request.headers),
      meta: { title: dakwah.title },
    })

    // Send push notification via FCM + VAPID (only if published)
    // Fire-and-forget — don't break the create if push fails
    notifyDakwahUpdate(dakwah, 'created').catch((err) =>
      console.error('[admin/dakwah POST] notify failed:', err)
    )

    return NextResponse.json(dakwah, { status: 201 })
  } catch (error) {
    console.error('Admin dakwah create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
