import type { MiddlewareHandler } from 'hono'
import { getCookie } from 'hono/cookie'
import type { AppContext } from '../env'
import { verifySession } from './auth'

export const SESSION_COOKIE = 'cyn_session'

/** Melindungi /api/admin/* (kecuali login). Method non-GET wajib same-origin. */
export const adminGuard: MiddlewareHandler<AppContext> = async (c, next) => {
  const path = new URL(c.req.url).pathname
  const isLogin = path.endsWith('/admin/login')

  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    const origin = c.req.header('Origin')
    if (origin && new URL(origin).host !== new URL(c.req.url).host) {
      return c.json({ error: { code: 'forbidden_origin', message: 'Origin tidak diizinkan' } }, 403)
    }
  }
  if (isLogin) return next()

  const ok = await verifySession(c.env.SESSION_SECRET, getCookie(c, SESSION_COOKIE))
  if (!ok) return c.json({ error: { code: 'unauthorized', message: 'Silakan login' } }, 401)
  return next()
}
