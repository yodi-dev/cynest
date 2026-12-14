import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const markSvg = readFileSync('aset/svg/cynest-mark.svg', 'utf8')
const PINE = '#0F5D53'
const LIME = '#D7E030'

mkdirSync('public/icons', { recursive: true })
const colored = (color) => Buffer.from(markSvg.replace(/currentColor/g, color))

async function icon(file, size, { padding = 0.14, bg = PINE, fg = LIME, radius = 0 } = {}) {
  const inner = Math.round(size * (1 - padding * 2))
  const mark = await sharp(colored(fg), { density: 384 }).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  let img = sharp({ create: { width: size, height: size, channels: 4, background: bg } }).composite([{ input: mark, gravity: 'center' }])
  await img.png().toFile(`public/icons/${file}`)
  console.log('✓', file)
}

await icon('icon-192.png', 192)
await icon('icon-512.png', 512)
await icon('maskable-512.png', 512, { padding: 0.24 }) // area aman maskable 80%
await icon('apple-touch-icon.png', 180)
writeFileSync('public/favicon.svg', markSvg.replace(/currentColor/g, PINE))
console.log('✓ favicon.svg')
