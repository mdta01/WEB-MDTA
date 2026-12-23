// Password hashing utilities for seed scripts.
// New passwords are hashed with bcrypt (cost 10). Rows hashed with legacy
// SHA-256 hex (64 chars) remain verifiable so existing DB entries keep working.
import bcrypt from 'bcryptjs'

const LEGACY_SHA256_RE = /^[0-9a-f]{64}$/i

async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(value)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function hash(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verify(password: string, hashed: string): Promise<boolean> {
  if (LEGACY_SHA256_RE.test(hashed)) {
    // Legacy SHA-256 hash (existing seeded rows)
    return (await sha256Hex(password)) === hashed
  }
  try {
    return await bcrypt.compare(password, hashed)
  } catch {
    // Malformed/non-bcrypt hash: treat as verification failure
    return false
  }
}
