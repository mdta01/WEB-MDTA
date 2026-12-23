import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  optionalIntSchema,
  parseJsonBody,
  textSchema,
} from '@/lib/validation'

const faqCreateSchema = z.object({
  question: z.string().trim().min(1, 'wajib diisi').max(500, 'maksimal 500 karakter'),
  answer: textSchema(100000),
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const faqs = await db.fAQ.findMany({
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(faqs)
  } catch (error) {
    console.error('Admin FAQs fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, faqCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const faq = await db.fAQ.create({
      data: {
        question: body.question,
        answer: body.answer,
        order: body.order || 0,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'faq',
      entityId: faq.id,
      ip: getClientIp(request.headers),
      meta: { title: faq.question },
    })

    return NextResponse.json(faq, { status: 201 })
  } catch (error) {
    console.error('Admin FAQ create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
