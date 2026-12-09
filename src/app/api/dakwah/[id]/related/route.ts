import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/dakwah/[id]/related?limit=4
 *
 * Mengembalikan dakwah terkait (same category) untuk artikel dakwah dengan
 * id tertentu. Jika jumlah hasil sama-kategori kurang dari `limit` (atau
 * artikel sumber tidak punya kategori), di-backfill dengan dakwah terbaru
 * yang sudah dipublikasikan (mengecualikan sumber + hasil terkumpul)
 * supaya slot "Dakwah Terkait" selalu penuh.
 *
 * Publik, tanpa auth. Hanya mengembalikan field ringkas (tanpa content)
 * agar payload tetap kecil untuk daftar kartu terkait di sisi klien.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const rawLimit = Number.parseInt(searchParams.get('limit') || '4', 10)
    const limit = Math.min(Math.max(Number.isNaN(rawLimit) ? 4 : rawLimit, 1), 8)

    // Cari artikel sumber untuk mendapatkan kategorinya.
    const source = await db.dakwah.findUnique({
      where: { id },
      select: { id: true, category: true },
    })

    if (!source) {
      return NextResponse.json([])
    }

    const select = {
      id: true,
      title: true,
      content: true,
      category: true,
      author: true,
      videoUrl: true,
      image: true,
      createdAt: true,
      updatedAt: true,
    } as const

    const related: Array<{
      id: string
      title: string
      content: string
      category: string
      author: string | null
      videoUrl: string | null
      image: string | null
      createdAt: Date
      updatedAt: Date
    }> = []

    // 1) Dakwah dengan kategori yang sama, exclude sumber.
    if (source.category) {
      const sameCategory = await db.dakwah.findMany({
        where: {
          isPublished: true,
          id: { not: source.id },
          category: source.category,
        },
        orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        select,
      })
      related.push(...sameCategory)
    }

    // 2) Backfill dengan dakwah terbaru bila slot belum penuh.
    if (related.length < limit) {
      const excludeIds = [source.id, ...related.map((r) => r.id)]
      const backfill = await db.dakwah.findMany({
        where: {
          isPublished: true,
          id: { notIn: excludeIds },
        },
        orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        take: limit - related.length,
        select,
      })
      related.push(...backfill)
    }

    return NextResponse.json(related)
  } catch (error) {
    console.error('Related dakwah fetch error:', error)
    return NextResponse.json([])
  }
}
