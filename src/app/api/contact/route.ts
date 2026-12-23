import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getClientIp, logAudit } from '@/lib/audit'
import { optionalEmailSchema, parseJsonBody, phoneSchema } from '@/lib/validation'

const contactCreateSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  email: optionalEmailSchema,
  phone: phoneSchema,
  subject: z.string().trim().max(255, 'Subjek maksimal 255 karakter').optional(),
  message: z.string().trim().min(1, 'Pesan wajib diisi').max(2000, 'Pesan maksimal 2000 karakter'),
})

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, contactCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const contactMessage = await db.contactMessage.create({
      data: {
        name: body.name,
        email: body.email || null,
        phone: body.phone || null,
        subject: body.subject || null,
        message: body.message,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'contact',
      entityId: contactMessage.id,
      ip: getClientIp(request.headers),
      meta: { name: contactMessage.name },
    })

    return NextResponse.json(contactMessage, { status: 201 })
  } catch (error) {
    console.error('Contact message create error:', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    )
  }
}
