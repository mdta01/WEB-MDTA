import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { nullableTextSchema, parseJsonBody, titleSchema } from '@/lib/validation'

const scheduleUpdateSchema = z.object({
  title: titleSchema().optional(),
  day: titleSchema(20).optional(),
  timeStart: titleSchema(10).optional(),
  timeEnd: titleSchema(10).optional(),
  subject: nullableTextSchema(100),
  teacher: nullableTextSchema(100),
  class: nullableTextSchema(50),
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
    const schedule = await db.schedule.findUnique({ where: { id } })

    if (!schedule) {
      return NextResponse.json({ error: 'Jadwal tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(schedule)
  } catch (error) {
    console.error('Admin schedule fetch error:', error)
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
    const parsed = await parseJsonBody(request, scheduleUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const schedule = await db.schedule.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'schedule',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: schedule.title },
    })

    return NextResponse.json(schedule)
  } catch (error) {
    console.error('Admin schedule update error:', error)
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
    await db.schedule.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'schedule',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Jadwal berhasil dihapus' })
  } catch (error) {
    console.error('Admin schedule delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
