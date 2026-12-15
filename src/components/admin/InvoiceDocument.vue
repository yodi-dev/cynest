<script setup lang="ts">
import { computed } from 'vue'
import type { PaymentMethod, StudioSettings } from '@shared/types'
import { formatRupiah } from '@/lib/format'

export interface InvoiceLine {
  name: string
  price: number
  qty: number
}

const props = defineProps<{
  invoiceNo: string
  invoiceDate: string
  customerName: string
  lines: InvoiceLine[]
  shippingCost: number
  depositAmount: number
  settings: StudioSettings
  paymentMethods?: PaymentMethod[]
}>()

const subTotal = computed(() => props.lines.reduce((s, l) => s + (Number(l.price) || 0) * (Number(l.qty) || 0), 0))
const grandTotal = computed(() => Math.max(0, subTotal.value + (Number(props.shippingCost) || 0) - (Number(props.depositAmount) || 0)))
const paddedRows = computed(() => Math.max(0, 7 - props.lines.length))
const bankLines = computed(() => {
  const lines: string[] = []
  for (const m of props.paymentMethods ?? []) {
    if (!m.is_active || !m.account_info.trim()) continue
    lines.push(m.name, ...m.account_info.split('\n').map((s) => s.trim()).filter(Boolean))
  }
  if (lines.length) return lines
  return props.settings.payment_bank_info.split('\n').map((s) => s.trim()).filter(Boolean)
})

function formatPhoneDisplay(wa: string) {
  const digits = wa.replace(/\D/g, '')
  if (digits.startsWith('62')) return `+62 ${digits.slice(2, 5)}-${digits.slice(5, 9)}-${digits.slice(9)}`
  return wa
}
</script>

