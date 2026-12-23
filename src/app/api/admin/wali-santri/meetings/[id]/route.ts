import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  isoDateSchema,
  nullableTextSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const meetingUpdateSchema = z.object({
  title: titleSchema().optional(),
  date: isoDateSchema.optional(),
  time: titleSchema(50).optional(),
  location: nullableTextSchema(255),
  description: nullableTextSchema(100000),
  isActive: boolSchema.optional(),
})

// PUT — update meeting by id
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
    const parsed = await parseJsonBody(request, meetingUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const existing = await db.waliSantriMeeting.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan' }, { status: 404 })
    }

    const updated = await db.waliSantriMeeting.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        date: body.date ?? existing.date,
        time: body.time ?? existing.time,
        location: body.location !== undefined ? (body.location || null) : existing.location,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
      },
    })

    await logAudit({
      action: 'update',
      entity: 'wali_santri_meeting',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: updated.title },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update wali santri meeting error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// DELETE — delete meeting by id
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
    const existing = await db.waliSantriMeeting.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan' }, { status: 404 })
    }
    await db.waliSantriMeeting.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'wali_santri_meeting',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: existing.title },
    })

    return NextResponse.json({ message: 'Meeting berhasil dihapus' })
  } catch (error) {
    console.error('Delete wali santri meeting error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
