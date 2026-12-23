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
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const newsUpdateSchema = z.object({
  title: titleSchema().optional(),
  content: z.string().trim().min(1, 'wajib diisi').max(100000).optional(),
  excerpt: nullableTextSchema(100000),
  image: nullableUrlSchema,
  category: z.string().trim().max(30).optional(),
  isPublished: boolSchema.optional(),
})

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
    const news = await db.news.findUnique({ where: { id } })

    if (!news) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(news)
  } catch (error) {
    console.error('Admin news fetch error:', error)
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
    const parsed = await parseJsonBody(request, newsUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const news = await db.news.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'news',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: news.title },
    })

    // Send push notification via FCM + VAPID (only if published)
    // Fire-and-forget — don't break the update if push fails
    notifyNewsUpdate(news, 'updated').catch((err) =>
      console.error('[admin/news PUT] notify failed:', err)
    )

    return NextResponse.json(news)
  } catch (error) {
    console.error('Admin news update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    await db.news.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'news',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Berita berhasil dihapus' })
  } catch (error) {
    console.error('Admin news delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
