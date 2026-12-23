import { db } from '@/lib/db'

const MAX_META_LENGTH = 2000
const MAX_IP_LENGTH = 64

export interface AuditLogEntry {
  action: string
  entity: string
  entityId?: string | null
  adminName?: string | null
  ip?: string | null
  meta?: Record<string, unknown> | null
}

/**
 * Extracts the client IP from request headers.
 * Uses the first entry of x-forwarded-for (trimmed); falls back to 'unknown'.
 * Truncated to 64 chars to fit the AuditLog.ip column.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (!forwarded) return 'unknown'
  const first = forwarded.split(',')[0]?.trim() ?? ''
  if (!first) return 'unknown'
  return first.slice(0, MAX_IP_LENGTH)
}

/**
 * Writes an audit trail row (AuditLog). Never throws: the whole body is
 * wrapped in try/catch and failures are only logged, so an audit write can
 * never block the mutation that triggered it.
 */
export async function logAudit(entry: AuditLogEntry): Promise<void> {
  try {
    const meta = JSON.stringify(entry.meta ?? null).slice(0, MAX_META_LENGTH)
    await db.auditLog.create({
      data: {
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        adminName: entry.adminName ?? null,
        ip: entry.ip ?? null,
        meta,
      },
    })
  } catch (error) {
    console.error('Failed to write audit log:', error)
  }
}
