import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { parseJsonBody } from '@/lib/validation'

const settingItemSchema = z.object({
  key: z.string().trim().min(1, 'wajib diisi').max(100),
  value: z.string().max(100000),
})

const settingsUpdateSchema = z.object({
  settings: z.array(settingItemSchema).max(500),
})

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const settings = await db.siteSetting.findMany()
    // No-cache: admin should always see fresh data (no browser/CDN cache)
    return NextResponse.json(settings, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Admin settings fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const parsed = await parseJsonBody(request, settingsUpdateSchema)
    if (!parsed.ok) return parsed.response
    const settings = parsed.data.settings

    const updates = settings.map((setting) =>
      db.siteSetting.upsert({
        where: { key: setting.key },
        update: { value: setting.value },
        create: { key: setting.key, value: setting.value },
      })
    )

    await Promise.all(updates)

    await logAudit({
      action: 'update',
      entity: 'setting',
      entityId: null,
      ip: getClientIp(request.headers),
      meta: { count: settings.length, keys: settings.map((s) => s.key) },
    })

    const updatedSettings = await db.siteSetting.findMany()
    // No-cache: ensure admin always sees the updated settings immediately
    return NextResponse.json(updatedSettings, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Admin settings update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
