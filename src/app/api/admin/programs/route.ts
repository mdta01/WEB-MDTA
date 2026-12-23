import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableTextSchema,
  optionalIntSchema,
  parseJsonBody,
  textSchema,
  titleSchema,
} from '@/lib/validation'

const programCreateSchema = z.object({
  title: titleSchema(),
  description: textSchema(100000),
  category: z.string().trim().max(30).optional(),
  icon: nullableTextSchema(50),
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const programs = await db.program.findMany({
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(programs)
  } catch (error) {
    console.error('Admin programs fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, programCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const program = await db.program.create({
      data: {
        title: body.title,
        description: body.description,
        category: body.category || 'unggulan',
        icon: body.icon || null,
        order: body.order || 0,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'program',
      entityId: program.id,
      ip: getClientIp(request.headers),
      meta: { title: program.title },
    })

    return NextResponse.json(program, { status: 201 })
  } catch (error) {
    console.error('Admin program create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
