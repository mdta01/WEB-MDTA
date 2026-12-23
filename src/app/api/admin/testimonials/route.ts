import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableUrlSchema,
  parseJsonBody,
  textSchema,
  titleSchema,
} from '@/lib/validation'

const testimonialCreateSchema = z.object({
  name: titleSchema(100),
  role: titleSchema(30),
  content: textSchema(100000),
  image: nullableUrlSchema,
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const testimonials = await db.testimonial.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(testimonials)
  } catch (error) {
    console.error('Admin testimonials fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, testimonialCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const testimonial = await db.testimonial.create({
      data: {
        name: body.name,
        role: body.role,
        content: body.content,
        image: body.image || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'testimonial',
      entityId: testimonial.id,
      ip: getClientIp(request.headers),
      meta: { title: testimonial.name },
    })

    return NextResponse.json(testimonial, { status: 201 })
  } catch (error) {
    console.error('Admin testimonial create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
