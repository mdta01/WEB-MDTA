import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { parseJsonBody, titleSchema, urlSchema } from '@/lib/validation'

const downloadCreateSchema = z.object({
  title: titleSchema(),
  fileUrl: urlSchema,
  category: z.string().trim().max(30).optional(),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const downloads = await db.download.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(downloads)
  } catch (error) {
    console.error('Admin downloads fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, downloadCreateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const download = await db.download.create({
      data: {
        title: body.title,
        fileUrl: body.fileUrl,
        category: body.category || 'formulir',
      },
    })

    await logAudit({
      action: 'create',
      entity: 'download',
      entityId: download.id,
      ip: getClientIp(request.headers),
      meta: { title: download.title },
    })

    return NextResponse.json(download, { status: 201 })
  } catch (error) {
    console.error('Admin download create error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
