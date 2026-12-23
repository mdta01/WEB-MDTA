import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { nullableTextSchema, parseJsonBody, titleSchema } from '@/lib/validation'

const scheduleCreateSchema = z.object({
  title: titleSchema(),
  day: titleSchema(20),
  timeStart: titleSchema(10),
  timeEnd: titleSchema(10),
  subject: nullableTextSchema(100),
  teacher: nullableTextSchema(100),
  class: nullableTextSchema(50),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const schedules = await db.schedule.findMany({
      orderBy: [{ day: 'asc' }, { timeStart: 'asc' }],
    })
    return NextResponse.json(schedules)
  } catch (error) {
    console.error('Admin schedules fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, scheduleCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const schedule = await db.schedule.create({
      data: {
        title: body.title,
        day: body.day,
        timeStart: body.timeStart,
        timeEnd: body.timeEnd,
        subject: body.subject || null,
        teacher: body.teacher || null,
        class: body.class || null,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'schedule',
      entityId: schedule.id,
      ip: getClientIp(request.headers),
      meta: { title: schedule.title },
    })

    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    console.error('Admin schedule create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
