const idr = new Intl.NumberFormat('id-ID')

export const formatRupiah = (n: number) => `Rp ${idr.format(n)}`

/** 15000 -> "15k", 1500000 -> "1,5jt" */
export function formatShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toString().replace('.', ',')}jt`
  if (n >= 1000) return `${Math.round((n / 1000) * 10) / 10}k`.replace('.', ',')
  return String(n)
}

export function formatPriceRange(min: number, max: number | null, short = true): string {
  const f = short ? formatShort : formatRupiah
  if (!max || max === min) return f(min)
  return `${f(min)} – ${f(max)}`
}

export function formatEstimate(min: number, max: number): string {
  if (!min && !max) return 'Menunggu penawaran'
  return max > min ? `Rp ${formatShort(min)}–${formatShort(max)}` : `Rp ${formatShort(min)}`
}
