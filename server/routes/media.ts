import { Hono } from 'hono'
import type { AppContext } from '../env'

export const mediaRoutes = new Hono<AppContext>()

mediaRoutes.get('/*', async (c) => {
  const key = decodeURIComponent(new URL(c.req.url).pathname.replace(/^\/api\/media\//, ''))
  if (!key || key.includes('..')) return c.json({ error: { code: 'bad_request', message: 'Key tidak valid' } }, 400)
  const obj = await c.env.MEDIA.get(key)
  if (!obj) return c.json({ error: { code: 'not_found', message: 'Media tidak ditemukan' } }, 404)
  const headers = new Headers()
  obj.writeHttpMetadata(headers)
  headers.set('ETag', obj.httpEtag)
  headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  if (c.req.header('If-None-Match') === obj.httpEtag) return new Response(null, { status: 304, headers })
  return new Response(obj.body, { headers })
})
