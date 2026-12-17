import { describe, expect, it } from 'vitest'
import { hashPassword, signSession, validatePasswordChange, verifyPassword, verifySession } from '../server/lib/auth'

describe('auth PBKDF2 & HMAC session', () => {
  it('hashes and verifies password correctly', async () => {
    const hash = await hashPassword('cynest-rahasia-123', 10_000)
    expect(hash.startsWith('pbkdf2$10000$')).toBe(true)
    expect(await verifyPassword('cynest-rahasia-123', hash)).toBe(true)
    expect(await verifyPassword('salah-password', hash)).toBe(false)
    expect(await verifyPassword('cynest-rahasia-123', 'invalid-format')).toBe(false)
  })

  it('signs and verifies session, rejecting expired or tampered tokens', async () => {
    const secret = 'test-secret-key-32-chars-minimum!'
    const now = 1_700_000_000_000
    const token = await signSession(secret, 60, now)

    expect(await verifySession(secret, token, now + 30_000)).toBe(true)
    expect(await verifySession(secret, token, now + 61_000)).toBe(false)
    expect(await verifySession('wrong-secret', token, now + 1_000)).toBe(false)
    expect(await verifySession(secret, token + 'x', now + 1_000)).toBe(false)
    expect(await verifySession(secret, undefined, now)).toBe(false)
  })

  it('validates password change rules', () => {
    expect(validatePasswordChange('', 'baru12345', 'baru12345')?.field).toBe('current_password')
    expect(validatePasswordChange('lama1234', 'pendek', 'pendek')?.field).toBe('new_password')
    expect(validatePasswordChange('lama1234', 'baru12345', 'beda12345')?.field).toBe('confirm_password')
    expect(validatePasswordChange('lama12345', 'lama12345', 'lama12345')?.field).toBe('new_password')
    expect(validatePasswordChange('lama12345', 'baru12345', 'baru12345')).toBeNull()
  })
})
