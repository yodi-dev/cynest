import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const mode = process.argv.includes('--remote') ? '--remote' : '--local'
const dir = 'seed-out/media/products/seed'
for (const f of readdirSync(dir)) {
  const key = `products/seed/${f}`
  const r = spawnSync('npx', ['wrangler', 'r2', 'object', 'put', `cynest-media/${key}`, '--file', `${dir}/${f}`, '--content-type', 'image/webp', mode], { stdio: 'inherit', shell: true })
  if (r.status !== 0) {
    console.error('Gagal upload', key)
    process.exit(1)
  }
}
console.log('Selesai upload seed ke R2', mode)
