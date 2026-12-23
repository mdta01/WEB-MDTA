// Durable login rate limiting backed by the AuditLog table.
// In-memory counters are useless here: Vercel serverless runs multiple
// instances, so failure counts must live in the shared database.
import { db } from '@/lib/db'

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 5

// Counts failed login attempts in the last 15 minutes that match either the
// attempted username OR the client IP (for login_failed rows the attempted
// username is stored in the adminName field).
export async function countRecentLoginFailures(username: string, ip: string): Promise<number> {
  try {
    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS)
    return await db.auditLog.count({
      where: {
        action: 'login_failed',
        createdAt: { gte: since },
        OR: [{ adminName: username }, { ip }],
      },
    })
  } catch (error) {
    // Fail-open: if the AuditLog table is missing or the DB is unreachable,
    // never block login because of the rate limiter itself.
    console.error('countRecentLoginFailures failed:', error)
    return 0
  }
}

export async function isLoginRateLimited(username: string, ip: string): Promise<boolean> {
  try {
    const count = await countRecentLoginFailures(username, ip)
    return count >= RATE_LIMIT_MAX_FAILURES
  } catch (error) {
    // Fail-open on any error so login never breaks.
    console.error('isLoginRateLimited failed:', error)
    return false
  }
}

export async function recordLoginFailed(
  attemptedUsername: string,
  ip: string,
  userAgent?: string
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        action: 'login_failed',
        entity: 'auth',
        adminName: attemptedUsername,
        ip,
        meta: JSON.stringify({ userAgent: userAgent?.slice(0, 200) }),
      },
    })
  } catch (error) {
    // Fail-silent: audit logging must not break the login flow.
    console.error('recordLoginFailed failed:', error)
  }
}

export async function recordLoginSuccess(
  adminName: string,
  ip: string,
  userAgent?: string
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        action: 'login_success',
        entity: 'auth',
        adminName,
        ip,
        meta: JSON.stringify({ userAgent: userAgent?.slice(0, 200) }),
      },
    })
  } catch (error) {
    // Fail-silent: audit logging must not break the login flow.
    console.error('recordLoginSuccess failed:', error)
  }
}

// Parses the first entry of 'x-forwarded-for' (set by Vercel/CDN proxies),
// falls back to 'unknown', and truncates to fit the AuditLog.ip VarChar(64).
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (!forwarded) return 'unknown'
  const first = forwarded.split(',')[0]?.trim()
  if (!first) return 'unknown'
  return first.slice(0, 64)
}
