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
  titleSchema,
} from '@/lib/validation'

const programUpdateSchema = z.object({
  title: titleSchema().optional(),
  description: z.string().trim().min(1, 'wajib diisi').max(100000).optional(),
  category: z.string().trim().max(30).optional(),
  icon: nullableTextSchema(50),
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
    const program = await db.program.findUnique({ where: { id } })

    if (!program) {
      return NextResponse.json({ error: 'Program tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(program)
  } catch (error) {
    console.error('Admin program fetch error:', error)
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
    const parsed = await parseJsonBody(request, programUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const program = await db.program.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'program',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: program.title },
    })

    return NextResponse.json(program)
  } catch (error) {
    console.error('Admin program update error:', error)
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
    await db.program.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'program',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Program berhasil dihapus' })
  } catch (error) {
    console.error('Admin program delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
