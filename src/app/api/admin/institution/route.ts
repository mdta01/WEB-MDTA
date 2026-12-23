import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { parseJsonBody } from '@/lib/validation'

const institutionItemSchema = z.object({
  key: z.string().trim().min(1, 'wajib diisi').max(100),
  value: z.string().max(100000),
  label: z.string().trim().min(1, 'wajib diisi').max(255),
})

const institutionUpdateSchema = z.object({
  data: z.array(institutionItemSchema).max(500),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const institutionData = await db.institutionData.findMany()
    return NextResponse.json(institutionData)
  } catch (error) {
    console.error('Admin institution fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, institutionUpdateSchema)
    if (!parsed.ok) return parsed.response
    const items = parsed.data.data

    const updates = items.map((item) =>
      db.institutionData.upsert({
        where: { key: item.key },
        update: { value: item.value, label: item.label },
        create: { key: item.key, value: item.value, label: item.label },
      })
    )

    await Promise.all(updates)

    await logAudit({
      action: 'update',
      entity: 'institution',
      entityId: null,
      ip: getClientIp(request.headers),
      meta: { count: items.length, keys: items.map((i) => i.key) },
    })

    const updatedData = await db.institutionData.findMany()
    return NextResponse.json(updatedData)
  } catch (error) {
    console.error('Admin institution update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
