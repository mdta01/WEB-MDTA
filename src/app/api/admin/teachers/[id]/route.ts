import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableTextSchema,
  nullableUrlSchema,
  optionalIntSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const teacherUpdateSchema = z.object({
  name: titleSchema(100).optional(),
  position: titleSchema(100).optional(),
  subject: nullableTextSchema(100),
  phone: nullableTextSchema(20),
  image: nullableUrlSchema,
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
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
    const teacher = await db.teacher.findUnique({ where: { id } })

    if (!teacher) {
      return NextResponse.json({ error: 'Guru tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(teacher)
  } catch (error) {
    console.error('Admin teacher fetch error:', error)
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
    const parsed = await parseJsonBody(request, teacherUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const teacher = await db.teacher.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'teacher',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: teacher.name },
    })

    return NextResponse.json(teacher)
  } catch (error) {
    console.error('Admin teacher update error:', error)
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
    await db.teacher.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'teacher',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Guru berhasil dihapus' })
  } catch (error) {
    console.error('Admin teacher delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
