import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { nullableTextSchema, parseJsonBody, titleSchema, urlSchema } from '@/lib/validation'

const galleryUpdateSchema = z.object({
  title: titleSchema().optional(),
  image: urlSchema.optional(),
  category: z.string().trim().max(30).optional(),
  year: nullableTextSchema(4),
  type: z.string().trim().max(10).optional(),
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
    const gallery = await db.gallery.findUnique({ where: { id } })

    if (!gallery) {
      return NextResponse.json({ error: 'Galeri tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(gallery)
  } catch (error) {
    console.error('Admin gallery fetch error:', error)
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
    const parsed = await parseJsonBody(request, galleryUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const gallery = await db.gallery.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'gallery',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: gallery.title },
    })

    return NextResponse.json(gallery)
  } catch (error) {
    console.error('Admin gallery update error:', error)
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
    await db.gallery.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'gallery',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Galeri berhasil dihapus' })
  } catch (error) {
    console.error('Admin gallery delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
