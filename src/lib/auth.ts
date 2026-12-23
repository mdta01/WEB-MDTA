import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'

const ADMIN_TOKEN = 'mdta-admin-token'
// Rotatable via environment. Production should set ADMIN_SESSION_TOKEN in the
// Vercel env vars to invalidate old sessions; the fallback keeps existing
// sessions alive until that value is configured.
const TOKEN_VALUE =
  process.env.ADMIN_SESSION_TOKEN || 'mdta-miftahul-ulum-01-admin-2025'

const LEGACY_SHA256_RE = /^[0-9a-f]{64}$/i

async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(value)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  if (LEGACY_SHA256_RE.test(hashed)) {
    // Legacy SHA-256 hash (rows seeded before bcrypt migration)
    return (await sha256Hex(password)) === hashed
  }
  try {
    return await bcrypt.compare(password, hashed)
  } catch {
    // Malformed/non-bcrypt hash: treat as verification failure
    return false
  }
}

export async function setAdminSession() {
  const cookieStore = await cookies()
  cookieStore.set(ADMIN_TOKEN, TOKEN_VALUE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
}

export async function clearAdminSession() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_TOKEN)
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN)
  return token?.value === TOKEN_VALUE
}
