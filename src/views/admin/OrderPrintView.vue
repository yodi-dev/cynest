<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { usePaymentMethods } from '@/composables/usePaymentMethods'
import type { OrderDetail } from '@shared/types'
import { useCatalog } from '@/composables/useCatalog'
import { orderRepository } from '@/repositories/orderRepository'
import InvoiceDocument, { type InvoiceLine } from '@/components/admin/InvoiceDocument.vue'
import ShippingLabelDocument from '@/components/admin/ShippingLabelDocument.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'

const route = useRoute()
const { settings } = useCatalog()
const { methods: paymentMethods } = usePaymentMethods()
const order = ref<OrderDetail | null>(null)
const loading = ref(true)
const err = ref('')

const docType = ref<'invoice' | 'resi'>(route.query.doc === 'resi' ? 'resi' : 'invoice')
const invoiceNo = ref('')
const invoiceDate = ref(new Date().toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-'))
const shipDate = ref(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase())
const originId = ref('CYN-WNY-01')
const lines = ref<InvoiceLine[]>([])
const shippingCost = ref(0)
const customerAddress = ref('')

onMounted(async () => {
  try {
    const res = await orderRepository.get(String(route.params.id))
    order.value = res
    invoiceNo.value = res.order_code
    shippingCost.value = res.shipping_cost || 0
    customerAddress.value = res.customer_address || ''
    if (res.items.length) {
      lines.value = res.items.map((it) => ({
        name: it.notes ? `${it.product_name} (${it.notes})` : it.product_name,
        price: it.unit_price_min,
        qty: it.quantity,
      }))
    } else {
      const qty = Math.max(1, res.quantity || 1)
      const total = res.total_amount ?? res.estimated_min ?? 0
      lines.value = [
        {
          name: res.title || 'Custom Order Cynest',
          price: Math.round(total / qty),
          qty,
        },
      ]
    }
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal memuat order'
  } finally {
    loading.value = false
  }
})

const itemSummary = computed(() => {
  if (!order.value) return ''
  const cnt = lines.value.length || 1
  const qty = lines.value.reduce((s, l) => s + (Number(l.qty) || 0), 0) || order.value.quantity
  return `${cnt} Item · ${qty} pcs`
})

function addLine() {
  lines.value.push({ name: 'Item tambahan', price: 0, qty: 1 })
}
function removeLine(i: number) {
  if (lines.value.length > 1) lines.value.splice(i, 1)
}
function printDoc() {
  window.print()
}
</script>

<template>
  <div class="min-h-dvh bg-surface pb-12 print:bg-white print:pb-0">
    <!-- Toolbar Non-Print -->
    <header class="print:hidden sticky top-0 z-20 border-b border-ink/10 bg-card/95 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 backdrop-blur">
      <div class="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <RouterLink :to="`/admin/order/${route.params.id}`" class="btn btn-outline !min-h-10 !rounded-xl !px-3.5 !text-xs">← Kembali ke Order</RouterLink>
          <div class="flex rounded-xl bg-surface p-1">
            <button type="button" class="rounded-lg px-3 py-1.5 text-xs font-bold" :class="docType === 'invoice' ? 'bg-primary text-highlight' : 'text-ink'" @click="docType = 'invoice'">
              Invoice (A4)
            </button>
            <button type="button" class="rounded-lg px-3 py-1.5 text-xs font-bold" :class="docType === 'resi' ? 'bg-primary text-highlight' : 'text-ink'" @click="docType = 'resi'">
              Resi Pengiriman (A6)
            </button>
          </div>
        </div>
        <button type="button" class="btn btn-primary !min-h-10 !rounded-xl !text-xs" @click="printDoc">Cetak / Simpan PDF</button>
      </div>
    </header>

    <div v-if="loading" class="mx-auto max-w-[900px] p-6"><Skeleton class="h-96" /></div>
    <div v-else-if="err || !order" class="mx-auto max-w-lg p-6">
      <EmptyState title="Order tidak ditemukan" :text="err">
        <RouterLink to="/admin/order" class="btn btn-primary">Kembali ke Daftar Order</RouterLink>
      </EmptyState>
    </div>

    <div v-else class="mx-auto max-w-[1100px] px-4 pt-6 print:max-w-none print:p-0">
      <!-- Panel Edit Cepat sebelum Cetak -->
      <section class="print:hidden mb-6 rounded-2xl border border-ink/10 bg-card p-4">
        <p class="eyebrow text-primary">Sesuaikan data sebelum cetak (tidak ikut tercetak)</p>

        <div v-if="docType === 'invoice'" class="mt-3 space-y-3">
          <div class="grid gap-3 sm:grid-cols-3">
            <label class="block text-xs font-semibold text-muted">No. Invoice<input v-model="invoiceNo" class="input mt-1 !min-h-9 text-base font-bold md:text-xs" /></label>
            <label class="block text-xs font-semibold text-muted">Tanggal Invoice<input v-model="invoiceDate" class="input mt-1 !min-h-9 text-base md:text-xs" /></label>
            <label class="block text-xs font-semibold text-muted">Ongkir (Rp · 0 = Free)<NumberInput v-model="shippingCost" min="0" class="input mt-1 !min-h-9 text-base font-bold tabular md:text-xs" /></label>
          </div>
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-ink">Baris Item Invoice</span>
              <button type="button" class="btn btn-outline !min-h-8 !rounded-lg !px-3 !text-xs" @click="addLine">+ Tambah Baris</button>
            </div>
            <div v-for="(l, idx) in lines" :key="idx" class="grid grid-cols-[1fr_76px_auto] gap-2 sm:grid-cols-[1fr_110px_70px_auto]">
              <input v-model="l.name" class="input col-span-3 !min-h-9 text-base sm:col-span-1 md:text-xs" placeholder="Nama item" />
              <NumberInput v-model="l.price" min="0" class="input !min-h-9 text-base tabular md:text-xs" placeholder="Harga" />
              <NumberInput v-model="l.qty" min="1" class="input !min-h-9 text-base tabular md:text-xs" placeholder="Qty" />
              <button type="button" class="btn btn-danger !min-h-9 !rounded-lg !px-2.5 !text-xs" :disabled="lines.length <= 1" @click="removeLine(idx)">✕</button>
            </div>
          </div>
        </div>

        <div v-else class="mt-3 grid gap-3 sm:grid-cols-3">
          <label class="block text-xs font-semibold text-muted">Origin ID<input v-model="originId" class="input mt-1 !min-h-9 font-mono text-base md:text-xs" /></label>
          <label class="block text-xs font-semibold text-muted">Tanggal Kirim<input v-model="shipDate" class="input mt-1 !min-h-9 text-base md:text-xs" /></label>
          <label class="block text-xs font-semibold text-muted sm:col-span-3">Alamat Pengiriman<textarea v-model="customerAddress" rows="2" class="input mt-1 text-base md:text-xs"></textarea></label>
        </div>
      </section>

      <div v-if="docType === 'invoice'" class="overflow-x-auto pb-2 print:overflow-visible print:pb-0">
        <InvoiceDocument
          class="min-w-[680px] print:min-w-0"
          :invoice-no="invoiceNo"
          :invoice-date="invoiceDate"
          :customer-name="order.customer_name"
          :lines="lines"
          :shipping-cost="shippingCost"
          :deposit-amount="order.paid_amount"
          :payment-methods="paymentMethods"
          :settings="settings"
        />
      </div>

      <ShippingLabelDocument
        v-else
        :origin-id="originId"
        :order-code="order.order_code"
        :item-summary="itemSummary"
        :ship-date="shipDate"
        :customer-name="order.customer_name"
        :customer-address="customerAddress"
        :customer-phone="order.customer_whatsapp"
        :settings="settings"
      />
    </div>
  </div>
</template>
