import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const markSvg = readFileSync('aset/svg/cynest-mark.svg', 'utf8')
const PINE = '#0F5D53'
const LIME = '#D7E030'

mkdirSync('public/icons', { recursive: true })
const colored = (color) => Buffer.from(markSvg.replace(/currentColor/g, color))

async function renderIconBuffer(size, { padding = 0.14, bg = PINE, fg = LIME } = {}) {
  const inner = Math.round(size * (1 - padding * 2))
  const mark = await sharp(colored(fg), { density: 384 }).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: bg } }).composite([{ input: mark, gravity: 'center' }]).png().toBuffer()
}

async function icon(file, size, opts = {}) {
  const buf = await renderIconBuffer(size, opts)
  writeFileSync(`public/icons/${file}`, buf)
  console.log('✓', file)
}

function buildIco(entries) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)

  const dirSize = 16 * entries.length
  let offset = 6 + dirSize
  const dir = Buffer.alloc(dirSize)

  entries.forEach(({ size, buffer }, i) => {
    const pos = i * 16
    dir.writeUInt8(size >= 256 ? 0 : size, pos)
    dir.writeUInt8(size >= 256 ? 0 : size, pos + 1)
    dir.writeUInt8(0, pos + 2)
    dir.writeUInt8(0, pos + 3)
    dir.writeUInt16LE(1, pos + 4)
    dir.writeUInt16LE(32, pos + 6)
    dir.writeUInt32LE(buffer.length, pos + 8)
    dir.writeUInt32LE(offset, pos + 12)
    offset += buffer.length
  })

  return Buffer.concat([header, dir, ...entries.map((e) => e.buffer)])
}

await icon('favicon-48x48.png', 48)
await icon('favicon-96x96.png', 96)
await icon('icon-192.png', 192)
await icon('icon-512.png', 512)
await icon('maskable-512.png', 512, { padding: 0.24 }) // area aman maskable 80%
await icon('apple-touch-icon.png', 180)

const icoEntries = await Promise.all(
  [16, 32, 48].map(async (size) => ({
    size,
    buffer: await renderIconBuffer(size, { padding: 0.12 }),
  })),
)
writeFileSync('public/favicon.ico', buildIco(icoEntries))
console.log('✓ favicon.ico')

const innerMark = markSvg
  .replace(/^<svg[^>]*>\s*/i, '')
  .replace(/\s*<\/svg>\s*$/i, '')
  .replace(/currentColor/g, LIME)

const squareSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" fill="none">\n  <rect width="192" height="192" rx="40" fill="${PINE}"/>\n  <g transform="translate(27 30.34) scale(0.8188)">\n${innerMark}\n  </g>\n</svg>\n`
writeFileSync('public/favicon.svg', squareSvg)
console.log('✓ favicon.svg')
