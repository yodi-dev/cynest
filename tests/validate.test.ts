import { describe, expect, it } from 'vitest'
import { bool, int, mediaKey, optionalHttpUrl, slugify, str, strList, ValidationError } from '../server/lib/validate'

describe('server/lib/validate', () => {
  it('validates strings and required/max constraints', () => {
    expect(str('  Cynest  ', 'name', { required: true })).toBe('Cynest')
    expect(() => str('   ', 'name', { required: true })).toThrow(ValidationError)
    expect(() => str('abcdef', 'name', { max: 5 })).toThrow(ValidationError)
  })

  it('validates integers with bounds and fallback', () => {
    expect(int(undefined, 'qty', { fallback: 1 })).toBe(1)
    expect(int('25', 'qty', { min: 1, max: 100 })).toBe(25)
    expect(() => int(-1, 'qty', { min: 0 })).toThrow(ValidationError)
    expect(() => int(1.5, 'qty')).toThrow(ValidationError)
  })

  it('parses booleans, string lists, slugs, and media keys', () => {
    expect(bool('true')).toBe(true)
    expect(bool(1)).toBe(true)
    expect(bool(0)).toBe(false)
    expect(strList([' a ', '', 'b'], 'specs', 5, 20)).toEqual(['a', 'b'])
    expect(() => strList(['a', 'b'], 'specs', 1, 20)).toThrow(ValidationError)
    expect(slugify('Ganci Akrilik & Kayu!')).toBe('ganci-akrilik-kayu')
    expect(mediaKey('products/seed/ganci-akrilik.webp')).toBe('products/seed/ganci-akrilik.webp')
    expect(() => mediaKey('../secret.webp')).toThrow(ValidationError)
    expect(() => mediaKey('products/a.svg')).toThrow(ValidationError)
  })

  it('validates optional http/https URLs', () => {
    expect(optionalHttpUrl('', 'shopee_url')).toBe('')
    expect(optionalHttpUrl('   ', 'shopee_url')).toBe('')
    expect(optionalHttpUrl('https://shopee.co.id/cynest', 'shopee_url')).toBe('https://shopee.co.id/cynest')
    expect(optionalHttpUrl('shopee.co.id/cynest', 'shopee_url')).toBe('https://shopee.co.id/cynest')
    expect(() => optionalHttpUrl('javascript:alert(1)', 'shopee_url')).toThrow(ValidationError)
    expect(() => optionalHttpUrl('not-a-url', 'shopee_url')).toThrow(ValidationError)
  })
})
