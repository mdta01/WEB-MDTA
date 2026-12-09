import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST/GET /api/admin/migrate-newsletter
 *
 * One-time schema migration for the newsletter feature: creates the
 * "NewsletterSubscriber" table + unique/index constraints on the production
 * database (Neon). Idempotent — safe to run multiple times.
 *
 * Trigger after deploying a commit that adds the NewsletterSubscriber model:
 *   POST https://<domain>/api/admin/migrate-newsletter  (with admin session)
 * or simply open the URL in a browser while logged in to the admin panel.
 */
async function runMigration() {
  const results: string[] = []

  // Create NewsletterSubscriber table
  try {
    await db.$executeRaw`CREATE TABLE IF NOT EXISTS "NewsletterSubscriber" (
      "id" TEXT NOT NULL,
      "email" VARCHAR(255) NOT NULL,
      "name" VARCHAR(100),
      "status" VARCHAR(20) NOT NULL DEFAULT 'active',
      "unsubscribeToken" VARCHAR(64) NOT NULL,
      "source" VARCHAR(20) NOT NULL DEFAULT 'website',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
    )`
    results.push('✅ NewsletterSubscriber table created')
  } catch (e) {
    results.push(`⚠️ NewsletterSubscriber: ${e instanceof Error ? e.message : 'exists or error'}`)
  }

  // Unique constraints
  try {
    await db.$executeRaw`CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email")`
    results.push('✅ Unique index on email')
  } catch (e) {
    results.push(`⚠️ email index: ${e instanceof Error ? e.message : 'exists or error'}`)
  }

  try {
    await db.$executeRaw`CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_unsubscribeToken_key" ON "NewsletterSubscriber"("unsubscribeToken")`
    results.push('✅ Unique index on unsubscribeToken')
  } catch (e) {
    results.push(`⚠️ token index: ${e instanceof Error ? e.message : 'exists or error'}`)
  }

  // Status index (for active-count queries)
  try {
    await db.$executeRaw`CREATE INDEX IF NOT EXISTS "NewsletterSubscriber_status_idx" ON "NewsletterSubscriber"("status")`
    results.push('✅ Index on status')
  } catch (e) {
    results.push(`⚠️ status index: ${e instanceof Error ? e.message : 'exists or error'}`)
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
    return NextResponse.json({ message: 'Migrasi newsletter selesai', results })
  } catch (error) {
    console.error('Migrate newsletter error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  return handle(request)
}

export async function GET(request: NextRequest) {
  return handle(request)
}
