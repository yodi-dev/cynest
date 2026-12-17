import { Hono } from 'hono'
import { deleteCookie, setCookie } from 'hono/cookie'
import type { AppContext } from '../../env'
import { hashPassword, SESSION_MAX_AGE, signSession, validatePasswordChange, verifyPassword } from '../../lib/auth'
import { SESSION_COOKIE } from '../../lib/guard'
import { nowIso } from '../../lib/mappers'
import { rateLimit } from '../../lib/rateLimit'
import { ValidationError } from '../../lib/validate'

const SHORT_SESSION_MAX_AGE = 60 * 60 * 12
const ADMIN_PASSWORD_KEY = 'admin_password_hash'

async function resolveAdminPasswordHash(db: D1Database, fallbackHash: string): Promise<string> {
  const row = await db
    .prepare('SELECT value FROM studio_settings WHERE key = ?')
    .bind(ADMIN_PASSWORD_KEY)
    .first<{ value: string }>()
  return row?.value || fallbackHash
}

export const authRoutes = new Hono<AppContext>()

authRoutes.post('/login', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local'
  if (!(await rateLimit(c.env.DB, `login:${ip}`, 5, 15 * 60))) {
    return c.json({ error: { code: 'rate_limited', message: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' } }, 429)
  }
  const body = await c.req.json<{ password?: string; remember?: boolean }>().catch(() => ({ password: '', remember: false }))
  const storedHash = await resolveAdminPasswordHash(c.env.DB, c.env.ADMIN_PASSWORD_HASH)
  const ok = body.password ? await verifyPassword(body.password, storedHash) : false
  if (!ok) return c.json({ error: { code: 'invalid_credentials', message: 'Password salah' } }, 401)

  // Ingat saya: cookie persisten 30 hari. Tanpa itu: cookie sesi (hilang saat browser ditutup), token berlaku maks 12 jam.
  const remember = body.remember === true
  const token = await signSession(c.env.SESSION_SECRET, remember ? SESSION_MAX_AGE : SHORT_SESSION_MAX_AGE)
  const secure = new URL(c.req.url).protocol === 'https:'
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    path: '/',
    ...(remember ? { maxAge: SESSION_MAX_AGE } : {}),
  })
  return c.json({ ok: true })
})

authRoutes.post('/change-password', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local'
  if (!(await rateLimit(c.env.DB, `change_pw:${ip}`, 5, 15 * 60))) {
    return c.json({ error: { code: 'rate_limited', message: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' } }, 429)
  }
  const body = await c.req
    .json<{ current_password?: string; new_password?: string; confirm_password?: string }>()
    .catch(() => ({ current_password: '', new_password: '', confirm_password: undefined }))

  const current = body.current_password ?? ''
  const next = body.new_password ?? ''
  const confirm = body.confirm_password

  const invalid = validatePasswordChange(current, next, confirm)
  if (invalid) throw new ValidationError(invalid.field, invalid.message)

  const storedHash = await resolveAdminPasswordHash(c.env.DB, c.env.ADMIN_PASSWORD_HASH)
  const ok = await verifyPassword(current, storedHash)
  if (!ok) {
    return c.json({ error: { code: 'invalid_credentials', message: 'Sandi lama tidak sesuai' } }, 401)
  }

  const newHash = await hashPassword(next)
  await c.env.DB.prepare(
    'INSERT INTO studio_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
  )
    .bind(ADMIN_PASSWORD_KEY, newHash, nowIso())
    .run()

  return c.json({ ok: true })
})

authRoutes.post('/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  return c.json({ ok: true })
})

authRoutes.get('/me', (c) => c.json({ ok: true })) // guard sudah memverifikasi sesi
