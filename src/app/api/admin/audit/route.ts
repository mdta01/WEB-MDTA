import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { isAdminAuthenticated } from '@/lib/auth'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 200
const MAX_FILTER_LENGTH = 50

/**
 * Deteksi error "tabel belum ada" (mis. production Neon sebelum `prisma db push`
 * menjalankan model AuditLog). Prisma mengirim kode P2021; fallback generic
 * mencocokkan pesan untuk beberapa varian driver/adapter.
 */
function isTableNotExistsError(error: unknown): boolean {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2021'
  ) {
    return true
  }
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase()
  return (
    message.includes('does not exist in the current database') ||
    (message.includes('relation') && message.includes('does not exist')) ||
    (message.includes('table') && message.includes('does not exist'))
  )
}

export async function GET(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    // --- Parse & sanitasi query params ---
    const searchParams = request.nextUrl.searchParams

    const rawLimit = Number.parseInt(searchParams.get('limit') ?? '', 10)
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, MAX_LIMIT)
        : DEFAULT_LIMIT

    const rawOffset = Number.parseInt(searchParams.get('offset') ?? '', 10)
    const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0

    const action = searchParams.get('action')?.trim().slice(0, MAX_FILTER_LENGTH) || undefined
    const entity = searchParams.get('entity')?.trim().slice(0, MAX_FILTER_LENGTH) || undefined

    const where: Prisma.AuditLogWhereInput = {
      ...(action ? { action } : {}),
      ...(entity ? { entity } : {}),
    }

    let logs: Awaited<ReturnType<typeof db.auditLog.findMany>> = []
    let total = 0

    try {
      const [foundLogs, count] = await Promise.all([
        db.auditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        db.auditLog.count({ where }),
      ])
      logs = foundLogs
      total = count
    } catch (queryError) {
      // Tabel AuditLog belum ada (production Neon sebelum schema push):
      // degrade gracefully — UI menampilkan empty state, bukan error.
      if (isTableNotExistsError(queryError)) {
        logs = []
        total = 0
      } else {
        throw queryError
      }
    }

    return NextResponse.json(
      { logs, total, limit, offset },
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      },
    )
  } catch (error) {
    console.error('Admin audit fetch error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
