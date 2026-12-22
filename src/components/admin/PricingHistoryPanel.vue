<script setup lang="ts">
import { computed, ref } from 'vue'
import { confirmDialog } from '@/composables/useConfirm'
import { ApiError } from '@/lib/api'
import { formatRupiah } from '@/lib/format'
import { pricingRepository } from '@/repositories/pricingRepository'
import type { PriceCalculation } from '@shared/pricing'

const props = defineProps<{
  calculations: PriceCalculation[]
}>()

const emit = defineEmits<{
  load: [calc: PriceCalculation, asCopy: boolean]
  refresh: []
}>()

const search = ref('')
const err = ref('')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.calculations
  return props.calculations.filter(
    (c) => c.name.toLowerCase().includes(q) || c.notes.toLowerCase().includes(q),
  )
})

async function remove(c: PriceCalculation) {
  if (!(await confirmDialog({
    title: `Hapus "${c.name}"?`,
    message: 'Riwayat kalkulasi ini akan dihapus permanen. Master bahan & mesin tetap tersimpan.',
    confirmText: 'Hapus',
    danger: true,
  }))) return
  err.value = ''
  try {
    await pricingRepository.deleteCalculation(c.id)
    emit('refresh')
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menghapus kalkulasi'
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm font-semibold text-muted">{{ filtered.length }} kalkulasi tersimpan</p>
      <input v-model="search" type="search" placeholder="Cari produk atau catatan…" class="input !min-h-10 w-full text-base sm:w-64 md:text-sm" />
    </div>

    <p v-if="err" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>

    <div v-if="!filtered.length" class="rounded-3xl border border-dashed border-ink/15 bg-card p-8 text-center">
      <p class="font-bold">Belum ada riwayat kalkulasi</p>
      <p class="mt-1 text-sm text-muted">Simpan hasil perhitungan dari tab <b>Hitung</b> supaya mudah dipakai ulang kapan saja.</p>
    </div>

    <ul v-else class="grid gap-3 md:grid-cols-2">
      <li v-for="c in filtered" :key="c.id" class="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-card p-4">
        <div class="space-y-2">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="truncate font-extrabold">{{ c.name }}</p>
              <p class="text-xs text-muted tabular">
                {{ c.updated_at.slice(0, 10) }} · {{ c.quantity }} pcs · {{ c.pricing_mode === 'margin' ? 'Margin' : 'Markup' }} {{ c.target_percent }}%
              </p>
            </div>
            <span
              class="eyebrow shrink-0 rounded-full px-2.5 py-0.5 tabular"
              :class="c.estimated_profit >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'"
            >
              Margin {{ c.actual_margin_percent }}%
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 rounded-xl bg-surface p-3 text-xs">
            <div>
              <p class="text-muted">HPP / unit</p>
              <p class="font-bold tabular">{{ formatRupiah(c.unit_cost) }}</p>
            </div>
            <div>
              <p class="text-muted">Harga Jual / unit</p>
              <p class="font-extrabold text-primary tabular">{{ formatRupiah(c.recommended_unit_price) }}</p>
            </div>
            <div>
              <p class="text-muted">Total Omset</p>
              <p class="font-bold tabular">{{ formatRupiah(c.total_revenue) }}</p>
            </div>
            <div>
              <p class="text-muted">Estimasi Laba</p>
              <p class="font-bold tabular" :class="c.estimated_profit >= 0 ? 'text-emerald-700' : 'text-danger'">
                {{ formatRupiah(c.estimated_profit) }}
              </p>
            </div>
          </div>

          <p v-if="c.notes" class="truncate text-xs text-muted">{{ c.notes }}</p>
        </div>

        <div class="grid grid-cols-3 gap-2 border-t border-ink/10 pt-2.5 sm:flex sm:flex-wrap sm:justify-end">
          <button type="button" class="min-h-10 rounded-xl bg-primary px-3 text-xs font-bold text-highlight hover:opacity-90 sm:min-h-9 sm:px-3.5" @click="emit('load', c, false)">Buka</button>
          <button type="button" class="min-h-10 rounded-xl border border-ink/15 bg-surface px-3 text-xs font-bold text-primary hover:bg-ink/5 sm:min-h-9 sm:px-3.5" @click="emit('load', c, true)">Duplikat</button>
          <button type="button" class="min-h-10 rounded-xl bg-red-100 px-3 text-xs font-bold text-red-700 hover:bg-red-200 sm:min-h-9 sm:px-3.5" @click="remove(c)">Hapus</button>
        </div>
      </li>
    </ul>
  </div>
</template>