<template>
  <article class="invoice-sheet mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-white text-ink shadow-xl print:min-h-[297mm] print:shadow-none">
    <!-- Top Header: Ribbon Logo + INVOICE -->
    <div class="flex items-start justify-between px-10 pb-8">
      <div class="flex w-36 flex-col items-center justify-center bg-primary px-4 pb-6 pt-8 text-white">
        <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest Creative Studio" class="h-24 w-auto" />
      </div>
      <h1 class="pt-12 font-display text-4xl font-extrabold tracking-tight text-primary">INVOICE</h1>
    </div>

    <!-- Meta Info -->
    <div class="grid grid-cols-[1.1fr_0.9fr] gap-8 px-10">
      <div>
        <p class="text-xs font-bold uppercase tracking-wider text-primary">Invoice To</p>
        <p class="mt-1 font-display text-2xl font-extrabold uppercase text-ink">{{ customerName }}</p>
        <div class="my-4 h-0.5 w-60 bg-primary"></div>
        <p class="text-xs font-semibold text-muted">Contact :</p>
        <dl class="mt-1 space-y-0.5 text-sm text-ink">
          <div class="flex gap-3">
            <dt class="w-16 text-muted">Phone</dt>
            <dd>: {{ formatPhoneDisplay(settings.whatsapp) }}</dd>
          </div>
          <div class="flex gap-3">
            <dt class="w-16 text-muted">E-mail</dt>
            <dd>: {{ settings.studio_email }}</dd>
          </div>
        </dl>
      </div>

      <div class="pt-1 text-sm">
        <dl class="space-y-1">
          <div class="flex gap-2">
            <dt class="w-28 font-bold uppercase text-primary">Invoice No</dt>
            <dd class="font-semibold tabular">: {{ invoiceNo }}</dd>
          </div>
          <div class="flex gap-2">
            <dt class="w-28 font-bold uppercase text-primary">Invoice Date</dt>
            <dd class="tabular">: {{ invoiceDate }}</dd>
          </div>
        </dl>
        <div class="mt-6">
          <p class="font-semibold text-muted">Payment Method :</p>
          <p v-for="line in bankLines" :key="line" class="mt-0.5 font-medium text-ink">{{ line }}</p>
        </div>
      </div>
    </div>

    <!-- Item Table -->
    <div class="mt-8 px-10">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="border border-primary/50 text-left text-xs font-bold uppercase tracking-wider text-primary">
            <th class="w-12 px-3 py-2.5">#</th>
            <th class="px-3 py-2.5">Item Name</th>
            <th class="w-32 px-3 py-2.5 text-right">Price</th>
            <th class="w-20 px-3 py-2.5 text-center">Qty</th>
            <th class="w-36 px-3 py-2.5 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, idx) in lines"
            :key="idx"
            :class="idx % 2 === 0 ? 'bg-primary/[0.12]' : 'bg-primary/[0.04]'"
          >
            <td class="px-3 py-2.5 font-semibold tabular">{{ idx + 1 }}</td>
            <td class="px-3 py-2.5 font-medium">{{ item.name }}</td>
            <td class="px-3 py-2.5 text-right tabular">{{ formatRupiah(item.price) }}</td>
            <td class="px-3 py-2.5 text-center tabular">{{ item.qty }}</td>
            <td class="px-3 py-2.5 text-right font-semibold tabular">{{ formatRupiah(item.price * item.qty) }}</td>
          </tr>
          <tr
            v-for="n in paddedRows"
            :key="'pad-' + n"
            :class="(lines.length + n - 1) % 2 === 0 ? 'bg-primary/[0.12]' : 'bg-primary/[0.04]'"
          >
            <td class="px-3 py-2.5 text-muted tabular">{{ lines.length + n }}</td>
            <td class="px-3 py-2.5"></td>
            <td class="px-3 py-2.5"></td>
            <td class="px-3 py-2.5"></td>
            <td class="px-3 py-2.5"></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Totals & Terms + Stamp Watermark -->
    <div class="relative mt-auto grid grid-cols-[1.1fr_0.9fr] items-end gap-8 px-10 pb-8 pt-10">
      <div class="space-y-4">
        <div>
          <p class="text-xs font-bold text-ink">Terms &amp; Conditions</p>
          <p class="mt-1 max-w-xs text-[11px] leading-relaxed text-muted">{{ settings.invoice_terms }}</p>
        </div>
        <p class="font-display text-sm font-extrabold uppercase tracking-wide text-primary">
          Thanks for order in Cynest
        </p>
      </div>

      <div class="relative">
        <!-- Circular Studio Stamp Watermark -->
        <svg viewBox="0 0 120 120" class="pointer-events-none absolute -top-10 right-2 size-28 opacity-20" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#0F5D53" stroke-width="2.5" />
          <circle cx="60" cy="60" r="38" fill="none" stroke="#0F5D53" stroke-width="1.5" />
          <text x="60" y="64" text-anchor="middle" fill="#0F5D53" font-size="11" font-weight="800" font-family="sans-serif">CYNEST</text>
          <text x="60" y="20" text-anchor="middle" fill="#0F5D53" font-size="7" font-weight="700">CREATIVE STUDIO</text>
          <text x="60" y="106" text-anchor="middle" fill="#0F5D53" font-size="7" font-weight="700">ORIGINAL STAMP</text>
        </svg>

        <dl class="relative space-y-1.5 text-sm">
          <div class="flex justify-between border-b border-primary/25 pb-1.5">
            <dt class="text-muted">Sub Total</dt>
            <dd class="font-bold tabular">: {{ formatRupiah(subTotal) }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-muted">Shipping</dt>
            <dd class="tabular">: {{ shippingCost > 0 ? formatRupiah(shippingCost) : 'free' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-muted">Deposit / DP</dt>
            <dd class="tabular">: {{ depositAmount > 0 ? formatRupiah(depositAmount) : '-' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-muted">Tax</dt>
            <dd>: -</dd>
          </div>
        </dl>

        <div class="relative mt-3 flex items-center justify-between bg-primary px-4 py-2.5 text-white">
          <span class="font-bold">Total :</span>
          <span class="font-display text-lg font-extrabold text-highlight tabular">{{ formatRupiah(grandTotal) }}</span>
        </div>
      </div>
    </div>

    <!-- Bottom Tagline Banner -->
    <footer class="flex items-center justify-between bg-primary px-10 py-4 text-white">
      <p class="font-display text-base font-extrabold uppercase leading-tight tracking-wide text-highlight">
        A Little Space.<br />A Lot Of Ideas.
      </p>
      <img src="/brand/cynest-logo-lime-white.svg" alt="" class="h-10 w-auto" />
    </footer>
  </article>
</template>
