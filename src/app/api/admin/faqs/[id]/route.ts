import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  optionalIntSchema,
  parseJsonBody,
} from '@/lib/validation'

const faqUpdateSchema = z.object({
  question: z.string().trim().min(1, 'wajib diisi').max(500, 'maksimal 500 karakter').optional(),
  answer: z.string().trim().min(1, 'wajib diisi').max(100000).optional(),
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
    const faq = await db.fAQ.findUnique({ where: { id } })

    if (!faq) {
      return NextResponse.json({ error: 'FAQ tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(faq)
  } catch (error) {
    console.error('Admin FAQ fetch error:', error)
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
    const parsed = await parseJsonBody(request, faqUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const faq = await db.fAQ.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'faq',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: faq.question },
    })

    return NextResponse.json(faq)
  } catch (error) {
    console.error('Admin FAQ update error:', error)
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
    await db.fAQ.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'faq',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'FAQ berhasil dihapus' })
  } catch (error) {
    console.error('Admin FAQ delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
