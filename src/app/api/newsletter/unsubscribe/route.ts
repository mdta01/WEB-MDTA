import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'

/**
 * GET /api/newsletter/unsubscribe?token=<32-char-hex>
 *
 * One-click unsubscribe — designed to be opened directly from a link
 * (e.g. footer of a future newsletter email, or copied from admin panel).
 * Returns a small standalone HTML page (self-contained, inline styles,
 * emerald brand colors) confirming the action — no app routes needed.
 *
 * POST /api/newsletter/unsubscribe  { token }
 * JSON variant for programmatic use (admin tools / API consumers).
 *
 * Semantics:
 * - Valid token          → status = 'unsubscribed' (row kept so re-subscribing
 *                          via the website reactivates the same record).
 * - Unknown/expired/used → friendly invalid-link page (idempotent, no error).
 */

const tokenSchema = z.object({
  token: z.string().trim().regex(/^[a-f0-9]{32}$/i, 'Token tidak valid'),
})

// ============ HTML response helper ============

function htmlResponse(title: string, message: string, ok: boolean): NextResponse {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://madinmu.my.id'
  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${title}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #f5f3ef 0%, #eef2ef 100%);
    padding: 24px; color: #1b1c1a;
  }
  .card {
    background: #ffffff; border-radius: 20px; max-width: 420px; width: 100%;
    padding: 40px 32px; text-align: center;
    box-shadow: 0 20px 50px rgba(0, 53, 39, 0.12), 0 2px 8px rgba(0, 53, 39, 0.06);
    border-top: 4px solid ${ok ? '#cca72f' : '#ba1a1a'};
  }
  .icon {
    width: 72px; height: 72px; margin: 0 auto 20px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; font-size: 34px;
    background: ${ok ? 'rgba(204, 167, 47, 0.14)' : 'rgba(186, 26, 26, 0.10)'};
  }
  h1 { font-size: 20px; color: #003527; margin-bottom: 10px; line-height: 1.3; }
  p { font-size: 14px; color: #404944; line-height: 1.6; margin-bottom: 24px; }
  a.btn {
    display: inline-block; background: #003527; color: #ffffff; text-decoration: none;
    padding: 12px 28px; border-radius: 12px; font-weight: 600; font-size: 14px;
    transition: background 0.2s;
  }
  a.btn:hover { background: #064e3b; }
  .brand { margin-top: 20px; font-size: 11px; color: #8a918c; letter-spacing: 0.04em; }
</style>
</head>
<body>
  <main class="card" role="main">
    <div class="icon">${ok ? '&#10003;' : '&#9888;'}</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a class="btn" href="${siteUrl}">Kembali ke Website</a>
    <p class="brand">MDTA MIFTAHUL ULUM 01</p>
  </main>
</body>
</html>`

  return new NextResponse(html, {
    status: ok ? 200 : 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

// ============ Core unsubscribe logic ============

async function unsubscribeByToken(token: string): Promise<boolean> {
  const subscriber = await db.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
  })
  if (!subscriber) return false

  // Idempotent — unsubscribing twice is fine, still report success.
  if (subscriber.status !== 'unsubscribed') {
    await db.newsletterSubscriber.update({
      where: { unsubscribeToken: token },
      data: { status: 'unsubscribed' },
    })
  }
  return true
}

// ============ Handlers ============

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token') || ''
    const parsed = tokenSchema.safeParse({ token })
    if (!parsed.success) {
      return htmlResponse(
        'Tautan Tidak Valid',
        'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.',
        false,
      )
    }

    const found = await unsubscribeByToken(parsed.data.token)
    if (!found) {
      return htmlResponse(
        'Tautan Tidak Valid',
        'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.',
        false,
      )
    }

    return htmlResponse(
      'Berhasil Berhenti Berlangganan',
      'Anda tidak akan lagi menerima email newsletter dari kami. Anda bisa berlangganan kembali kapan saja melalui website.',
      true,
    )
  } catch (error) {
    console.error('Newsletter unsubscribe (GET) error:', error)
    return htmlResponse('Terjadi Kesalahan', 'Terjadi kesalahan server. Silakan coba lagi.', false)
  }
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Format permintaan tidak valid' }, { status: 400 })
    }

    const parsed = tokenSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Token tidak valid' }, { status: 400 })
    }

    const found = await unsubscribeByToken(parsed.data.token)
    if (!found) {
      return NextResponse.json({ error: 'Token tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({
      message: 'Berhasil berhenti berlangganan.',
      unsubscribed: true,
    })
  } catch (error) {
    console.error('Newsletter unsubscribe (POST) error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
