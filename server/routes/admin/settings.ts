import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { loadSettings, nowIso } from '../../lib/mappers'
import { str, ValidationError } from '../../lib/validate'

export const settingsRoutes = new Hono<AppContext>()

settingsRoutes.get('/', async (c) => c.json(await loadSettings(c.env.DB)))

settingsRoutes.put('/', async (c) => {
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const palette = str(b.active_palette, 'active_palette', { max: 20, required: true })
  if (palette !== 'palette-1' && palette !== 'palette-2') throw new ValidationError('active_palette', 'Palet tidak valid')
  const wa = str(b.whatsapp, 'whatsapp', { max: 20, required: true }).replace(/\D/g, '')
  if (wa.length < 9) throw new ValidationError('whatsapp', 'Nomor WhatsApp tidak valid')
  const values: Record<string, string> = {
    studio_name: str(b.studio_name, 'studio_name', { max: 80, required: true }),
    tagline: str(b.tagline, 'tagline', { max: 120 }),
    whatsapp: wa.startsWith('0') ? '62' + wa.slice(1) : wa,
    instagram: str(b.instagram, 'instagram', { max: 40 }).replace(/^@/, ''),
    address: str(b.address, 'address', { max: 160 }),
    active_palette: palette,
  }
  const now = nowIso()
  await c.env.DB.batch(
    Object.entries(values).map(([k, v]) =>
      c.env.DB.prepare(
        'INSERT INTO studio_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      ).bind(k, v, now),
    ),
  )
  return c.json(await loadSettings(c.env.DB))
})

