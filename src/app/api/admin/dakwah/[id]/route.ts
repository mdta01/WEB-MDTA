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
  titleSchema,
} from '@/lib/validation'

const dakwahUpdateSchema = z.object({
  title: titleSchema().optional(),
  content: z.string().trim().min(1, 'wajib diisi').max(100000).optional(),
  category: z.string().trim().max(30).optional(),
  author: nullableTextSchema(100),
  videoUrl: nullableUrlSchema,
  image: nullableUrlSchema,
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
    const dakwah = await db.dakwah.findUnique({ where: { id } })

    if (!dakwah) {
      return NextResponse.json({ error: 'Dakwah tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(dakwah)
  } catch (error) {
    console.error('Admin dakwah fetch error:', error)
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
    const parsed = await parseJsonBody(request, dakwahUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const dakwah = await db.dakwah.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'dakwah',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: dakwah.title },
    })

    // Send push notification via FCM + VAPID (only if published)
    // Fire-and-forget — don't break the update if push fails
    notifyDakwahUpdate(dakwah, 'updated').catch((err) =>
      console.error('[admin/dakwah PUT] notify failed:', err)
    )

    return NextResponse.json(dakwah)
  } catch (error) {
    console.error('Admin dakwah update error:', error)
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
    await db.dakwah.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'dakwah',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Dakwah berhasil dihapus' })
  } catch (error) {
    console.error('Admin dakwah delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
