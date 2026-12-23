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

const achievementCreateSchema = z.object({
  title: titleSchema(),
  description: nullableTextSchema(100000),
  achiever: titleSchema(100),
  category: z.string().trim().max(20).optional(),
  level: nullableTextSchema(30),
  year: titleSchema(4),
  image: nullableUrlSchema,
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const achievements = await db.achievement.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(achievements)
  } catch (error) {
    console.error('Admin achievements fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, achievementCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const achievement = await db.achievement.create({
      data: {
        title: body.title,
        description: body.description || null,
        achiever: body.achiever,
        category: body.category || 'santri',
        level: body.level || null,
        year: body.year,
        image: body.image || null,
      },
    })

    await logAudit({
      action: 'create',
      entity: 'achievement',
      entityId: achievement.id,
      ip: getClientIp(request.headers),
      meta: { title: achievement.title },
    })

    // Note (revision #7): push notifications are scoped to Berita, Dakwah,
    // Pengumuman, Event/Kegiatan, and Pengumuman Wali Santri only.
    // Achievements no longer trigger a push broadcast.

    return NextResponse.json(achievement, { status: 201 })
  } catch (error) {
    console.error('Admin achievement create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
