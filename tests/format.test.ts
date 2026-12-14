import { describe, expect, it } from 'vitest'
import { formatEstimate, formatPriceRange, formatRupiah, formatShort } from '../src/lib/format'

describe('src/lib/format', () => {
  it('formats Rupiah and short currency', () => {
    expect(formatRupiah(15000)).toBe('Rp 15.000')
    expect(formatShort(15000)).toBe('15k')
    expect(formatShort(1500000)).toBe('1,5jt')
    expect(formatShort(500)).toBe('500')
  })

  it('formats price range and estimate', () => {
    expect(formatPriceRange(6000, 10000)).toBe('6k – 10k')
    expect(formatPriceRange(15000, null)).toBe('15k')
    expect(formatEstimate(180000, 280000)).toBe('Rp 180k–280k')
    expect(formatEstimate(45000, 45000)).toBe('Rp 45k')
    expect(formatEstimate(0, 0)).toBe('Menunggu penawaran')
  })
})
