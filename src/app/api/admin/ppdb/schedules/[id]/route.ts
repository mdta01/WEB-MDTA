import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  isoDateSchema,
  nullableIsoDateSchema,
  nullableTextSchema,
  optionalIntSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ppdbScheduleUpdateSchema = z.object({
  title: titleSchema().optional(),
  startDate: isoDateSchema.optional(),
  endDate: nullableIsoDateSchema,
  location: nullableTextSchema(255),
  description: nullableTextSchema(100000),
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
})

// PUT — update PPDB schedule by id
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id } = await params
    const parsed = await parseJsonBody(request, ppdbScheduleUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const existing = await db.pPDBSchedule.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Jadwal tidak ditemukan' }, { status: 404 })
    }

    const updated = await db.pPDBSchedule.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        startDate: body.startDate ?? existing.startDate,
        endDate: body.endDate !== undefined ? body.endDate : existing.endDate,
        location: body.location !== undefined ? (body.location || null) : existing.location,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        order: body.order ?? existing.order,
        isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
      },
    })

    await logAudit({
      action: 'update',
      entity: 'ppdb_schedule',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: updated.title },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update PPDB schedule error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// DELETE — delete PPDB schedule by id
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id } = await params
    const existing = await db.pPDBSchedule.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Jadwal tidak ditemukan' }, { status: 404 })
    }
    await db.pPDBSchedule.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'ppdb_schedule',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: existing.title },
    })

    return NextResponse.json({ message: 'Jadwal berhasil dihapus' })
  } catch (error) {
    console.error('Delete PPDB schedule error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
