export const MATERIAL_MODES = ['unit', 'sheet', 'total'] as const
export type MaterialMode = (typeof MATERIAL_MODES)[number]
export const MATERIAL_MODE_LABELS: Record<MaterialMode, string> = {
  unit: 'Per Unit / Satuan',
  sheet: 'Lembaran / Paket',
  total: 'Total Pesanan',
}

export const SHEET_CALC_MODES = ['area', 'yield'] as const
export type SheetCalcMode = (typeof SHEET_CALC_MODES)[number]

export const MACHINE_MODES = ['per_minute', 'per_hour', 'per_unit', 'flat'] as const
export type MachineMode = (typeof MACHINE_MODES)[number]
export const MACHINE_MODE_LABELS: Record<MachineMode, string> = {
  per_minute: 'Per Menit',
  per_hour: 'Per Jam',
  per_unit: 'Per Unit',
  flat: 'Flat / Order',
}

export const LABOR_MODES = ['flat', 'per_unit', 'per_hour'] as const
export type LaborMode = (typeof LABOR_MODES)[number]
export const LABOR_MODE_LABELS: Record<LaborMode, string> = {
  flat: 'Flat / Order',
  per_unit: 'Per Unit',
  per_hour: 'Per Jam',
}

export const EXTRA_COST_MODES = ['fixed', 'percent'] as const
export type ExtraCostMode = (typeof EXTRA_COST_MODES)[number]

export const PRICING_MODES = ['margin', 'markup'] as const
export type PricingMode = (typeof PRICING_MODES)[number]

export const ROUNDING_OPTIONS = [0, 100, 500, 1000, 5000] as const
export type RoundingStep = (typeof ROUNDING_OPTIONS)[number]

export const DEFAULT_QTY_TIERS = [1, 10, 25, 50, 100] as const

export interface PricingMaterial {
  id: string
  name: string
  mode: MaterialMode
  price: number
  unit_label: string
  sheet_width: number | null
  sheet_height: number | null
  sheet_yield: number | null
  waste_percent: number
  notes: string
  created_at: string
  updated_at: string
}

export interface PricingMachine {
  id: string
  name: string
  mode: MachineMode
  rate: number
  notes: string
  created_at: string
  updated_at: string
}

export interface CalcMaterialItem {
  id: string
  material_id?: string | null
  name: string
  mode: MaterialMode
  price: number
  unit_label: string
  /** Mode unit: jumlah pemakaian per pesanan (default mengikuti qty pesanan saat qty_follows_order = true) */
  usage_qty: number
  qty_follows_order?: boolean
  /** Mode sheet: pilih 'area' (cm2) atau 'yield' (muat berapa pcs per lembar) */
  sheet_calc_mode: SheetCalcMode
  sheet_width: number | null
  sheet_height: number | null
  item_width: number | null
  item_height: number | null
  sheet_yield: number | null
  round_up_sheet: boolean
  waste_percent: number
  /** Hanya dipakai saat simpan: centang untuk memperbarui harga/spec item lama di master */
  update_master?: boolean
}

export interface CalcMachineItem {
  id: string
  machine_id?: string | null
  name: string
  mode: MachineMode
  rate: number
  /** Menit (per_minute) atau jam (per_hour) */
  duration: number
  /** Bila true pada mode per_minute/per_hour, durasi dikalikan qty pesanan */
  per_unit: boolean
  /** Hanya dipakai saat simpan: centang untuk memperbarui tarif item lama di master */
  update_master?: boolean
}

export interface CalcLaborItem {
  id: string
  name: string
  kind: 'design' | 'labor'
  mode: LaborMode
  rate: number
  /** Jam kerja (khusus mode per_hour) */
  duration: number
}

export interface CalcExtraItem {
  id: string
  name: string
  mode: ExtraCostMode
  value: number
}

export interface CalculationItems {
  materials: CalcMaterialItem[]
  machines: CalcMachineItem[]
  labors: CalcLaborItem[]
  extras: CalcExtraItem[]
}

export interface CalculationInput {
  quantity: number
  pricing_mode: PricingMode
  target_percent: number
  rounding_step: RoundingStep
  design_cost_in_margin: boolean
  override_unit_price: number | null
  items: CalculationItems
}

export interface PriceCalculation {
  id: string
  name: string
  quantity: number
  pricing_mode: PricingMode
  target_percent: number
  rounding_step: RoundingStep
  design_cost_in_margin: boolean
  override_unit_price: number | null
  items: CalculationItems
  total_cost: number
  unit_cost: number
  recommended_unit_price: number
  total_revenue: number
  estimated_profit: number
  actual_margin_percent: number
  notes: string
  created_at: string
  updated_at: string
}

