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

const paymentCreateSchema = z.object({
  title: titleSchema(),
  amount: titleSchema(50),
  description: nullableTextSchema(100000),
  dueDate: nullableIsoDateSchema,
  isActive: boolSchema.optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const payments = await db.paymentInfo.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(payments)
  } catch (error) {
    console.error('Admin payments fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, paymentCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const payment = await db.paymentInfo.create({
      data: {
        title: body.title,
        amount: body.amount,
        description: body.description || null,
        dueDate: body.dueDate || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'payment',
      entityId: payment.id,
      ip: getClientIp(request.headers),
      meta: { title: payment.title },
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error('Admin payment create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
