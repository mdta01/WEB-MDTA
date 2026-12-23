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

const alumniUpdateSchema = z.object({
  name: titleSchema(100).optional(),
  year: titleSchema(4).optional(),
  testimony: nullableTextSchema(100000),
  image: nullableUrlSchema,
  currentActivity: nullableTextSchema(255),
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
    const alumni = await db.alumni.findUnique({ where: { id } })

    if (!alumni) {
      return NextResponse.json({ error: 'Alumni tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(alumni)
  } catch (error) {
    console.error('Admin alumni fetch error:', error)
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
    const parsed = await parseJsonBody(request, alumniUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const alumni = await db.alumni.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'alumni',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: alumni.name },
    })

    return NextResponse.json(alumni)
  } catch (error) {
    console.error('Admin alumni update error:', error)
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
    await db.alumni.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'alumni',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Alumni berhasil dihapus' })
  } catch (error) {
    console.error('Admin alumni delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
