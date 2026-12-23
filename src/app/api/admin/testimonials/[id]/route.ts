import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableUrlSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const testimonialUpdateSchema = z.object({
  name: titleSchema(100).optional(),
  role: titleSchema(30).optional(),
  content: z.string().trim().min(1, 'wajib diisi').max(100000).optional(),
  image: nullableUrlSchema,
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
    const testimonial = await db.testimonial.findUnique({ where: { id } })

    if (!testimonial) {
      return NextResponse.json({ error: 'Testimoni tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(testimonial)
  } catch (error) {
    console.error('Admin testimonial fetch error:', error)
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
    const parsed = await parseJsonBody(request, testimonialUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const testimonial = await db.testimonial.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'testimonial',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: testimonial.name },
    })

    return NextResponse.json(testimonial)
  } catch (error) {
    console.error('Admin testimonial update error:', error)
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
    await db.testimonial.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'testimonial',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Testimoni berhasil dihapus' })
  } catch (error) {
    console.error('Admin testimonial delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
