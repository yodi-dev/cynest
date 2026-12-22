import type { Order } from '@shared/types'

const PROD_LABELS: Record<string, string> = {
  baru: 'Baru',
  desain_acc: 'ACC Desain',
  produksi: 'Produksi',
  selesai: 'Selesai',
  batal: 'Batal',
}

const PROD_LABELS_SHORT: Record<string, string> = {
  ...PROD_LABELS,
  desain_acc: 'ACC',
}

export function orderStatusBadge(o: Pick<Order, 'production_status' | 'payment_status'>): string {
  if (o.production_status === 'selesai') {
    if (o.payment_status === 'paid') return 'bg-primary/10 text-primary'
    if (o.payment_status === 'dp') return 'bg-amber-100 text-amber-800'
    return 'bg-red-100 text-red-700'
  }
  if (o.production_status === 'baru') return 'bg-sky-100 text-sky-800'
  if (o.production_status === 'desain_acc') return 'bg-amber-100 text-amber-800'
  if (o.production_status === 'produksi') return 'bg-emerald-100 text-emerald-800'
  return 'bg-ink/10 text-muted'
}

export function orderStatusLabel(
  o: Pick<Order, 'production_status' | 'payment_status'>,
  opts: { short?: boolean } = {},
): string {
  const map = opts.short ? PROD_LABELS_SHORT : PROD_LABELS
  const pay = o.payment_status === 'paid' ? ' · Lunas' : o.payment_status === 'dp' ? ' · DP' : ' · Belum Bayar'
  return `${map[o.production_status] ?? o.production_status}${pay}`
}
