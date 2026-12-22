import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso } from '../../lib/mappers'
import { bool, int, str, ValidationError } from '../../lib/validate'
import {
  calculatePricing,
  emptyCalculationItems,
  EXTRA_COST_MODES,
  LABOR_MODES,
  MACHINE_MODES,
  MATERIAL_MODES,
  normalizeName,
  PRICING_MODES,
  ROUNDING_OPTIONS,
  SHEET_CALC_MODES,
  type CalcExtraItem,
  type CalcLaborItem,
  type CalcMachineItem,
  type CalcMaterialItem,
  type CalculationItems,
  type ExtraCostMode,
  type LaborMode,
  type MachineMode,
  type MaterialMode,
  type PriceCalculation,
  type PricingMachine,
  type PricingMaterial,
  type PricingMode,
  type RoundingStep,
  type SheetCalcMode,
} from '../../../shared/pricing'

export const pricingRoutes = new Hono<AppContext>()

function optFloat(v: unknown, field: string, opts: { min?: number; max?: number } = {}): number | null {
  if (v === undefined || v === null || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n)) throw new ValidationError(field, `${field} harus berupa angka`)
  if (n < (opts.min ?? 0)) throw new ValidationError(field, `${field} minimal ${opts.min ?? 0}`)
  if (n > (opts.max ?? 1_000_000)) throw new ValidationError(field, `${field} terlalu besar`)
  return n
}

function reqFloat(v: unknown, field: string, opts: { min?: number; max?: number; fallback?: number } = {}): number {
  if ((v === undefined || v === null || v === '') && opts.fallback !== undefined) return opts.fallback
  const n = optFloat(v, field, opts)
  if (n === null) return opts.fallback ?? 0
  return n
}

function optInt(v: unknown, field: string, opts: { min?: number; max?: number } = {}): number | null {
  if (v === undefined || v === null || v === '') return null
  return int(v, field, opts)
}

