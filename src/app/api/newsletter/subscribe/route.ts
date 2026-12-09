import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import { db } from '@/lib/db'

/**
 * POST /api/newsletter/subscribe
 *
 * Public endpoint — wali santri / alumni / umum subscribe to the madrasah
 * newsletter with their email (name optional).
 *
 * Protections:
 * - Zod validation (email format, max lengths)
 * - Honeypot field (`website`) — bots fill hidden inputs, humans never see
 *   it. If filled we return a fake-success so bots don't learn anything.
 * - In-memory IP rate limit: max 5 requests / minute / IP (sliding window).
 *
 * Upsert semantics:
 * - New email        → create active subscriber with random unsubscribe token
 * - Already active   → friendly "already subscribed" (not an error)
 * - Was unsubscribed → reactivate (same token stays valid for consistency)
 */

const subscribeSchema = z.object({
  email: z.email('Format email tidak valid').trim().toLowerCase().max(255),
  name: z.string().trim().max(100).optional().or(z.literal('')),
  // Honeypot — must stay empty. Any value means a bot filled it; we do NOT
  // reject here (that would reveal the trap). Validation allows anything;
  // the handler below returns a fake success without touching the DB.
  website: z.string().max(200).optional().or(z.literal('')),
})

// ============ Simple in-memory rate limiter (per dev-server instance) ============
// Production note: each serverless instance has its own map — good enough as
// basic abuse protection; Neon + unique constraint are the hard guarantees.
const rateMap = new Map<string, number[]>()
const RATE_LIMIT = 5
const WINDOW_MS = 60_000

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const hits = (rateMap.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (hits.length >= RATE_LIMIT) {
    rateMap.set(ip, hits)
    return true
  }
  hits.push(now)
  rateMap.set(ip, hits)
  // Opportunistic cleanup to keep the map small
  if (rateMap.size > 1000) {
    for (const [key, times] of rateMap) {
      if (times.every((t) => now - t >= WINDOW_MS)) rateMap.delete(key)
    }
  }
  return false
}

function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}

function newToken(): string {
  return randomBytes(16).toString('hex') // 32-char hex
}

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req)
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.', code: 'rate_limited' },
        { status: 429 },
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Format permintaan tidak valid' }, { status: 400 })
    }

    const parsed = subscribeSchema.safeParse(body)
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message || 'Data tidak valid'
      return NextResponse.json({ error: first }, { status: 400 })
    }

    const { email, name, website } = parsed.data

    // Honeypot triggered → fake success (never reveal the trap to bots).
    // Don't waste a DB write either.
    if (website) {
      return NextResponse.json({ message: 'Terima kasih telah berlangganan!', subscribed: true })
    }

    const existing = await db.newsletterSubscriber.findUnique({ where: { email } })

    if (existing && existing.status === 'active') {
      return NextResponse.json(
        {
          message: 'Email ini sudah terdaftar dalam newsletter kami.',
          alreadySubscribed: true,
        },
        { status: 200 },
      )
    }

    if (existing && existing.status === 'unsubscribed') {
      // Reactivate — keep the same unsubscribe token so old links stay valid.
      await db.newsletterSubscriber.update({
        where: { email },
        data: {
          status: 'active',
          name: name || existing.name,
          source: 'website',
        },
      })
      return NextResponse.json({
        message: 'Langganan Anda berhasil diaktifkan kembali. Terima kasih!',
        reactivated: true,
      })
    }

    await db.newsletterSubscriber.create({
      data: {
        email,
        name: name || null,
        status: 'active',
        unsubscribeToken: newToken(),
        source: 'website',
      },
    })

    return NextResponse.json(
      { message: 'Terima kasih! Email Anda berhasil didaftarkan.', subscribed: true },
      { status: 201 },
    )
  } catch (error) {
    console.error('Newsletter subscribe error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
