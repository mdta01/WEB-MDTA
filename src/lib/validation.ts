import { z } from 'zod'
import { NextResponse } from 'next/server'

// ===== Reusable field schemas =====

/** Required identifier (Prisma cuid / route param). */
export const idSchema = z.string().min(1, 'wajib diisi').max(100)

/** Required short title/name, trimmed. */
export function titleSchema(max = 255) {
  return z.string().trim().min(1, 'wajib diisi').max(max, `maksimal ${max} karakter`)
}

/**
 * Trimmed long-form text. Required (min 1 char) by default;
 * pass { required: false } to get the optional variant.
 * Overloads keep the inferred output exactly `string` (required)
 * or `string | undefined` (optional) — no accidental `undefined` union.
 */
export function textSchema(max?: number): z.ZodString
export function textSchema(max: number | undefined, options: { required: false }): z.ZodOptional<z.ZodString>
export function textSchema(max = 5000, options: { required?: boolean } = {}) {
  const { required = true } = options
  const schema = z.string().trim().max(max, `maksimal ${max} karakter`)
  return required ? schema.min(1, 'wajib diisi') : schema.optional()
}

/**
 * Trimmed text that preserves an explicit null — intended for update
 * payloads, where the admin UI sends null to clear a nullable column.
 */
export function nullableTextSchema(max = 5000) {
  return z
    .union([z.literal(null), z.string().trim().max(max, `maksimal ${max} karakter`)])
    .optional()
}

/** Required URL (max 500 chars, matches @db.VarChar(500)). */
export const urlSchema = z.string().trim().min(1, 'wajib diisi').max(500, 'maksimal 500 karakter')

/** Optional URL for create payloads: '' / null normalize to undefined. */
export const optionalUrlSchema = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().trim().max(500, 'maksimal 500 karakter').optional()
)

/** Optional URL for update payloads: preserves explicit null so Prisma clears the column. */
export const nullableUrlSchema = z
  .union([z.literal(null), z.string().trim().max(500, 'maksimal 500 karakter')])
  .optional()

/** Optional phone number (max 20 chars). */
export const phoneSchema = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().trim().max(20, 'maksimal 20 karakter').optional()
)

/** Optional email; '' / null treated as absent. */
export const optionalEmailSchema = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().trim().max(255, 'maksimal 255 karakter').pipe(z.email('Format email tidak valid')).optional()
)

/** Boolean flag (admin UI switches send real booleans). */
export const boolSchema = z.boolean()

/** Optional integer; '' / null treated as absent so the column is left untouched. */
export const optionalIntSchema = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.coerce.number().int('harus bilangan bulat').optional()
)

/**
 * Required datetime: ISO string or Date, passed straight into Prisma.
 * '' / null / undefined are rejected (required semantics).
 */
export const isoDateSchema = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.coerce.date()
)

/**
 * Nullable datetime for update/create payloads:
 * '' / undefined -> undefined (field skipped), null -> null (column cleared),
 * valid ISO string / Date -> Date. Invalid strings are rejected.
 */
export const nullableIsoDateSchema = z.preprocess(
  (v) => (v === '' ? undefined : v),
  z.union([z.literal(null), z.coerce.date()]).optional()
)

// ===== Body parsing =====

export type ParseResult<T> = { ok: true; data: T } | { ok: false; response: NextResponse }

/**
 * Parses and validates a JSON request body against a zod schema.
 * - Invalid JSON            -> 400 { error: 'Format JSON tidak valid' }
 * - Schema validation fails -> 400 { error: 'Data tidak valid', details: '<compact issue list>' }
 */
export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<ParseResult<T>> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Format JSON tidak valid' }, { status: 400 }),
    }
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const details = parsed.error.issues
      .slice(0, 10)
      .map((issue) => {
        const path = issue.path.length > 0 ? issue.path.map(String).join('.') : 'body'
        return `${path}: ${issue.message}`
      })
      .join('; ')
    return {
      ok: false,
      response: NextResponse.json({ error: 'Data tidak valid', details }, { status: 400 }),
    }
  }

  return { ok: true, data: parsed.data }
}