export interface MaterialCostDetail {
  id: string
  cost: number
  sheets_used: number | null
  area_cm2: number | null
}

export interface CalculationResult {
  quantity: number
  materials_total: number
  machines_total: number
  design_total: number
  labor_total: number
  extras_total: number
  subtotal_before_extras: number
  total_cost: number
  unit_cost: number
  cost_in_margin: number
  flat_addon: number
  raw_order_price: number
  raw_unit_price: number
  rounded_unit_price: number
  recommended_unit_price: number
  total_revenue: number
  estimated_profit: number
  actual_margin_percent: number
  actual_markup_percent: number
  material_costs: Record<string, MaterialCostDetail>
  machine_costs: Record<string, number>
  labor_costs: Record<string, number>
  extra_costs: Record<string, number>
}

export interface QtyTierSimulation {
  quantity: number
  total_cost: number
  unit_cost: number
  unit_price: number
  total_revenue: number
  estimated_profit: number
  actual_margin_percent: number
}

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

const clampMin = (n: number, min = 0) => (n < min ? min : n)

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function calcMaterialDetail(item: CalcMaterialItem, orderQty: number): MaterialCostDetail {
  const qty = Math.max(1, Math.floor(num(orderQty, 1)))
  const price = clampMin(num(item.price, 0))
  const wasteFactor = 1 + clampMin(num(item.waste_percent, 0)) / 100

  if (item.mode === 'total') {
    return { id: item.id, cost: Math.round(price * wasteFactor), sheets_used: null, area_cm2: null }
  }

  if (item.mode === 'unit') {
    const usage = item.qty_follows_order ? qty : clampMin(num(item.usage_qty, qty))
    return { id: item.id, cost: Math.round(price * usage * wasteFactor), sheets_used: null, area_cm2: null }
  }

  // mode === 'sheet'
  let rawSheets = 0
  let area_cm2: number | null = null
  if (item.sheet_calc_mode === 'yield') {
    const y = num(item.sheet_yield, 0)
    rawSheets = y > 0 ? qty / y : 0
  } else {
    const sw = clampMin(num(item.sheet_width, 0))
    const sh = clampMin(num(item.sheet_height, 0))
    const iw = clampMin(num(item.item_width, 0))
    const ih = clampMin(num(item.item_height, 0))
    const sheetArea = sw * sh
    const itemArea = iw * ih
    const usedArea = itemArea * qty * wasteFactor
    area_cm2 = usedArea > 0 ? Number(usedArea.toFixed(1)) : 0
    rawSheets = sheetArea > 0 && itemArea > 0 ? (itemArea * qty) / sheetArea : 0
  }

  const withWaste = rawSheets * wasteFactor
  const effectiveSheets = item.round_up_sheet ? Math.ceil(withWaste) : withWaste
  return {
    id: item.id,
    cost: Math.round(price * effectiveSheets),
    sheets_used: Number(effectiveSheets.toFixed(3)),
    area_cm2,
  }
}

export function calcMachineCost(item: CalcMachineItem, orderQty: number): number {
  const qty = Math.max(1, Math.floor(num(orderQty, 1)))
  const rate = clampMin(num(item.rate, 0))
  const duration = clampMin(num(item.duration, 0))

  if (item.mode === 'flat') return Math.round(rate)
  if (item.mode === 'per_unit') return Math.round(rate * qty)
  const multiplier = item.per_unit ? qty : 1
  return Math.round(rate * duration * multiplier)
}

export function calcLaborCost(item: CalcLaborItem, orderQty: number): number {
  const qty = Math.max(1, Math.floor(num(orderQty, 1)))
  const rate = clampMin(num(item.rate, 0))
  const duration = clampMin(num(item.duration, 0))

  if (item.mode === 'flat') return Math.round(rate)
  if (item.mode === 'per_unit') return Math.round(rate * qty)
  return Math.round(rate * duration)
}

export function roundUpPrice(raw: number, step: RoundingStep): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0
  if (step > 0) return Math.ceil(raw / step) * step
  return Math.round(raw)
}

