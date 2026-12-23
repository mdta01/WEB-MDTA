import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getClientIp, logAudit } from '@/lib/audit'
import { optionalEmailSchema, parseJsonBody, phoneSchema } from '@/lib/validation'

const suggestionCreateSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  email: optionalEmailSchema,
  phone: phoneSchema,
  type: z.string().trim().max(20).optional(),
  message: z.string().trim().min(1, 'Pesan wajib diisi').max(2000, 'Pesan maksimal 2000 karakter'),
})

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, suggestionCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const suggestion = await db.suggestion.create({
      data: {
        name: body.name,
        email: body.email || null,
        type: body.type || 'saran',
        message: body.message,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'suggestion',
      entityId: suggestion.id,
      ip: getClientIp(request.headers),
      meta: { name: suggestion.name },
    })

    return NextResponse.json(suggestion, { status: 201 })
  } catch (error) {
    console.error('Suggestion create error:', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    )
  }
}
