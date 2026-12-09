import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST/GET /api/admin/migrate-announcement-category
 *
 * One-time schema migration for revision #7 (Wali Santri announcement
 * categories): adds the "category" column to the "Announcement" table on the
 * production database (Neon Postgres). Idempotent — safe to run multiple times.
 *
 * Trigger after deploying a commit that adds the category column:
 *   POST https://<domain>/api/admin/migrate-announcement-category  (with admin session)
 * or simply open the URL in a browser while logged in to the admin panel.
 *
 * Default value: 'umum' (matches prisma schema default).
 */
async function runMigration() {
  const results: string[] = []

  try {
    await db.$executeRaw`ALTER TABLE "Announcement" ADD COLUMN IF NOT EXISTS "category" VARCHAR(30) DEFAULT 'umum'`
    results.push('✅ Announcement.category column added (or already exists)')
  } catch (e) {
    results.push(
      `⚠️ Announcement.category: ${e instanceof Error ? e.message : 'exists or error'}`
    )
  }

  return results
}

async function handle(request: NextRequest) {
  try {
    const isAuth = await isAdminAuthenticated()
    if (!isAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const results = await runMigration()
    return NextResponse.json({
      message: 'Migrasi kategori pengumuman selesai',
      results,
    })
  } catch (error) {
    console.error('Migrate announcement-category error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  return handle(request)
}

export async function GET(request: NextRequest) {
  return handle(request)
}
