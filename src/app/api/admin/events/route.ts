import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { notifyEventUpdate } from '@/lib/notification-broadcast'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  isoDateSchema,
  nullableTextSchema,
  nullableUrlSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const eventCreateSchema = z.object({
  title: titleSchema(),
  description: nullableTextSchema(100000),
  date: isoDateSchema,
  location: nullableTextSchema(255),
  image: nullableUrlSchema,
  category: z.string().trim().max(30).optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const events = await db.event.findMany({
      orderBy: { date: 'desc' },
    })
    return NextResponse.json(events)
  } catch (error) {
    console.error('Admin events fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, eventCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const event = await db.event.create({
      data: {
        title: body.title,
        description: body.description || null,
        date: body.date,
        location: body.location || null,
        image: body.image || null,
        category: body.category || 'kegiatan',
      },
    })

    await logAudit({
      action: 'create',
      entity: 'event',
      entityId: event.id,
      ip: getClientIp(request.headers),
      meta: { title: event.title },
    })

    // Send push notification via FCM + VAPID
    // Fire-and-forget — don't break the create if push fails
    notifyEventUpdate(event, 'created').catch((err) =>
      console.error('[admin/events POST] notify failed:', err)
    )

    return NextResponse.json(event, { status: 201 })
  } catch (error) {
    console.error('Admin event create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
