const enc = new TextEncoder()

export const PBKDF2_ITERATIONS = 100_000 // batas maksimum Cloudflare Workers
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30

export function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

export function fromB64(b64: string): Uint8Array {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

const toB64Url = (buf: ArrayBuffer | Uint8Array) =>
  toB64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const fromB64Url = (s: string) =>
  fromB64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4))

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
}

/** Format: pbkdf2$<iter>$<saltB64>$<hashB64> */
export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(password, salt, iterations)
  return `pbkdf2$${iterations}$${toB64(salt)}$${toB64(hash)}`
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = (stored || '').split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 1_000_000) return false
  try {
    const hash = await derive(password, fromB64(parts[2]), iterations)
    return timingSafeEqual(new Uint8Array(hash), fromB64(parts[3]))
  } catch {
    return false
  }
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function signSession(secret: string, maxAgeSec = SESSION_MAX_AGE, now = Date.now()): Promise<string> {
  const payload = toB64Url(enc.encode(JSON.stringify({ exp: Math.floor(now / 1000) + maxAgeSec })))
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(payload))
  return `${payload}.${toB64Url(sig)}`
}

export async function verifySession(secret: string, token: string | undefined, now = Date.now()): Promise<boolean> {
  if (!secret || !token) return false
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return false
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64Url(sig), enc.encode(payload))
    if (!ok) return false
    const { exp } = JSON.parse(new TextDecoder().decode(fromB64Url(payload)))
    return typeof exp === 'number' && exp * 1000 > now
  } catch {
    return false
  }
}

export function validatePasswordChange(
  currentPassword: string,
  newPassword: string,
  confirmPassword?: string,
): { field: string; message: string } | null {
  if (!currentPassword) {
    return { field: 'current_password', message: 'Sandi lama wajib diisi' }
  }
  if (!newPassword || newPassword.length < 8) {
    return { field: 'new_password', message: 'Sandi baru minimal 8 karakter' }
  }
  if (newPassword.length > 128) {
    return { field: 'new_password', message: 'Sandi baru maksimal 128 karakter' }
  }
  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    return { field: 'confirm_password', message: 'Konfirmasi sandi baru tidak cocok' }
  }
  if (newPassword === currentPassword) {
    return { field: 'new_password', message: 'Sandi baru tidak boleh sama dengan sandi lama' }
  }
  return null
}