function toMaterial(r: Record<string, unknown>): PricingMaterial {
  return {
    id: String(r.id),
    name: String(r.name),
    mode: String(r.mode) as MaterialMode,
    price: Number(r.price ?? 0),
    unit_label: String(r.unit_label ?? 'pcs'),
    sheet_width: r.sheet_width == null ? null : Number(r.sheet_width),
    sheet_height: r.sheet_height == null ? null : Number(r.sheet_height),
    sheet_yield: r.sheet_yield == null ? null : Number(r.sheet_yield),
    waste_percent: Number(r.waste_percent ?? 0),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

function toMachine(r: Record<string, unknown>): PricingMachine {
  return {
    id: String(r.id),
    name: String(r.name),
    mode: String(r.mode) as MachineMode,
    rate: Number(r.rate ?? 0),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

function parseItemsJson(raw: unknown): CalculationItems {
  try {
    const parsed = JSON.parse(String(raw ?? '{}')) as Partial<CalculationItems>
    return {
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
      machines: Array.isArray(parsed.machines) ? parsed.machines : [],
      labors: Array.isArray(parsed.labors) ? parsed.labors : [],
      extras: Array.isArray(parsed.extras) ? parsed.extras : [],
    }
  } catch {
    return emptyCalculationItems()
  }
}

function toCalculation(r: Record<string, unknown>): PriceCalculation {
  return {
    id: String(r.id),
    name: String(r.name),
    quantity: Number(r.quantity ?? 1),
    pricing_mode: (String(r.pricing_mode) === 'markup' ? 'markup' : 'margin') as PricingMode,
    target_percent: Number(r.target_percent ?? 40),
    rounding_step: Number(r.rounding_step ?? 500) as RoundingStep,
    design_cost_in_margin: Number(r.design_cost_in_margin ?? 1) === 1,
    override_unit_price: r.override_unit_price == null ? null : Number(r.override_unit_price),
    items: parseItemsJson(r.items_json),
    total_cost: Number(r.total_cost ?? 0),
    unit_cost: Number(r.unit_cost ?? 0),
    recommended_unit_price: Number(r.recommended_unit_price ?? 0),
    total_revenue: Number(r.total_revenue ?? 0),
    estimated_profit: Number(r.estimated_profit ?? 0),
    actual_margin_percent: Number(r.actual_margin_percent ?? 0),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

function parseMaterialInput(b: Record<string, unknown>) {
  const mode = (str(b.mode, 'mode', { max: 20 }) || 'unit') as MaterialMode
  if (!MATERIAL_MODES.includes(mode)) throw new ValidationError('mode', 'Mode hitung bahan tidak valid')
  return {
    name: str(b.name, 'name', { max: 80, required: true }),
    mode,
    price: int(b.price, 'price', { min: 0, max: 1_000_000_000, fallback: 0 }),
    unit_label: str(b.unit_label, 'unit_label', { max: 24 }) || (mode === 'sheet' ? 'lembar' : mode === 'total' ? 'paket' : 'pcs'),
    sheet_width: optFloat(b.sheet_width, 'sheet_width', { min: 0, max: 10_000 }),
    sheet_height: optFloat(b.sheet_height, 'sheet_height', { min: 0, max: 10_000 }),
    sheet_yield: optInt(b.sheet_yield, 'sheet_yield', { min: 1, max: 1_000_000 }),
    waste_percent: reqFloat(b.waste_percent, 'waste_percent', { min: 0, max: 200, fallback: 0 }),
    notes: str(b.notes, 'notes', { max: 300 }),
  }
}

function parseMachineInput(b: Record<string, unknown>) {
  const mode = (str(b.mode, 'mode', { max: 20 }) || 'per_minute') as MachineMode
  if (!MACHINE_MODES.includes(mode)) throw new ValidationError('mode', 'Mode tarif mesin tidak valid')
  return {
    name: str(b.name, 'name', { max: 80, required: true }),
    mode,
    rate: int(b.rate, 'rate', { min: 0, max: 1_000_000_000, fallback: 0 }),
    notes: str(b.notes, 'notes', { max: 300 }),
  }
}

async function materialNameTaken(db: D1Database, name: string, ignoreId?: string) {
  const hit = await db
    .prepare('SELECT id FROM pricing_materials WHERE lower(trim(name)) = lower(trim(?))')
    .bind(name)
    .first<{ id: string }>()
  return !!hit && hit.id !== ignoreId
}

async function machineNameTaken(db: D1Database, name: string, ignoreId?: string) {
  const hit = await db
    .prepare('SELECT id FROM pricing_machines WHERE lower(trim(name)) = lower(trim(?))')
    .bind(name)
    .first<{ id: string }>()
  return !!hit && hit.id !== ignoreId
}

function sanitizeItems(raw: unknown): CalculationItems {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>

  const materialsRaw = Array.isArray(obj.materials) ? obj.materials : []
  if (materialsRaw.length > 50) throw new ValidationError('materials', 'Maksimal 50 baris bahan')
  const materials: CalcMaterialItem[] = materialsRaw.map((row) => {
    const r = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
    const mode = (str(r.mode, 'mode', { max: 20 }) || 'unit') as MaterialMode
    if (!MATERIAL_MODES.includes(mode)) throw new ValidationError('mode', 'Mode bahan tidak valid')
    const sheetCalc = (str(r.sheet_calc_mode, 'sheet_calc_mode', { max: 20 }) || 'yield') as SheetCalcMode
    if (!SHEET_CALC_MODES.includes(sheetCalc)) throw new ValidationError('sheet_calc_mode', 'Mode hitung lembaran tidak valid')
    return {
      id: str(r.id, 'id', { max: 64 }) || crypto.randomUUID(),
      material_id: r.material_id ? str(r.material_id, 'material_id', { max: 64 }) : null,
      name: str(r.name, 'name', { max: 80 }),
      mode,
      price: Math.max(0, Math.round(reqFloat(r.price, 'price', { min: 0, max: 1_000_000_000, fallback: 0 }))),
      unit_label: str(r.unit_label, 'unit_label', { max: 24 }) || (mode === 'sheet' ? 'lembar' : mode === 'total' ? 'paket' : 'pcs'),
      usage_qty: reqFloat(r.usage_qty, 'usage_qty', { min: 0, max: 1_000_000, fallback: 1 }),
      qty_follows_order: r.qty_follows_order === undefined ? true : bool(r.qty_follows_order),
      sheet_calc_mode: sheetCalc,
      sheet_width: optFloat(r.sheet_width, 'sheet_width', { min: 0, max: 10_000 }),
      sheet_height: optFloat(r.sheet_height, 'sheet_height', { min: 0, max: 10_000 }),
      item_width: optFloat(r.item_width, 'item_width', { min: 0, max: 10_000 }),
      item_height: optFloat(r.item_height, 'item_height', { min: 0, max: 10_000 }),
      sheet_yield: optInt(r.sheet_yield, 'sheet_yield', { min: 1, max: 1_000_000 }),
      round_up_sheet: bool(r.round_up_sheet),
      waste_percent: reqFloat(r.waste_percent, 'waste_percent', { min: 0, max: 200, fallback: 0 }),
      update_master: bool(r.update_master),
    }
  })

  const machinesRaw = Array.isArray(obj.machines) ? obj.machines : []
  if (machinesRaw.length > 30) throw new ValidationError('machines', 'Maksimal 30 baris mesin/operasional')
  const machines: CalcMachineItem[] = machinesRaw.map((row) => {
    const r = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
    const mode = (str(r.mode, 'mode', { max: 20 }) || 'per_minute') as MachineMode
    if (!MACHINE_MODES.includes(mode)) throw new ValidationError('mode', 'Mode mesin tidak valid')
    return {
      id: str(r.id, 'id', { max: 64 }) || crypto.randomUUID(),
      machine_id: r.machine_id ? str(r.machine_id, 'machine_id', { max: 64 }) : null,
      name: str(r.name, 'name', { max: 80 }),
      mode,
      rate: Math.max(0, Math.round(reqFloat(r.rate, 'rate', { min: 0, max: 1_000_000_000, fallback: 0 }))),
      duration: reqFloat(r.duration, 'duration', { min: 0, max: 100_000, fallback: 0 }),
      per_unit: bool(r.per_unit),
      update_master: bool(r.update_master),
    }
  })

  const laborsRaw = Array.isArray(obj.labors) ? obj.labors : []
  if (laborsRaw.length > 30) throw new ValidationError('labors', 'Maksimal 30 baris tenaga/desain')
  const labors: CalcLaborItem[] = laborsRaw.map((row) => {
    const r = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
    const mode = (str(r.mode, 'mode', { max: 20 }) || 'flat') as LaborMode
    if (!LABOR_MODES.includes(mode)) throw new ValidationError('mode', 'Mode tenaga/desain tidak valid')
    return {
      id: str(r.id, 'id', { max: 64 }) || crypto.randomUUID(),
      name: str(r.name, 'name', { max: 80 }),
      kind: r.kind === 'design' ? 'design' : 'labor',
      mode,
      rate: Math.max(0, Math.round(reqFloat(r.rate, 'rate', { min: 0, max: 1_000_000_000, fallback: 0 }))),
      duration: reqFloat(r.duration, 'duration', { min: 0, max: 10_000, fallback: 1 }),
    }
  })

  const extrasRaw = Array.isArray(obj.extras) ? obj.extras : []
  if (extrasRaw.length > 30) throw new ValidationError('extras', 'Maksimal 30 baris biaya tambahan')
  const extras: CalcExtraItem[] = extrasRaw.map((row) => {
    const r = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
    const mode = (str(r.mode, 'mode', { max: 20 }) || 'fixed') as ExtraCostMode
    if (!EXTRA_COST_MODES.includes(mode)) throw new ValidationError('mode', 'Mode biaya tambahan tidak valid')
    return {
      id: str(r.id, 'id', { max: 64 }) || crypto.randomUUID(),
      name: str(r.name, 'name', { max: 80 }),
      mode,
      value: reqFloat(r.value, 'value', { min: 0, max: 1_000_000_000, fallback: 0 }),
    }
  })

  return { materials, machines, labors, extras }
}

/**
 * Auto-simpan item bahan/mesin baru ke master (ala Kasiry),
 * dan perbarui item lama hanya bila `update_master` dicentang.
 */
async function syncMasterData(db: D1Database, items: CalculationItems, now: string) {
  const { results: matRows } = await db.prepare('SELECT * FROM pricing_materials').all()
  const { results: mcRows } = await db.prepare('SELECT * FROM pricing_machines').all()

  const matById = new Map<string, Record<string, unknown>>()
  const matByName = new Map<string, Record<string, unknown>>()
  for (const r of matRows as Record<string, unknown>[]) {
    matById.set(String(r.id), r)
    matByName.set(normalizeName(String(r.name)), r)
  }

  const mcById = new Map<string, Record<string, unknown>>()
  const mcByName = new Map<string, Record<string, unknown>>()
  for (const r of mcRows as Record<string, unknown>[]) {
    mcById.set(String(r.id), r)
    mcByName.set(normalizeName(String(r.name)), r)
  }

  const stmts: D1PreparedStatement[] = []
  let createdMaterials = 0
  let updatedMaterials = 0
  let createdMachines = 0
  let updatedMachines = 0

  const nextMaterials: CalcMaterialItem[] = items.materials.map((m) => {
    const cleanName = m.name.trim()
    if (!cleanName) return { ...m, update_master: false }
    const norm = normalizeName(cleanName)
    const existing = (m.material_id ? matById.get(m.material_id) : undefined) ?? matByName.get(norm)

    if (!existing) {
      const id = crypto.randomUUID()
      stmts.push(
        db
          .prepare(
            `INSERT INTO pricing_materials
             (id,name,mode,price,unit_label,sheet_width,sheet_height,sheet_yield,waste_percent,notes,created_at,updated_at)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
          )
          .bind(
            id,
            cleanName,
            m.mode,
            m.price,
            m.unit_label,
            m.sheet_width,
            m.sheet_height,
            m.sheet_yield,
            m.waste_percent,
            '',
            now,
            now,
          ),
      )
      const pseudo = { id, name: cleanName }
      matById.set(id, pseudo)
      matByName.set(norm, pseudo)
      createdMaterials++
      return { ...m, name: cleanName, material_id: id, update_master: false }
    }

    const existingId = String(existing.id)
    if (m.update_master) {
      stmts.push(
        db
          .prepare(
            `UPDATE pricing_materials
             SET name=?,mode=?,price=?,unit_label=?,sheet_width=?,sheet_height=?,sheet_yield=?,waste_percent=?,updated_at=?
             WHERE id=?`,
          )
          .bind(
            cleanName,
            m.mode,
            m.price,
            m.unit_label,
            m.sheet_width,
            m.sheet_height,
            m.sheet_yield,
            m.waste_percent,
            now,
            existingId,
          ),
      )
      updatedMaterials++
    }
    return { ...m, name: cleanName, material_id: existingId, update_master: false }
  })

  const nextMachines: CalcMachineItem[] = items.machines.map((mc) => {
    const cleanName = mc.name.trim()
    if (!cleanName) return { ...mc, update_master: false }
    const norm = normalizeName(cleanName)
    const existing = (mc.machine_id ? mcById.get(mc.machine_id) : undefined) ?? mcByName.get(norm)

    if (!existing) {
      const id = crypto.randomUUID()
      stmts.push(
        db
          .prepare(
            'INSERT INTO pricing_machines (id,name,mode,rate,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
          )
          .bind(id, cleanName, mc.mode, mc.rate, '', now, now),
      )
      const pseudo = { id, name: cleanName }
      mcById.set(id, pseudo)
      mcByName.set(norm, pseudo)
      createdMachines++
      return { ...mc, name: cleanName, machine_id: id, update_master: false }
    }

    const existingId = String(existing.id)
    if (mc.update_master) {
      stmts.push(
        db
          .prepare('UPDATE pricing_machines SET name=?,mode=?,rate=?,updated_at=? WHERE id=?')
          .bind(cleanName, mc.mode, mc.rate, now, existingId),
      )
      updatedMachines++
    }
    return { ...mc, name: cleanName, machine_id: existingId, update_master: false }
  })

  if (stmts.length) await db.batch(stmts)

  return {
    items: {
      ...items,
      materials: nextMaterials,
      machines: nextMachines,
    },
    synced: {
      created_materials: createdMaterials,
      updated_materials: updatedMaterials,
      created_machines: createdMachines,
      updated_machines: updatedMachines,
    },
  }
}

function parseCalculationBody(b: Record<string, unknown>) {
  const name = str(b.name, 'name', { max: 120, required: true })
  const quantity = int(b.quantity, 'quantity', { min: 1, max: 1_000_000, fallback: 1 })
  const pricing_mode = (str(b.pricing_mode, 'pricing_mode', { max: 20 }) || 'margin') as PricingMode
  if (!PRICING_MODES.includes(pricing_mode)) throw new ValidationError('pricing_mode', 'Mode harga tidak valid')

  const maxTarget = pricing_mode === 'margin' ? 95 : 1000
  const target_percent = reqFloat(b.target_percent, 'target_percent', { min: 0, max: maxTarget, fallback: 40 })

  const stepRaw = int(b.rounding_step, 'rounding_step', { min: 0, max: 5000, fallback: 500 })
  const rounding_step = (ROUNDING_OPTIONS.includes(stepRaw as RoundingStep) ? stepRaw : 500) as RoundingStep

  const design_cost_in_margin = b.design_cost_in_margin === undefined ? true : bool(b.design_cost_in_margin)
  const override_unit_price = optInt(b.override_unit_price, 'override_unit_price', { min: 0, max: 1_000_000_000 })
  const notes = str(b.notes, 'notes', { max: 500 })
  const items = sanitizeItems(b.items)

  return {
    name,
    quantity,
    pricing_mode,
    target_percent,
    rounding_step,
    design_cost_in_margin,
    override_unit_price,
    notes,
    items,
  }
}

// ── Master Materials ────────────────────────────────────────────────────────
pricingRoutes.get('/materials', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM pricing_materials ORDER BY lower(name)').all()
  return c.json(results.map((r) => toMaterial(r as Record<string, unknown>)))
})

pricingRoutes.post('/materials', async (c) => {
  const v = parseMaterialInput(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await materialNameTaken(c.env.DB, v.name)) throw new ValidationError('name', 'Nama bahan sudah ada di master')
  const id = crypto.randomUUID()
  const now = nowIso()
  await c.env.DB.prepare(
    `INSERT INTO pricing_materials
     (id,name,mode,price,unit_label,sheet_width,sheet_height,sheet_yield,waste_percent,notes,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
    .bind(
      id,
      v.name,
      v.mode,
      v.price,
      v.unit_label,
      v.sheet_width,
      v.sheet_height,
      v.sheet_yield,
      v.waste_percent,
      v.notes,
      now,
      now,
    )
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM pricing_materials WHERE id = ?').bind(id).first()
  return c.json(toMaterial(row as Record<string, unknown>), 201)
})

pricingRoutes.put('/materials/:id', async (c) => {
  const id = c.req.param('id')
  const v = parseMaterialInput(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await materialNameTaken(c.env.DB, v.name, id)) throw new ValidationError('name', 'Nama bahan sudah ada di master')
  const res = await c.env.DB.prepare(
    `UPDATE pricing_materials
     SET name=?,mode=?,price=?,unit_label=?,sheet_width=?,sheet_height=?,sheet_yield=?,waste_percent=?,notes=?,updated_at=?
     WHERE id=?`,
  )
    .bind(
      v.name,
      v.mode,
      v.price,
      v.unit_label,
      v.sheet_width,
      v.sheet_height,
      v.sheet_yield,
      v.waste_percent,
      v.notes,
      nowIso(),
      id,
    )
    .run()
  if (!res.meta.changes) return c.json({ error: { code: 'not_found', message: 'Bahan tidak ditemukan' } }, 404)
  const row = await c.env.DB.prepare('SELECT * FROM pricing_materials WHERE id = ?').bind(id).first()
  return c.json(toMaterial(row as Record<string, unknown>))
})

pricingRoutes.delete('/materials/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM pricing_materials WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ── Master Machines ─────────────────────────────────────────────────────────
pricingRoutes.get('/machines', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM pricing_machines ORDER BY lower(name)').all()
  return c.json(results.map((r) => toMachine(r as Record<string, unknown>)))
})

pricingRoutes.post('/machines', async (c) => {
  const v = parseMachineInput(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await machineNameTaken(c.env.DB, v.name)) throw new ValidationError('name', 'Nama mesin/operasional sudah ada di master')
  const id = crypto.randomUUID()
  const now = nowIso()
  await c.env.DB.prepare(
    'INSERT INTO pricing_machines (id,name,mode,rate,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
  )
    .bind(id, v.name, v.mode, v.rate, v.notes, now, now)
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM pricing_machines WHERE id = ?').bind(id).first()
  return c.json(toMachine(row as Record<string, unknown>), 201)
})

pricingRoutes.put('/machines/:id', async (c) => {
  const id = c.req.param('id')
  const v = parseMachineInput(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await machineNameTaken(c.env.DB, v.name, id)) throw new ValidationError('name', 'Nama mesin/operasional sudah ada di master')
  const res = await c.env.DB.prepare(
    'UPDATE pricing_machines SET name=?,mode=?,rate=?,notes=?,updated_at=? WHERE id=?',
  )
    .bind(v.name, v.mode, v.rate, v.notes, nowIso(), id)
    .run()
  if (!res.meta.changes) return c.json({ error: { code: 'not_found', message: 'Mesin tidak ditemukan' } }, 404)
  const row = await c.env.DB.prepare('SELECT * FROM pricing_machines WHERE id = ?').bind(id).first()
  return c.json(toMachine(row as Record<string, unknown>))
})

pricingRoutes.delete('/machines/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM pricing_machines WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ── Saved Calculations ──────────────────────────────────────────────────────
pricingRoutes.get('/calculations', async (c) => {
  const q = (c.req.query('q') ?? '').trim().toLowerCase()
  const stmt = q
    ? c.env.DB.prepare('SELECT * FROM price_calculations WHERE lower(name) LIKE ? OR lower(notes) LIKE ? ORDER BY updated_at DESC').bind(`%${q}%`, `%${q}%`)
    : c.env.DB.prepare('SELECT * FROM price_calculations ORDER BY updated_at DESC')
  const { results } = await stmt.all()
  return c.json(results.map((r) => toCalculation(r as Record<string, unknown>)))
})

pricingRoutes.get('/calculations/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM price_calculations WHERE id = ?').bind(c.req.param('id')).first()
  if (!row) return c.json({ error: { code: 'not_found', message: 'Kalkulasi tidak ditemukan' } }, 404)
  return c.json(toCalculation(row as Record<string, unknown>))
})

pricingRoutes.post('/calculations', async (c) => {
  const v = parseCalculationBody(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  const now = nowIso()
  const { items, synced } = await syncMasterData(c.env.DB, v.items, now)
  const result = calculatePricing({
    quantity: v.quantity,
    pricing_mode: v.pricing_mode,
    target_percent: v.target_percent,
    rounding_step: v.rounding_step,
    design_cost_in_margin: v.design_cost_in_margin,
    override_unit_price: v.override_unit_price,
    items,
  })
  const id = crypto.randomUUID()
  await c.env.DB.prepare(
    `INSERT INTO price_calculations
     (id,name,quantity,pricing_mode,target_percent,rounding_step,design_cost_in_margin,override_unit_price,
      items_json,total_cost,unit_cost,recommended_unit_price,total_revenue,estimated_profit,actual_margin_percent,
      notes,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
    .bind(
      id,
      v.name,
      v.quantity,
      v.pricing_mode,
      v.target_percent,
      v.rounding_step,
      v.design_cost_in_margin ? 1 : 0,
      v.override_unit_price,
      JSON.stringify(items),
      result.total_cost,
      result.unit_cost,
      result.recommended_unit_price,
      result.total_revenue,
      result.estimated_profit,
      result.actual_margin_percent,
      v.notes,
      now,
      now,
    )
    .run()

  const row = await c.env.DB.prepare('SELECT * FROM price_calculations WHERE id = ?').bind(id).first()
  return c.json({ calculation: toCalculation(row as Record<string, unknown>), synced }, 201)
})

pricingRoutes.put('/calculations/:id', async (c) => {
  const id = c.req.param('id')
  const exists = await c.env.DB.prepare('SELECT id FROM price_calculations WHERE id = ?').bind(id).first()
  if (!exists) return c.json({ error: { code: 'not_found', message: 'Kalkulasi tidak ditemukan' } }, 404)

  const v = parseCalculationBody(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  const now = nowIso()
  const { items, synced } = await syncMasterData(c.env.DB, v.items, now)
  const result = calculatePricing({
    quantity: v.quantity,
    pricing_mode: v.pricing_mode,
    target_percent: v.target_percent,
    rounding_step: v.rounding_step,
    design_cost_in_margin: v.design_cost_in_margin,
    override_unit_price: v.override_unit_price,
    items,
  })

  await c.env.DB.prepare(
    `UPDATE price_calculations
     SET name=?,quantity=?,pricing_mode=?,target_percent=?,rounding_step=?,design_cost_in_margin=?,
         override_unit_price=?,items_json=?,total_cost=?,unit_cost=?,recommended_unit_price=?,
         total_revenue=?,estimated_profit=?,actual_margin_percent=?,notes=?,updated_at=?
     WHERE id=?`,
  )
    .bind(
      v.name,
      v.quantity,
      v.pricing_mode,
      v.target_percent,
      v.rounding_step,
      v.design_cost_in_margin ? 1 : 0,
      v.override_unit_price,
      JSON.stringify(items),
      result.total_cost,
      result.unit_cost,
      result.recommended_unit_price,
      result.total_revenue,
      result.estimated_profit,
      result.actual_margin_percent,
      v.notes,
      now,
      id,
    )
    .run()

  const row = await c.env.DB.prepare('SELECT * FROM price_calculations WHERE id = ?').bind(id).first()
  return c.json({ calculation: toCalculation(row as Record<string, unknown>), synced })
})

pricingRoutes.delete('/calculations/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM price_calculations WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})
