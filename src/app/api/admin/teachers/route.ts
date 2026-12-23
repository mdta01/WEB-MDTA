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

const teacherCreateSchema = z.object({
  name: titleSchema(100),
  position: titleSchema(100),
  subject: nullableTextSchema(100),
  phone: nullableTextSchema(20),
  image: nullableUrlSchema,
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const teachers = await db.teacher.findMany({
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(teachers)
  } catch (error) {
    console.error('Admin teachers fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, teacherCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const teacher = await db.teacher.create({
      data: {
        name: body.name,
        position: body.position,
        subject: body.subject || null,
        image: body.image || null,
        phone: body.phone || null,
        order: body.order || 0,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'teacher',
      entityId: teacher.id,
      ip: getClientIp(request.headers),
      meta: { title: teacher.name },
    })

    return NextResponse.json(teacher, { status: 201 })
  } catch (error) {
    console.error('Admin teacher create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
