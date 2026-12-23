import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { parseJsonBody, titleSchema } from '@/lib/validation'

const downloadUpdateSchema = z.object({
  title: titleSchema().optional(),
  fileUrl: z.string().trim().min(1, 'wajib diisi').max(500).optional(),
  category: z.string().trim().max(30).optional(),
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
    const download = await db.download.findUnique({ where: { id } })

    if (!download) {
      return NextResponse.json({ error: 'Download tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json(download)
  } catch (error) {
    console.error('Admin download fetch error:', error)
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
    const parsed = await parseJsonBody(request, downloadUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const download = await db.download.update({
      where: { id },
      data: body,
    })

    await logAudit({
      action: 'update',
      entity: 'download',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { title: download.title },
    })

    return NextResponse.json(download)
  } catch (error) {
    console.error('Admin download update error:', error)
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
    await db.download.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'download',
      entityId: id,
      ip: getClientIp(request.headers),
    })

    return NextResponse.json({ message: 'Download berhasil dihapus' })
  } catch (error) {
    console.error('Admin download delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
