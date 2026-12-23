import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import {
  boolSchema,
  isoDateSchema,
  nullableIsoDateSchema,
  nullableTextSchema,
  optionalIntSchema,
  parseJsonBody,
  titleSchema,
} from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ppdbScheduleCreateSchema = z.object({
  title: titleSchema(),
  startDate: isoDateSchema,
  endDate: nullableIsoDateSchema,
  location: nullableTextSchema(255),
  description: nullableTextSchema(100000),
  order: optionalIntSchema,
  isActive: boolSchema.optional(),
})

// GET — list all PPDB schedules (admin, including inactive)
export async function GET() {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const schedules = await db.pPDBSchedule.findMany({
      orderBy: [{ order: 'asc' }, { startDate: 'asc' }],
    })
    return NextResponse.json(schedules)
  } catch (error) {
    console.error('Admin PPDB schedules fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// POST — create new PPDB schedule
export async function POST(request: NextRequest) {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const parsed = await parseJsonBody(request, ppdbScheduleCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const schedule = await db.pPDBSchedule.create({
      data: {
        title: body.title,
        startDate: body.startDate,
        endDate: body.endDate || null,
        location: body.location || null,
        description: body.description || null,
        order: body.order ?? 0,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'ppdb_schedule',
      entityId: schedule.id,
      ip: getClientIp(request.headers),
      meta: { title: schedule.title },
    })

    return NextResponse.json(schedule)
  } catch (error) {
    console.error('Create PPDB schedule error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
