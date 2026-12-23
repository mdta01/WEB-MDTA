import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'

/**
 * Admin newsletter management — requires admin session cookie.
 *
 * GET    /api/admin/newsletter          → subscribers list + aggregate stats
 * POST   /api/admin/newsletter          → manual add (source: 'admin')
 * PATCH  /api/admin/newsletter          → toggle status { id, status }
 * DELETE /api/admin/newsletter?id=...   → remove subscriber permanently
 */

const addSchema = z.object({
  email: z.email('Format email tidak valid').trim().toLowerCase().max(255),
  name: z.string().trim().max(100).optional().or(z.literal('')),
})

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['active', 'unsubscribed']),
})

// ============ GET — list + stats ============

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const [subscribers, total, active, unsubscribed, thisMonthStart] = await Promise.all([
      db.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } }),
      db.newsletterSubscriber.count(),
      db.newsletterSubscriber.count({ where: { status: 'active' } }),
      db.newsletterSubscriber.count({ where: { status: 'unsubscribed' } }),
      // First day of current month (server time) as ISO date
      Promise.resolve(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    ])

    const thisMonth = await db.newsletterSubscriber.count({
      where: { createdAt: { gte: thisMonthStart } },
    })

    return NextResponse.json({
      subscribers,
      stats: { total, active, unsubscribed, thisMonth },
    })
  } catch (error) {
    console.error('Admin newsletter fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// ============ POST — manual add (admin) ============

export async function POST(req: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Format permintaan tidak valid' }, { status: 400 })
    }

    const parsed = addSchema.safeParse(body)
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message || 'Data tidak valid'
      return NextResponse.json({ error: first }, { status: 400 })
    }

    const { email, name } = parsed.data
    const existing = await db.newsletterSubscriber.findUnique({ where: { email } })

    if (existing) {
      // Re-activate if previously unsubscribed; otherwise inform admin.
      if (existing.status === 'unsubscribed') {
        const updated = await db.newsletterSubscriber.update({
          where: { email },
          data: { status: 'active', name: name || existing.name, source: 'admin' },
        })
        await logAudit({
          action: 'update',
          entity: 'newsletter',
          entityId: updated.id,
          ip: getClientIp(req.headers),
          meta: { email: updated.email, reactivated: true },
        })
        return NextResponse.json({ subscriber: updated, reactivated: true }, { status: 200 })
      }
      return NextResponse.json(
        { error: 'Email sudah terdaftar' },
        { status: 409 },
      )
    }

    const subscriber = await db.newsletterSubscriber.create({
      data: {
        email,
        name: name || null,
        status: 'active',
        unsubscribeToken: randomBytes(16).toString('hex'),
        source: 'admin',
      },
    })

    await logAudit({
      action: 'create',
      entity: 'newsletter',
      entityId: subscriber.id,
      ip: getClientIp(req.headers),
      meta: { email: subscriber.email },
    })

    return NextResponse.json({ subscriber }, { status: 201 })
  } catch (error) {
    console.error('Admin newsletter add error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// ============ PATCH — toggle status ============

export async function PATCH(req: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Format permintaan tidak valid' }, { status: 400 })
    }

    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data tidak valid' }, { status: 400 })
    }

    const subscriber = await db.newsletterSubscriber.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
    })

    await logAudit({
      action: 'update',
      entity: 'newsletter',
      entityId: subscriber.id,
      ip: getClientIp(req.headers),
      meta: { email: subscriber.email, status: subscriber.status },
    })

    return NextResponse.json({ subscriber })
  } catch (error) {
    console.error('Admin newsletter patch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// ============ DELETE — remove permanently ============

export async function DELETE(req: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const id = req.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'Parameter id wajib diisi' }, { status: 400 })
    }

    await db.newsletterSubscriber.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'newsletter',
      entityId: id,
      ip: getClientIp(req.headers),
    })

    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error('Admin newsletter delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
