import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  nullableIsoDateSchema,
  nullableTextSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const paymentUpdateSchema = z.object({
  title: titleSchema().optional(),
  amount: titleSchema(50).optional(),
  description: nullableTextSchema(100000),
  dueDate: nullableIsoDateSchema,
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
    const payment = await db.paymentInfo.findUnique({ where: { id } })

    if (!payment) {
      return NextResponse.json({ error: 'Info pembayaran tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Admin payment fetch error:', error)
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
    const parsed = await parseJsonBody(request, paymentUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const payment = await db.paymentInfo.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'payment',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: payment.title },
    })

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Admin payment update error:', error)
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
    await db.paymentInfo.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'payment',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Info pembayaran berhasil dihapus' })
  } catch (error) {
    console.error('Admin payment delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
