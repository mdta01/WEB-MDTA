import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableTextSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const studentCreateSchema = z.object({
  name: titleSchema(100),
  class: titleSchema(20),
  nis: nullableTextSchema(20),
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const students = await db.student.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(students)
  } catch (error) {
    console.error('Admin students fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, studentCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const student = await db.student.create({
      data: {
        name: body.name,
        class: body.class,
        nis: body.nis || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'student',
      entityId: student.id,
      ip: getClientIp(request.headers),
      meta: { title: student.name },
    })

    return NextResponse.json(student, { status: 201 })
  } catch (error) {
    console.error('Admin student create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
