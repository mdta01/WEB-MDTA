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
    const message = await db.contactMessage.update({
      where: { id },
      data: { isRead: true },
    })

    await logAudit({
      action: 'update',
      entity: 'contact',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { isRead: true },
    })

    return NextResponse.json(message)
  } catch (error) {
    console.error('Admin contact message update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
