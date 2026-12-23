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

const achievementUpdateSchema = z.object({
  title: titleSchema().optional(),
  description: nullableTextSchema(100000),
  achiever: titleSchema(100).optional(),
  category: z.string().trim().max(20).optional(),
  level: nullableTextSchema(30),
  year: titleSchema(4).optional(),
  image: nullableUrlSchema,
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
    const achievement = await db.achievement.findUnique({ where: { id } })

    if (!achievement) {
      return NextResponse.json({ error: 'Prestasi tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(achievement)
  } catch (error) {
    console.error('Admin achievement fetch error:', error)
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
    const parsed = await parseJsonBody(request, achievementUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const achievement = await db.achievement.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'achievement',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: achievement.title },
    })

    return NextResponse.json(achievement)
  } catch (error) {
    console.error('Admin achievement update error:', error)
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
    await db.achievement.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'achievement',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Prestasi berhasil dihapus' })
  } catch (error) {
    console.error('Admin achievement delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
