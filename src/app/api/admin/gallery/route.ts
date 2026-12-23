import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { nullableTextSchema, parseJsonBody, urlSchema, titleSchema } from '@/lib/validation'

const galleryCreateSchema = z.object({
  title: titleSchema(),
  image: urlSchema,
  category: z.string().trim().max(30).optional(),
  year: nullableTextSchema(4),
  type: z.string().trim().max(10).optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const gallery = await db.gallery.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(gallery)
  } catch (error) {
    console.error('Admin gallery fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, galleryCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const gallery = await db.gallery.create({
      data: {
        title: body.title,
        image: body.image,
        category: body.category || 'kegiatan',
        year: body.year || null,
        type: body.type || 'foto',
      },
    })

    await logAudit({
      action: 'create',
      entity: 'gallery',
      entityId: gallery.id,
      ip: getClientIp(request.headers),
      meta: { title: gallery.title },
    })

    // Note (revision #7): push notifications are scoped to Berita, Dakwah,
    // Pengumuman, Event/Kegiatan, and Pengumuman Wali Santri only.
    // Gallery uploads no longer trigger a push broadcast.

    return NextResponse.json(gallery, { status: 201 })
  } catch (error) {
    console.error('Admin gallery create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
