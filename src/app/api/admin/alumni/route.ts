import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  nullableTextSchema,
  nullableUrlSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

const alumniCreateSchema = z.object({
  name: titleSchema(100),
  year: titleSchema(4),
  testimony: nullableTextSchema(100000),
  image: nullableUrlSchema,
  currentActivity: nullableTextSchema(255),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const alumni = await db.alumni.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(alumni)
  } catch (error) {
    console.error('Admin alumni fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, alumniCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const alumni = await db.alumni.create({
      data: {
        name: body.name,
        year: body.year,
        testimony: body.testimony || null,
        image: body.image || null,
        currentActivity: body.currentActivity || null,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'alumni',
      entityId: alumni.id,
      ip: getClientIp(request.headers),
      meta: { title: alumni.name },
    })

    return NextResponse.json(alumni, { status: 201 })
  } catch (error) {
    console.error('Admin alumni create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
