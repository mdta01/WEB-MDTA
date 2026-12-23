import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyNewsUpdate } from '@/lib/notification-broadcast'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableTextSchema,
  nullableUrlSchema,
  optionalUrlSchema,
  parseJsonBody,
  textSchema,
  titleSchema,
} from '@/lib/validation'

const newsCreateSchema = z.object({
  title: titleSchema(),
  content: textSchema(100000),
  excerpt: nullableTextSchema(100000),
  image: optionalUrlSchema,
  category: z.string().trim().max(30).optional(),
  isPublished: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const news = await db.news.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(news)
  } catch (error) {
    console.error('Admin news fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, newsCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const news = await db.news.create({
      data: {
        title: body.title,
        content: body.content,
        excerpt: body.excerpt || null,
        image: body.image || null,
        category: body.category || 'kegiatan',
        isPublished: body.isPublished !== undefined ? body.isPublished : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'news',
      entityId: news.id,
      ip: getClientIp(request.headers),
      meta: { title: news.title },
    })

    // Send push notification via FCM + VAPID (only if published)
    // Fire-and-forget — don't break the create if push fails
    notifyNewsUpdate(news, 'created').catch((err) =>
      console.error('[admin/news POST] notify failed:', err)
    )

    return NextResponse.json(news, { status: 201 })
  } catch (error) {
    console.error('Admin news create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
