import { describe, expect, it } from 'vitest'
import {
  calculatePricing,
  calcMachineCost,
  calcMaterialDetail,
  emptyCalculationItems,
  formatWaQuote,
  simulateQtyTiers,
  type CalculationInput,
} from '../shared/pricing'

describe('shared/pricing', () => {
  it('calculates unit, total, and sheet materials (yield & area + ceil + waste)', () => {
    const unit = calcMaterialDetail({
      id: 'm1',
      name: 'Ring Ganci',
      mode: 'unit',
      price: 500,
      unit_label: 'pcs',
      usage_qty: 1,
      qty_follows_order: true,
      sheet_calc_mode: 'yield',
      sheet_width: null,
      sheet_height: null,
      item_width: null,
      item_height: null,
      sheet_yield: null,
      round_up_sheet: false,
      waste_percent: 10,
    }, 20)
    expect(unit.cost).toBe(11000)

    const total = calcMaterialDetail({
      id: 'm2',
      name: 'Lem khusus',
      mode: 'total',
      price: 25000,
      unit_label: 'paket',
      usage_qty: 1,
      qty_follows_order: false,
      sheet_calc_mode: 'yield',
      sheet_width: null,
      sheet_height: null,
      item_width: null,
      item_height: null,
      sheet_yield: null,
      round_up_sheet: false,
      waste_percent: 0,
    }, 20)
    expect(total.cost).toBe(25000)

    const sheetProp = calcMaterialDetail({
      id: 'm3',
      name: 'Akrilik 3mm',
      mode: 'sheet',
      price: 100000,
      unit_label: 'lembar',
      usage_qty: 1,
      qty_follows_order: true,
      sheet_calc_mode: 'yield',
      sheet_width: null,
      sheet_height: null,
      item_width: null,
      item_height: null,
      sheet_yield: 40,
      round_up_sheet: false,
      waste_percent: 0,
    }, 10)
    expect(sheetProp.sheets_used).toBe(0.25)
    expect(sheetProp.cost).toBe(25000)

    const sheetCeil = calcMaterialDetail({
      id: 'm4',
      name: 'Akrilik 3mm Area',
      mode: 'sheet',
      price: 100000,
      unit_label: 'lembar',
      usage_qty: 1,
      qty_follows_order: true,
      sheet_calc_mode: 'area',
      sheet_width: 100,
      sheet_height: 100,
      item_width: 10,
      item_height: 10,
      sheet_yield: null,
      round_up_sheet: true,
      waste_percent: 10,
    }, 20)
    // 20 * 100 = 2000 cm2 -> +10% waste = 2200 cm2 -> / 10000 = 0.22 lembar -> ceil = 1 lembar
    expect(sheetCeil.area_cm2).toBe(2200)
    expect(sheetCeil.sheets_used).toBe(1)
    expect(sheetCeil.cost).toBe(100000)
  })

  it('calculates machine costs across modes', () => {
    expect(calcMachineCost({ id: 'mc1', name: 'Laser', mode: 'per_minute', rate: 1500, duration: 20, per_unit: false }, 10)).toBe(30000)
    expect(calcMachineCost({ id: 'mc2', name: 'Laser per pcs', mode: 'per_minute', rate: 1000, duration: 2, per_unit: true }, 10)).toBe(20000)
    expect(calcMachineCost({ id: 'mc3', name: 'UV', mode: 'per_unit', rate: 3000, duration: 0, per_unit: false }, 10)).toBe(30000)
    expect(calcMachineCost({ id: 'mc4', name: 'Listrik', mode: 'flat', rate: 15000, duration: 0, per_unit: false }, 10)).toBe(15000)
  })

  it('computes margin vs markup, flat design addon, rounding, and override price', () => {
    const base: CalculationInput = {
      quantity: 10,
      pricing_mode: 'margin',
      target_percent: 40,
      rounding_step: 500,
      design_cost_in_margin: true,
      override_unit_price: null,
      items: {
        materials: [
          {
            id: 'm1',
            name: 'Bahan',
            mode: 'unit',
            price: 6000,
            unit_label: 'pcs',
            usage_qty: 1,
            qty_follows_order: true,
            sheet_calc_mode: 'yield',
            sheet_width: null,
            sheet_height: null,
            item_width: null,
            item_height: null,
            sheet_yield: null,
            round_up_sheet: false,
            waste_percent: 0,
          },
        ],
        machines: [],
        labors: [
          { id: 'l1', name: 'Desain', kind: 'design', mode: 'flat', rate: 40000, duration: 1 },
        ],
        extras: [],
      },
    }

    // Total cost = 60.000 + 40.000 = 100.000 -> HPP/unit = 10.000
    // Margin 40%: 100.000 / 0.6 = 166.667 -> /10 = 16.667 -> ceil 500 = 17.000
    const resMargin = calculatePricing(base)
    expect(resMargin.total_cost).toBe(100000)
    expect(resMargin.unit_cost).toBe(10000)
    expect(resMargin.rounded_unit_price).toBe(17000)
    expect(resMargin.total_revenue).toBe(170000)
    expect(resMargin.estimated_profit).toBe(70000)
    expect(resMargin.actual_margin_percent).toBe(41.2)

    // Flat design excluded from margin: 60.000 / 0.6 + 40.000 = 140.000 -> 14.000/unit
    const resFlatDesign = calculatePricing({ ...base, design_cost_in_margin: false })
    expect(resFlatDesign.raw_order_price).toBe(140000)
    expect(resFlatDesign.recommended_unit_price).toBe(14000)

    // Markup 40%: 100.000 * 1.4 = 140.000 -> 14.000/unit
    const resMarkup = calculatePricing({ ...base, pricing_mode: 'markup' })
    expect(resMarkup.recommended_unit_price).toBe(14000)
    expect(resMarkup.actual_markup_percent).toBe(40)

    // Override manual price
    const resOverride = calculatePricing({ ...base, override_unit_price: 15000 })
    expect(resOverride.recommended_unit_price).toBe(15000)
    expect(resOverride.total_revenue).toBe(150000)
    expect(resOverride.estimated_profit).toBe(50000)
  })

  it('handles percent extras, qty tier simulation, and WA quote without revealing HPP', () => {
    const input: CalculationInput = {
      quantity: 10,
      pricing_mode: 'margin',
      target_percent: 50,
      rounding_step: 1000,
      design_cost_in_margin: true,
      override_unit_price: null,
      items: {
        ...emptyCalculationItems(),
        labors: [{ id: 'l1', name: 'Desain', kind: 'design', mode: 'flat', rate: 50000, duration: 1 }],
        extras: [{ id: 'e1', name: 'Buffer Reject', mode: 'percent', value: 10 }],
      },
    }
    const res = calculatePricing(input)
    expect(res.extras_total).toBe(5000)
    expect(res.total_cost).toBe(55000)

    const tiers = simulateQtyTiers(input, [1, 10])
    expect(tiers[0]!.unit_cost).toBe(55000)
    expect(tiers[1]!.unit_cost).toBe(5500)

    const wa = formatWaQuote('Plakat Wisuda', 'Cynest Creative Studio', res, 'Termasuk box')
    expect(wa).toContain('Plakat Wisuda')
    expect(wa).toContain('Cynest Creative Studio')
    expect(wa).not.toContain('HPP')
    expect(wa).not.toContain('55.000')
  })
})
