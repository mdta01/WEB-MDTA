import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword, hashPassword, setAdminSession } from '@/lib/auth'
import {
  getClientIp,
  isLoginRateLimited,
  recordLoginFailed,
  recordLoginSuccess,
} from '@/lib/rate-limit'

// Force Node.js runtime (not Edge) for Prisma + bcrypt compatibility
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Legacy SHA-256 hex hashes (64 chars) are transparently upgraded to bcrypt
const LEGACY_SHA256_RE = /^[0-9a-f]{64}$/i

export async function POST(request: NextRequest) {
  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { error: 'Username dan password harus diisi' },
        { status: 400 }
      )
    }

    const { username, password } = (body ?? {}) as {
      username?: unknown
      password?: unknown
    }

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      username.trim().length < 1 ||
      username.trim().length > 100 ||
      password.trim().length < 1 ||
      password.trim().length > 200
    ) {
      return NextResponse.json(
        { error: 'Username dan password harus diisi' },
        { status: 400 }
      )
    }

    const attemptedUsername = username.trim()
    const attemptedPassword = password.trim()

    const ip = getClientIp(request.headers)
    const userAgent = request.headers.get('user-agent') ?? undefined

    if (await isLoginRateLimited(attemptedUsername, ip)) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
        { status: 429 }
      )
    }

    // Test database connection first with a clear error if it fails
    let admin
    try {
      admin = await db.admin.findUnique({
        where: { username: attemptedUsername },
      })
    } catch (dbError) {
      console.error('Database query error in login:', dbError)
      const errMsg = dbError instanceof Error ? dbError.message : String(dbError)
      // Return a helpful error that indicates database issue
      return NextResponse.json(
        {
          error: 'Database belum siap. Kemungkinan tabel belum dibuat atau database belum di-seed. Jalankan: npx prisma db push && npx tsx prisma/seed.ts',
          debug: process.env.NODE_ENV === 'development' ? errMsg : undefined,
          hint: 'Cek /api/health untuk diagnosis lengkap',
        },
        { status: 500 }
      )
    }

    const isValid = admin
      ? await verifyPassword(attemptedPassword, admin.password)
      : false
    if (!admin || !isValid) {
      await recordLoginFailed(attemptedUsername, ip, userAgent)
      return NextResponse.json(
        { error: 'Username atau password salah' },
        { status: 401 }
      )
    }

    // Transparently upgrade legacy SHA-256 password to bcrypt.
    // Upgrade failure must NOT block login.
    if (LEGACY_SHA256_RE.test(admin.password)) {
      try {
        const bcryptHash = await hashPassword(attemptedPassword)
        await db.admin.update({
          where: { id: admin.id },
          data: { password: bcryptHash },
        })
        admin.password = bcryptHash
      } catch (upgradeError) {
        console.error('Legacy password upgrade failed:', upgradeError)
      }
    }

    await recordLoginSuccess(admin.username, ip, userAgent)
    await setAdminSession()

    return NextResponse.json({
      message: 'Login berhasil',
      admin: { id: admin.id, username: admin.username, name: admin.name, role: admin.role },
    })
  } catch (error) {
    console.error('Login error:', error)
    const errMsg = error instanceof Error ? error.message : String(error)
    return NextResponse.json(
      {
        error: 'Terjadi kesalahan server',
        debug: process.env.NODE_ENV === 'development' ? errMsg : undefined,
        hint: 'Cek /api/health untuk diagnosis',
      },
      { status: 500 }
    )
  }
}
