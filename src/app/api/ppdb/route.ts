import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * POST /api/ppdb
 *
 * Public endpoint for submitting PPDB (student registration) form.
 * No auth required — anyone can submit.
 *
 * Handles both:
 * 1. New schema (with kkUrl, aktaUrl, fotoUrl for file uploads)
 * 2. Legacy schema (without those columns — falls back gracefully)
 *
 * If the new columns don't exist in the DB yet, the file URLs are
 * silently dropped (registration still succeeds, just without berkas URLs).
 * Admin can run /api/admin/migrate-ppdb to add the columns.
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Required fields: name, birthPlace, birthDate
    if (!body.name || !body.birthPlace || !body.birthDate) {
      return NextResponse.json(
        { error: 'Nama, tempat lahir, dan tanggal lahir harus diisi' },
        { status: 400 }
      )
    }

    // Helper: convert date string to Date or null
    const parseDate = (val: string | undefined | null): Date | null => {
      if (!val) return null
      const d = new Date(val)
      return isNaN(d.getTime()) ? null : d
    }

    // Build base data object (fields that definitely exist in DB)
    const baseData = {
      // A. Data Calon Santri
      name: body.name,
      nik: body.nik || null,
      nokk: body.nokk || null,
      birthPlace: body.birthPlace,
      birthDate: new Date(body.birthDate),
      gender: body.gender || null,
      // B. Asal Sekolah
      previousSchool: body.previousSchool || null,
      schoolClass: body.schoolClass || null,
      schoolAddress: body.schoolAddress || null,
      // C. Data Ayah
      fatherName: body.fatherName || null,
      fatherStatus: body.fatherStatus || null,
      fatherNik: body.fatherNik || null,
      fatherBirthPlace: body.fatherBirthPlace || null,
      fatherBirthDate: parseDate(body.fatherBirthDate),
      fatherEducation: body.fatherEducation || null,
      fatherJob: body.fatherJob || null,
      fatherAddress: body.fatherAddress || null,
      fatherPhone: body.fatherPhone || null,
      // C. Data Ibu
      motherName: body.motherName || null,
      motherStatus: body.motherStatus || null,
      motherNik: body.motherNik || null,
      motherBirthPlace: body.motherBirthPlace || null,
      motherBirthDate: parseDate(body.motherBirthDate),
      motherEducation: body.motherEducation || null,
      motherJob: body.motherJob || null,
      motherAddress: body.motherAddress || null,
      motherPhone: body.motherPhone || null,
      // Legacy (backward compat — map father phone/name to parent fields)
      parentName: body.fatherName || body.motherName || null,
      parentPhone: body.contactPhone || body.fatherPhone || body.motherPhone || null,
      address: body.address || body.fatherAddress || body.motherAddress || null,
    }

    /** Kolom perluasan borang (26 Des 2026) — boleh belum ada di DB. */
    const expandedData = {
      nisn: typeof body.nisn === 'string' && body.nisn ? body.nisn : null,
      siblingsCount:
        Number.isFinite(Number(body.siblingsCount)) && body.siblingsCount !== null && body.siblingsCount !== ''
          ? Math.max(0, Math.floor(Number(body.siblingsCount)))
          : null,
      childOrder:
        Number.isFinite(Number(body.childOrder)) && body.childOrder !== null && body.childOrder !== ''
          ? Math.max(1, Math.floor(Number(body.childOrder)))
          : null,
      guardianName: body.guardianName || null,
      guardianNik: body.guardianNik || null,
      guardianBirthPlace: body.guardianBirthPlace || null,
      guardianBirthDate: parseDate(body.guardianBirthDate),
      guardianEducation: body.guardianEducation || null,
      guardianJob: body.guardianJob || null,
      guardianAddress: body.guardianAddress || null,
      housingStatus: body.housingStatus || null,
      livingWith: body.livingWith || null,
      contactPhone: body.contactPhone || null,
    }

    // Try to create with new fields (kkUrl, aktaUrl, fotoUrl + perluasan
    // borang). Bila kolom belum ada di DB, ulangi tanpa kolom baru
    // (graceful degradation — kiriman tidak pernah gagal karena kolom;
    // admin tinggal menjalankan scripts/ppdb-neon-perluasan.sql).
    // If the DB doesn't have these columns yet, catch the error and retry
    // without them (graceful degradation).
    let registration
    try {
      registration = await db.pPDBRegistration.create({
        data: {
          ...baseData,
          ...expandedData,
          // Berkas persyaratan (URL Cloudinary / PDF hasil scan)
          kkUrl: typeof body.kkUrl === 'string' && body.kkUrl ? body.kkUrl : null,
          aktaUrl: typeof body.aktaUrl === 'string' && body.aktaUrl ? body.aktaUrl : null,
          fotoUrl: typeof body.fotoUrl === 'string' && body.fotoUrl ? body.fotoUrl : null,
        },
      })
    } catch (innerError) {
      // If error is about missing column, retry without the new fields
      const errMsg = innerError instanceof Error ? innerError.message : String(innerError)
      if (
        errMsg.includes('column') ||
        errMsg.includes('does not exist') ||
        /nisn|siblingsCount|childOrder|guardian|housingStatus|livingWith|contactPhone|kkUrl|aktaUrl|fotoUrl/.test(errMsg)
      ) {
        // Kolom belum ada — buat tanpa kolom perluasan (kiriman tetap sah).
        console.warn('PPDB: kolom perluasan belum ada di DB. Membuat tanpa kolom baru. Jalankan scripts/ppdb-neon-perluasan.sql.')
        registration = await db.pPDBRegistration.create({
          data: {
            ...baseData,
            kkUrl: typeof body.kkUrl === 'string' && body.kkUrl ? body.kkUrl : null,
            aktaUrl: typeof body.aktaUrl === 'string' && body.aktaUrl ? body.aktaUrl : null,
            fotoUrl: typeof body.fotoUrl === 'string' && body.fotoUrl ? body.fotoUrl : null,
          },
        })
      } else {
        // Different error — rethrow
        throw innerError
      }
    }

    return NextResponse.json(registration, { status: 201 })
  } catch (error) {
    console.error('PPDB registration create error:', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    )
  }
}
