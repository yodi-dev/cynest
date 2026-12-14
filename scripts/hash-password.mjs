import { createInterface } from 'node:readline/promises'
import { webcrypto as crypto } from 'node:crypto'

const rl = createInterface({ input: process.stdin, output: process.stdout })
const password = process.argv[2] || (await rl.question('Password admin baru: '))
rl.close()
if (!password || password.length < 8) {
  console.error('Password minimal 8 karakter.')
  process.exit(1)
}

const ITER = 100_000
const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256)
const b64 = (u8) => Buffer.from(u8).toString('base64')
const hash = `pbkdf2$${ITER}$${b64(salt)}$${b64(new Uint8Array(bits))}`
const secret = b64(crypto.getRandomValues(new Uint8Array(32)))

console.log('\nSalin ke .dev.vars (lokal), dan simpan sebagai secret Cloudflare untuk produksi:\n')
console.log(`ADMIN_PASSWORD_HASH=${hash}`)
console.log(`SESSION_SECRET=${secret}\n`)
