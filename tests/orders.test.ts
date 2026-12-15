import { describe, expect, it } from 'vitest'
import { derivePaymentStatus, sniffImageType } from '../server/lib/orderHelpers'

describe('orderHelpers', () => {
  it('derives payment status without double-counting', () => {
    expect(derivePaymentStatus(0, 200000)).toBe('unpaid')
    expect(derivePaymentStatus(100000, 200000)).toBe('dp')
    expect(derivePaymentStatus(200000, 200000)).toBe('paid')
    expect(derivePaymentStatus(250000, 200000)).toBe('paid')
    expect(derivePaymentStatus(50000, null)).toBe('dp')
  })

  it('sniffs JPEG, PNG, and WebP magic bytes and rejects unknown', () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toEqual({ mime: 'image/jpeg', ext: 'jpg' })
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toEqual({ mime: 'image/png', ext: 'png' })
    expect(
      sniffImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])),
    ).toEqual({ mime: 'image/webp', ext: 'webp' })
    expect(sniffImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull()
  })
})
