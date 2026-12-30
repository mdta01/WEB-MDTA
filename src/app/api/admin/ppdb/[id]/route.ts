import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/auth'
import { getClientIp, logAudit } from '@/lib/audit'
import { parseJsonBody } from '@/lib/validation'

const ppdbStatusSchema = z.object({
  status: z.string().trim().min(1, 'wajib diisi').max(20),
})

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
    const parsed = await parseJsonBody(request, ppdbStatusSchema)
    if (!parsed.ok) return parsed.response

    const registration = await db.pPDBRegistration.update({
      where: { id },
      data: { status: parsed.data.status },
    })

    await logAudit({
      action: 'update',
      entity: 'ppdb_registration',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { name: registration.name, status: registration.status },
    })

    return NextResponse.json(registration)
  } catch (error) {
    console.error('Admin PPDB update error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

/**
 * DELETE /api/admin/ppdb/:id — hapus kiriman spam/uji.
 *
 * Mengikuti perilaku SIMADIN (`DELETE /api/ppdb/registrations/:id`, 1.1.5):
 * panitia bisa membersihkan kiriman spam/uji dari panel admin. Tidak ada
 * undo — setiap hapus tercatat di audit log.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated()
    if (!authenticated) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 })
    }

    const { id } = await params
    const deleted = await db.pPDBRegistration.delete({ where: { id } })

    await logAudit({
      action: 'delete',
      entity: 'ppdb_registration',
      entityId: id,
      ip: getClientIp(request.headers),
      meta: { name: deleted.name },
    })

    return NextResponse.json({ ok: true, id })
  } catch (error) {
    console.error('Admin PPDB delete error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