export function calculatePricing(input: CalculationInput): CalculationResult {
  const qty = Math.max(1, Math.floor(num(input.quantity, 1)))
  const material_costs: Record<string, MaterialCostDetail> = {}
  const machine_costs: Record<string, number> = {}
  const labor_costs: Record<string, number> = {}
  const extra_costs: Record<string, number> = {}

  let materials_total = 0
  for (const m of input.items.materials) {
    const detail = calcMaterialDetail(m, qty)
    material_costs[m.id] = detail
    materials_total += detail.cost
  }

  let machines_total = 0
  for (const mc of input.items.machines) {
    const cost = calcMachineCost(mc, qty)
    machine_costs[mc.id] = cost
    machines_total += cost
  }

  let design_total = 0
  let labor_total = 0
  for (const lb of input.items.labors) {
    const cost = calcLaborCost(lb, qty)
    labor_costs[lb.id] = cost
    if (lb.kind === 'design') design_total += cost
    else labor_total += cost
  }

  const subtotal_before_extras = materials_total + machines_total + design_total + labor_total

  let extras_total = 0
  for (const ex of input.items.extras) {
    const val = clampMin(num(ex.value, 0))
    const cost = ex.mode === 'percent' ? Math.round((subtotal_before_extras * val) / 100) : Math.round(val)
    extra_costs[ex.id] = cost
    extras_total += cost
  }

  const total_cost = subtotal_before_extras + extras_total
  const unit_cost = Math.round(total_cost / qty)

  const flat_addon = input.design_cost_in_margin ? 0 : design_total
  const cost_in_margin = Math.max(0, total_cost - flat_addon)

  const rawTarget = clampMin(num(input.target_percent, 0))
  const safeTarget = input.pricing_mode === 'margin' ? Math.min(95, rawTarget) : Math.min(1000, rawTarget)

  const rawBasePrice =
    input.pricing_mode === 'margin'
      ? cost_in_margin / (1 - safeTarget / 100)
      : cost_in_margin * (1 + safeTarget / 100)

  const raw_order_price = Math.round(rawBasePrice + flat_addon)
  const raw_unit_price = raw_order_price / qty
  const rounded_unit_price = roundUpPrice(raw_unit_price, input.rounding_step)

  const hasOverride =
    input.override_unit_price !== null &&
    input.override_unit_price !== undefined &&
    Number.isFinite(Number(input.override_unit_price)) &&
    Number(input.override_unit_price) >= 0

  const recommended_unit_price = hasOverride ? Math.round(Number(input.override_unit_price)) : rounded_unit_price
  const total_revenue = recommended_unit_price * qty
  const estimated_profit = total_revenue - total_cost
  const actual_margin_percent = total_revenue > 0 ? Number(((estimated_profit / total_revenue) * 100).toFixed(1)) : 0
  const actual_markup_percent = total_cost > 0 ? Number(((estimated_profit / total_cost) * 100).toFixed(1)) : 0

  return {
    quantity: qty,
    materials_total,
    machines_total,
    design_total,
    labor_total,
    extras_total,
    subtotal_before_extras,
    total_cost,
    unit_cost,
    cost_in_margin,
    flat_addon,
    raw_order_price,
    raw_unit_price: Math.round(raw_unit_price),
    rounded_unit_price,
    recommended_unit_price,
    total_revenue,
    estimated_profit,
    actual_margin_percent,
    actual_markup_percent,
    material_costs,
    machine_costs,
    labor_costs,
    extra_costs,
  }
}

export function simulateQtyTiers(
  input: CalculationInput,
  tiers: readonly number[] = DEFAULT_QTY_TIERS,
): QtyTierSimulation[] {
  return tiers.map((q) => {
    const res = calculatePricing({
      ...input,
      quantity: q,
      override_unit_price: null,
    })
    return {
      quantity: q,
      total_cost: res.total_cost,
      unit_cost: res.unit_cost,
      unit_price: res.rounded_unit_price,
      total_revenue: res.total_revenue,
      estimated_profit: res.estimated_profit,
      actual_margin_percent: res.actual_margin_percent,
    }
  })
}

export function emptyCalculationItems(): CalculationItems {
  return { materials: [], machines: [], labors: [], extras: [] }
}

export function formatWaQuote(
  name: string,
  studioName: string,
  result: CalculationResult,
  notes?: string,
): string {
  const idr = new Intl.NumberFormat('id-ID')
  const rp = (n: number) => `Rp ${idr.format(Math.round(n))}`
  const lines = [
    `Halo! Berikut estimasi penawaran dari *${studioName}*:`,
    '',
    `• Produk / Pesanan: ${name.trim() || 'Pesanan Custom'}`,
    `• Jumlah: ${result.quantity} pcs`,
    `• Harga Satuan: *${rp(result.recommended_unit_price)}*`,
    `• Total Estimasi: *${rp(result.total_revenue)}*`,
  ]
  if (notes?.trim()) {
    lines.push(`• Catatan: ${notes.trim()}`)
  }
  lines.push('', 'Harga dapat menyesuaikan revisi desain/detail bahan. Yuk konfirmasi bila sudah sesuai!')
  return lines.join('\n')
}
