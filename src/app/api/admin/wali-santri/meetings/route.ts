import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  isoDateSchema,
  nullableTextSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const meetingCreateSchema = z.object({
  title: titleSchema(),
  date: isoDateSchema,
  time: titleSchema(50),
  location: nullableTextSchema(255),
  description: nullableTextSchema(100000),
  isActive: boolSchema.optional(),
})

// GET — list all meetings (admin, including inactive)
export async function GET() {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const meetings = await db.waliSantriMeeting.findMany({
      orderBy: { date: 'asc' },
    })
    return NextResponse.json(meetings)
  } catch (error) {
    console.error('Admin wali santri meetings fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// POST — create new meeting
export async function POST(request: NextRequest) {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const parsed = await parseJsonBody(request, meetingCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const meeting = await db.waliSantriMeeting.create({
      data: {
        title: body.title,
        date: body.date,
        time: body.time,
        location: body.location || null,
        description: body.description || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'wali_santri_meeting',
      entityId: meeting.id,
      ip: getClientIp(request.headers),
      meta: { title: meeting.title },
    })

    return NextResponse.json(meeting)
  } catch (error) {
    console.error('Create wali santri meeting error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
