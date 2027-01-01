import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { loadSettings, nowIso } from '../../lib/mappers'
import { optionalHttpUrl, str, ValidationError } from '../../lib/validate'

export const settingsRoutes = new Hono<AppContext>()

settingsRoutes.get('/', async (c) => c.json(await loadSettings(c.env.DB)))

settingsRoutes.put('/', async (c) => {
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const cur = await loadSettings(c.env.DB)
  const palette = b.active_palette !== undefined ? str(b.active_palette, 'active_palette', { max: 20, required: true }) : cur.active_palette
  if (palette !== 'palette-1' && palette !== 'palette-2') throw new ValidationError('active_palette', 'Palet tidak valid')
  const waSource = b.whatsapp !== undefined ? str(b.whatsapp, 'whatsapp', { max: 20, required: true }) : cur.whatsapp
  const wa = waSource.replace(/\D/g, '')
  if (wa.length < 9) throw new ValidationError('whatsapp', 'Nomor WhatsApp tidak valid')

  const opStatus = b.operational_status !== undefined ? str(b.operational_status, 'operational_status', { max: 20 }) : cur.operational_status
  if (opStatus !== 'OPEN ORDER' && opStatus !== 'FULL SLOT' && opStatus !== 'TUTUP') {
    throw new ValidationError('operational_status', 'Status operasional tidak valid')
  }

  const wpRaw = (b.workshop_photos && typeof b.workshop_photos === 'object' ? b.workshop_photos : cur.workshop_photos) as Record<string, unknown>
  const workshopPhotos = JSON.stringify({
    hero: str(wpRaw.hero ?? cur.workshop_photos.hero, 'workshop_photos.hero', { max: 300 }),
    fig1: str(wpRaw.fig1 ?? cur.workshop_photos.fig1, 'workshop_photos.fig1', { max: 300 }),
    fig2: str(wpRaw.fig2 ?? cur.workshop_photos.fig2, 'workshop_photos.fig2', { max: 300 }),
    fig3: str(wpRaw.fig3 ?? cur.workshop_photos.fig3, 'workshop_photos.fig3', { max: 300 }),
  })

  const values: Record<string, string> = {
    studio_name: b.studio_name !== undefined ? str(b.studio_name, 'studio_name', { max: 80, required: true }) : cur.studio_name,
    tagline: b.tagline !== undefined ? str(b.tagline, 'tagline', { max: 120 }) : cur.tagline,
    whatsapp: wa.startsWith('0') ? '62' + wa.slice(1) : wa,
    instagram: (b.instagram !== undefined ? str(b.instagram, 'instagram', { max: 40 }) : cur.instagram).replace(/^@/, ''),
    shopee_url: b.shopee_url !== undefined ? optionalHttpUrl(b.shopee_url, 'shopee_url', 300) : cur.shopee_url,
    address: b.address !== undefined ? str(b.address, 'address', { max: 160 }) : cur.address,
    active_palette: palette,
    operational_status: opStatus,
    hero_headline: b.hero_headline !== undefined ? str(b.hero_headline, 'hero_headline', { max: 120, required: true }) : cur.hero_headline,
    hero_subheadline: b.hero_subheadline !== undefined ? str(b.hero_subheadline, 'hero_subheadline', { max: 300, required: true }) : cur.hero_subheadline,
    marquee_text: b.marquee_text !== undefined ? str(b.marquee_text, 'marquee_text', { max: 160 }) : cur.marquee_text,
    default_lead_time: b.default_lead_time !== undefined ? str(b.default_lead_time, 'default_lead_time', { max: 100 }) : cur.default_lead_time,
    wa_checkout_template: b.wa_checkout_template !== undefined ? str(b.wa_checkout_template, 'wa_checkout_template', { max: 300 }) : cur.wa_checkout_template,
    workshop_photos_json: workshopPhotos,
    studio_email: b.studio_email !== undefined ? str(b.studio_email, 'studio_email', { max: 120 }) : cur.studio_email,
    payment_bank_info: b.payment_bank_info !== undefined ? str(b.payment_bank_info, 'payment_bank_info', { max: 300 }) : cur.payment_bank_info,
    invoice_terms: b.invoice_terms !== undefined ? str(b.invoice_terms, 'invoice_terms', { max: 400 }) : cur.invoice_terms,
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

