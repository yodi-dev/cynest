import { Hono } from 'hono'
import type { AppContext } from '../../env'

export const adminMediaRoutes = new Hono<AppContext>()

const MAX_BYTES = 5 * 1024 * 1024
const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }

function sniff(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'
  return null
}

adminMediaRoutes.post('/', async (c) => {
  const declared = Number(c.req.header('Content-Length') ?? 0)
  if (declared > MAX_BYTES + 64 * 1024) return c.json({ error: { code: 'too_large', message: 'File maksimal 5 MB' } }, 413)
  const form = await c.req.formData().catch(() => null)
  const file = form?.get('file') as unknown as File | string | null | undefined
  if (!file || typeof file === 'string') return c.json({ error: { code: 'bad_request', message: 'Field "file" wajib' } }, 400)
  if (file.size > MAX_BYTES) return c.json({ error: { code: 'too_large', message: 'File maksimal 5 MB' } }, 413)
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniff(bytes)
  if (!type || !EXT[type]) return c.json({ error: { code: 'unsupported_type', message: 'Hanya WebP, JPEG, atau PNG' } }, 415)

  const d = new Date()
  const key = `products/${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${EXT[type]}`
  await c.env.MEDIA.put(key, bytes, { httpMetadata: { contentType: type } })
  return c.json({ key, url: `/api/media/${key}` }, 201)
})

