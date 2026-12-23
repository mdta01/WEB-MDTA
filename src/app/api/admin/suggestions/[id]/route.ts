import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    const suggestion = await db.suggestion.update({
      where: { id },
      data: { isRead: true },
    })

    await logAudit({
      action: 'update',
      entity: 'suggestion',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { isRead: true },
    })

    return NextResponse.json(suggestion)
  } catch (error) {
    console.error('Admin suggestion update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
