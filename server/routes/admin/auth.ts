import { Hono } from 'hono'
import { deleteCookie, setCookie } from 'hono/cookie'
import type { AppContext } from '../../env'
import { SESSION_MAX_AGE, signSession, verifyPassword } from '../../lib/auth'
import { SESSION_COOKIE } from '../../lib/guard'
import { rateLimit } from '../../lib/rateLimit'

const SHORT_SESSION_MAX_AGE = 60 * 60 * 12

export const authRoutes = new Hono<AppContext>()

authRoutes.post('/login', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local'
  if (!(await rateLimit(c.env.DB, `login:${ip}`, 5, 15 * 60))) {
    return c.json({ error: { code: 'rate_limited', message: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' } }, 429)
  }
  const body = await c.req.json<{ password?: string; remember?: boolean }>().catch(() => ({ password: '', remember: false }))
  const ok = body.password ? await verifyPassword(body.password, c.env.ADMIN_PASSWORD_HASH) : false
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

authRoutes.post('/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  return c.json({ ok: true })
})

authRoutes.get('/me', (c) => c.json({ ok: true })) // guard sudah memverifikasi sesi
