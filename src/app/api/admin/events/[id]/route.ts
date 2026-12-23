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

const eventUpdateSchema = z.object({
  title: titleSchema().optional(),
  description: nullableTextSchema(100000),
  date: isoDateSchema.optional(),
  location: nullableTextSchema(255),
  image: nullableUrlSchema,
  category: z.string().trim().max(30).optional(),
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
    const event = await db.event.findUnique({ where: { id } })

    if (!event) {
      return NextResponse.json({ error: 'Acara tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(event)
  } catch (error) {
    console.error('Admin event fetch error:', error)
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
    const parsed = await parseJsonBody(request, eventUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const event = await db.event.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'event',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: event.title },
    })

    // Send push notification via FCM + VAPID
    // Fire-and-forget — don't break the update if push fails
    notifyEventUpdate(event, 'updated').catch((err) =>
      console.error('[admin/events PUT] notify failed:', err)
    )

    return NextResponse.json(event)
  } catch (error) {
    console.error('Admin event update error:', error)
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
    await db.event.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'event',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Acara berhasil dihapus' })
  } catch (error) {
    console.error('Admin event delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
