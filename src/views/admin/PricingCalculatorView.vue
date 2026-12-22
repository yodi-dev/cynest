<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import NumberInput from '@/components/ui/NumberInput.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import PricingHistoryPanel from '@/components/admin/PricingHistoryPanel.vue'
import PricingMasterPanel from '@/components/admin/PricingMasterPanel.vue'
import { useCatalog } from '@/composables/useCatalog'
import { confirmDialog } from '@/composables/useConfirm'
import { ApiError } from '@/lib/api'
import { formatRupiah } from '@/lib/format'
import { pricingRepository } from '@/repositories/pricingRepository'
import {
  calculatePricing,
  DEFAULT_QTY_TIERS,
  emptyCalculationItems,
  formatWaQuote,
  LABOR_MODE_LABELS,
  LABOR_MODES,
  MACHINE_MODE_LABELS,
  MACHINE_MODES,
  MATERIAL_MODE_LABELS,
  MATERIAL_MODES,
  normalizeName,
  ROUNDING_OPTIONS,
  simulateQtyTiers,
  type CalcExtraItem,
  type CalcLaborItem,
  type CalcMachineItem,
  type CalcMaterialItem,
  type CalculationItems,
  type PriceCalculation,
  type PricingMachine,
  type PricingMaterial,
  type PricingMode,
  type RoundingStep,
} from '@shared/pricing'

const { settings } = useCatalog()

const activeTab = ref<'calc' | 'history' | 'master'>('calc')
const loading = ref(true)
const saving = ref(false)
const err = ref('')
const msg = ref('')
const waCopied = ref(false)

const masterMaterials = ref<PricingMaterial[]>([])
const masterMachines = ref<PricingMachine[]>([])
const savedCalculations = ref<PriceCalculation[]>([])

// ── State Form Kalkulasi ────────────────────────────────────────────────────
const currentId = ref<string | null>(null)
const calcName = ref('')
const quantity = ref<number>(10)
const pricingMode = ref<PricingMode>('margin')
const targetPercent = ref<number>(40)
const roundingStep = ref<RoundingStep>(500)
const designCostInMargin = ref(true)
const overrideUnitPrice = ref<number | ''>('')
const notes = ref('')
const items = ref<CalculationItems>(emptyCalculationItems())

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2, 10))

function newMaterialRow(): CalcMaterialItem {
  return {
    id: uid(),
    material_id: null,
    name: '',
    mode: 'unit',
    price: 0,
    unit_label: 'pcs',
    usage_qty: quantity.value || 1,
    qty_follows_order: true,
    sheet_calc_mode: 'yield',
    sheet_width: null,
    sheet_height: null,
    item_width: null,
    item_height: null,
    sheet_yield: null,
    round_up_sheet: false,
    waste_percent: 0,
    update_master: false,
  }
}

function newMachineRow(): CalcMachineItem {
  return {
    id: uid(),
    machine_id: null,
    name: '',
    mode: 'per_minute',
    rate: 0,
    duration: 10,
    per_unit: false,
    update_master: false,
  }
}

function newLaborRow(kind: 'design' | 'labor'): CalcLaborItem {
  return {
    id: uid(),
    name: kind === 'design' ? 'Jasa Desain & Layout' : 'Finishing & Packing',
    kind,
    mode: kind === 'design' ? 'flat' : 'per_unit',
    rate: 0,
    duration: 1,
  }
}

function newExtraRow(): CalcExtraItem {
  return {
    id: uid(),
    name: '',
    mode: 'fixed',
    value: 0,
  }
}

function resetForm() {
  currentId.value = null
  calcName.value = ''
  quantity.value = 10
  pricingMode.value = 'margin'
  targetPercent.value = 40
  roundingStep.value = 500
  designCostInMargin.value = true
  overrideUnitPrice.value = ''
  notes.value = ''
  items.value = {
    materials: [newMaterialRow()],
    machines: [],
    labors: [],
    extras: [],
  }
  msg.value = ''
  err.value = ''
}

async function confirmReset() {
  if (!(await confirmDialog({
    title: 'Mulai kalkulasi baru?',
    message: 'Isian di layar akan dikosongkan. Data yang sudah disimpan tetap aman di tab Riwayat.',
    confirmText: 'Kosongkan',
  }))) return
  resetForm()
}

async function loadAll() {
  loading.value = true
  err.value = ''
  try {
    const [mats, mcs, calcs] = await Promise.all([
      pricingRepository.listMaterials(),
      pricingRepository.listMachines(),
      pricingRepository.listCalculations(),
    ])
    masterMaterials.value = mats
    masterMachines.value = mcs
    savedCalculations.value = calcs
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal memuat data kalkulator (periksa koneksi)'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  items.value = { materials: [newMaterialRow()], machines: [], labors: [], extras: [] }
  await loadAll()
})

// ── Lookup & Easy-Input Master Match (ala Kasiry) ───────────────────────────
function findMasterMaterial(row: CalcMaterialItem): PricingMaterial | undefined {
  const norm = normalizeName(row.name)
  if (!norm) return undefined
  return masterMaterials.value.find((m) => normalizeName(m.name) === norm)
    ?? (row.material_id ? masterMaterials.value.find((m) => m.id === row.material_id) : undefined)
}

function isMaterialModified(row: CalcMaterialItem, master: PricingMaterial): boolean {
  const numEq = (a: number | null | undefined, b: number | null | undefined) => Number(a ?? 0) === Number(b ?? 0)
  return (
    row.mode !== master.mode ||
    Number(row.price || 0) !== Number(master.price || 0) ||
    (row.unit_label || '').trim() !== (master.unit_label || '').trim() ||
    !numEq(row.waste_percent, master.waste_percent) ||
    (row.mode === 'sheet' && (
      !numEq(row.sheet_width, master.sheet_width) ||
      !numEq(row.sheet_height, master.sheet_height) ||
      !numEq(row.sheet_yield, master.sheet_yield)
    ))
  )
}

function materialSyncState(row: CalcMaterialItem): { status: 'empty' | 'new' | 'same' | 'modified'; master?: PricingMaterial } {
  if (!row.name.trim()) return { status: 'empty' }
  const master = masterMaterials.value.find((m) => normalizeName(m.name) === normalizeName(row.name))
  if (!master) return { status: 'new' }
  return isMaterialModified(row, master) ? { status: 'modified', master } : { status: 'same', master }
}

function onMaterialNameInput(row: CalcMaterialItem) {
  const exact = masterMaterials.value.find((m) => normalizeName(m.name) === normalizeName(row.name))
  if (exact && row.material_id !== exact.id) {
    row.material_id = exact.id
    row.name = exact.name
    row.mode = exact.mode
    row.price = exact.price
    row.unit_label = exact.unit_label
    row.sheet_width = exact.sheet_width
    row.sheet_height = exact.sheet_height
    row.sheet_yield = exact.sheet_yield
    row.waste_percent = exact.waste_percent
    row.sheet_calc_mode = exact.sheet_yield ? 'yield' : 'area'
    row.update_master = false
  } else if (!exact) {
    row.material_id = null
    row.update_master = false
  }
}

function findMasterMachine(row: CalcMachineItem): PricingMachine | undefined {
  const norm = normalizeName(row.name)
  if (!norm) return undefined
  return masterMachines.value.find((m) => normalizeName(m.name) === norm)
    ?? (row.machine_id ? masterMachines.value.find((m) => m.id === row.machine_id) : undefined)
}

function machineSyncState(row: CalcMachineItem): { status: 'empty' | 'new' | 'same' | 'modified'; master?: PricingMachine } {
  if (!row.name.trim()) return { status: 'empty' }
  const master = masterMachines.value.find((m) => normalizeName(m.name) === normalizeName(row.name))
  if (!master) return { status: 'new' }
  const modified = row.mode !== master.mode || Number(row.rate || 0) !== Number(master.rate || 0)
  return modified ? { status: 'modified', master } : { status: 'same', master }
}

function onMachineNameInput(row: CalcMachineItem) {
  const exact = masterMachines.value.find((m) => normalizeName(m.name) === normalizeName(row.name))
  if (exact && row.machine_id !== exact.id) {
    row.machine_id = exact.id
    row.name = exact.name
    row.mode = exact.mode
    row.rate = exact.rate
    row.update_master = false
  } else if (!exact) {
    row.machine_id = null
    row.update_master = false
  }
}

// ── Perhitungan Real-Time ───────────────────────────────────────────────────
const calcInput = computed(() => ({
  quantity: Math.max(1, Math.floor(Number(quantity.value) || 1)),
  pricing_mode: pricingMode.value,
  target_percent: Number(targetPercent.value) || 0,
  rounding_step: roundingStep.value,
  design_cost_in_margin: designCostInMargin.value,
  override_unit_price: overrideUnitPrice.value === '' ? null : Number(overrideUnitPrice.value),
  items: items.value,
}))

const result = computed(() => calculatePricing(calcInput.value))
const tierSimulations = computed(() => simulateQtyTiers(calcInput.value, DEFAULT_QTY_TIERS))

const breakdownBars = computed(() => {
  const total = result.value.total_cost || 1
  return [
    { label: 'Bahan', value: result.value.materials_total, pct: Math.round((result.value.materials_total / total) * 100), color: 'bg-primary' },
    { label: 'Mesin', value: result.value.machines_total, pct: Math.round((result.value.machines_total / total) * 100), color: 'bg-emerald-500' },
    { label: 'Desain', value: result.value.design_total, pct: Math.round((result.value.design_total / total) * 100), color: 'bg-amber-400' },
    { label: 'Tenaga', value: result.value.labor_total, pct: Math.round((result.value.labor_total / total) * 100), color: 'bg-sky-500' },
    { label: 'Tambahan', value: result.value.extras_total, pct: Math.round((result.value.extras_total / total) * 100), color: 'bg-zinc-400' },
  ].filter((b) => b.value > 0)
})

const newMastersCount = computed(() => {
  const seenMat = new Set<string>()
  const seenMc = new Set<string>()
  for (const r of items.value.materials) {
    if (materialSyncState(r).status === 'new') seenMat.add(normalizeName(r.name))
  }
  for (const r of items.value.machines) {
    if (machineSyncState(r).status === 'new') seenMc.add(normalizeName(r.name))
  }
  return seenMat.size + seenMc.size
})

// ── Aksi Simpan / Muat / WA ─────────────────────────────────────────────────
async function saveCalculation() {
  if (saving.value) return
  const cleanName = calcName.value.trim()
  if (!cleanName) {
    err.value = 'Isi nama kalkulasi / produk terlebih dahulu sebelum menyimpan.'
    return
  }
  saving.value = true
  err.value = ''
  msg.value = ''
  const payload = {
    name: cleanName,
    notes: notes.value.trim(),
    ...calcInput.value,
    items: {
      materials: items.value.materials
        .filter((m) => m.name.trim() || Number(m.price) > 0)
        .map((m) => ({
          ...m,
          material_id: findMasterMaterial(m)?.id ?? m.material_id ?? null,
          price: Number(m.price) || 0,
          usage_qty: Number(m.usage_qty) || 1,
          waste_percent: Number(m.waste_percent) || 0,
        })),
      machines: items.value.machines
        .filter((mc) => mc.name.trim() || Number(mc.rate) > 0)
        .map((mc) => ({
          ...mc,
          machine_id: findMasterMachine(mc)?.id ?? mc.machine_id ?? null,
          rate: Number(mc.rate) || 0,
          duration: Number(mc.duration) || 0,
        })),
      labors: items.value.labors
        .filter((l) => l.name.trim() || Number(l.rate) > 0)
        .map((l) => ({ ...l, rate: Number(l.rate) || 0, duration: Number(l.duration) || 0 })),
      extras: items.value.extras
        .filter((e) => e.name.trim() || Number(e.value) > 0)
        .map((e) => ({ ...e, value: Number(e.value) || 0 })),
    },
  }
  try {
    const res = currentId.value
      ? await pricingRepository.updateCalculation(currentId.value, payload)
      : await pricingRepository.createCalculation(payload)
    currentId.value = res.calculation.id
    items.value = structuredClone(res.calculation.items)
    await loadAll()

    const parts: string[] = []
    if (res.synced.created_materials > 0) parts.push(`+${res.synced.created_materials} bahan baru`)
    if (res.synced.updated_materials > 0) parts.push(`${res.synced.updated_materials} bahan diperbarui`)
    if (res.synced.created_machines > 0) parts.push(`+${res.synced.created_machines} mesin baru`)
    if (res.synced.updated_machines > 0) parts.push(`${res.synced.updated_machines} mesin diperbarui`)

    msg.value = parts.length
      ? `Kalkulasi tersimpan · Master: ${parts.join(', ')}.`
      : 'Kalkulasi tersimpan.'
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menyimpan kalkulasi (periksa koneksi)'
  } finally {
    saving.value = false
  }
}

function loadSaved(calc: PriceCalculation, asCopy: boolean) {
  currentId.value = asCopy ? null : calc.id
  calcName.value = asCopy ? `${calc.name} (Salinan)` : calc.name
  quantity.value = calc.quantity
  pricingMode.value = calc.pricing_mode
  targetPercent.value = calc.target_percent
  roundingStep.value = calc.rounding_step
  designCostInMargin.value = calc.design_cost_in_margin
  overrideUnitPrice.value = calc.override_unit_price ?? ''
  notes.value = calc.notes
  items.value = JSON.parse(JSON.stringify(calc.items)) as CalculationItems
  msg.value = asCopy ? 'Salinan dimuat. Klik Simpan untuk menyimpan sebagai kalkulasi baru.' : 'Riwayat dimuat.'
  err.value = ''
  activeTab.value = 'calc'
}

async function copyWaQuote() {
  const text = formatWaQuote(calcName.value, settings.value.studio_name, result.value, notes.value)
  try {
    await navigator.clipboard.writeText(text)
    waCopied.value = true
    setTimeout(() => { waCopied.value = false }, 2200)
  } catch {
    err.value = 'Gagal menyalin ke clipboard.'
  }
}
</script>

<template>
  <div class="space-y-5">
    <!-- Datalist autocomplete untuk easy-input ala Kasiry -->
    <datalist id="pricing-materials-list">
      <option v-for="m in masterMaterials" :key="m.id" :value="m.name">
        {{ formatRupiah(m.price) }} / {{ m.unit_label }}
      </option>
    </datalist>
    <datalist id="pricing-machines-list">
      <option v-for="m in masterMachines" :key="m.id" :value="m.name">
        {{ formatRupiah(m.rate) }} ({{ MACHINE_MODE_LABELS[m.mode] }})
      </option>
    </datalist>

    <header class="space-y-3 border-b border-ink/10 pb-4 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-4 lg:space-y-0">
      <div class="flex items-center justify-between gap-2 lg:hidden">
        <RouterLink to="/admin/pengaturan" class="btn btn-outline !min-h-10 !rounded-xl !px-3.5 !text-xs">← Pengaturan</RouterLink>
        <button v-if="activeTab === 'calc'" type="button" class="btn btn-ghost !min-h-10 !rounded-xl !px-3.5 !text-xs" @click="confirmReset">+ Baru</button>
      </div>
      <div class="min-w-0">
        <h1 class="text-2xl font-extrabold leading-tight md:text-3xl">Kalkulator Harga</h1>
        <p class="mt-0.5 text-xs text-muted md:text-sm">Hitung HPP, rekomendasi harga jual, pembulatan &amp; estimasi laba</p>
      </div>
      <div class="flex flex-wrap items-center gap-2.5 lg:justify-end">
        <!-- Tabs -->
        <div class="grid w-full grid-cols-3 rounded-2xl border border-ink/10 bg-card p-1 sm:inline-flex sm:w-auto">
          <button
            type="button"
            class="min-h-11 whitespace-nowrap rounded-xl px-2 text-xs font-bold transition-colors sm:min-h-10 sm:px-4 sm:text-sm"
            :class="activeTab === 'calc' ? 'bg-primary text-highlight' : 'text-muted hover:text-ink'"
            @click="activeTab = 'calc'"
          >
            Hitung
          </button>
          <button
            type="button"
            class="min-h-11 whitespace-nowrap rounded-xl px-2 text-xs font-bold transition-colors sm:min-h-10 sm:px-4 sm:text-sm"
            :class="activeTab === 'history' ? 'bg-primary text-highlight' : 'text-muted hover:text-ink'"
            @click="activeTab = 'history'"
          >
            Riwayat ({{ savedCalculations.length }})
          </button>
          <button
            type="button"
            class="min-h-11 whitespace-nowrap rounded-xl px-2 text-xs font-bold transition-colors sm:min-h-10 sm:px-4 sm:text-sm"
            :class="activeTab === 'master' ? 'bg-primary text-highlight' : 'text-muted hover:text-ink'"
            @click="activeTab = 'master'"
          >
            Master Data
          </button>
        </div>
        <div v-if="activeTab === 'calc'" class="hidden shrink-0 lg:block">
          <button type="button" class="btn btn-ghost !min-h-10 !rounded-xl !text-xs" @click="confirmReset">+ Baru</button>
        </div>
      </div>
    </header>

    <div v-if="loading" class="space-y-4">
      <Skeleton class="h-28" />
      <Skeleton class="h-72" />
    </div>

    <template v-else>
      <Transition name="ui-pop">
        <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ msg }}</p>
      </Transition>
      <Transition name="ui-pop">
        <p v-if="err" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>
      </Transition>

      <!-- ── TAB HITUNG ── -->
      <div v-if="activeTab === 'calc'" class="grid min-w-0 items-start gap-4 pb-20 sm:gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:pb-0">
        <!-- Kolom Kiri: Form Input -->
        <div class="min-w-0 space-y-4 sm:space-y-5">
          <!-- Info Pesanan -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-extrabold sm:text-lg">Info Pesanan</h2>
              <span v-if="currentId" class="eyebrow rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">Sedang Edit Riwayat</span>
            </div>
            <div class="mt-3 grid gap-3 sm:grid-cols-[1fr_140px]">
              <label class="block">
                <span class="text-xs font-semibold text-muted">Nama Produk / Pesanan *</span>
                <input v-model="calcName" type="text" class="input mt-1 text-base font-semibold md:text-sm" maxlength="120" placeholder="mis. Plakat Wisuda Akrilik 5mm — Budi" />
              </label>
              <label class="block">
                <span class="text-xs font-semibold text-muted">Jumlah Pesanan (Qty)</span>
                <NumberInput v-model="quantity" class="input mt-1 text-base font-extrabold tabular md:text-sm" />
              </label>
            </div>
            <label class="mt-3 block">
              <span class="text-xs font-semibold text-muted">Catatan (opsional, ikut di penawaran WA)</span>
              <input v-model="notes" type="text" class="input mt-1 text-base md:text-sm" maxlength="500" placeholder="mis. termasuk box eksklusif, estimasi 5 hari kerja" />
            </label>
          </section>

          <!-- 1. Data Bahan -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-base font-extrabold sm:text-lg">1. Data Bahan</h2>
                <p class="text-xs text-muted">Pilih dari master atau ketik nama baru (otomatis masuk master saat disimpan).</p>
              </div>
              <button type="button" class="btn btn-outline !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs sm:!min-h-9 sm:!px-3" @click="items.materials.push(newMaterialRow())">+ Bahan</button>
            </div>

            <p v-if="!items.materials.length" class="mt-3 rounded-2xl bg-surface p-4 text-center text-sm text-muted">
              Belum ada baris bahan. Klik <b>+ Bahan</b> untuk mulai.
            </p>

            <div v-else class="mt-3 space-y-3">
              <div v-for="(row, idx) in items.materials" :key="row.id" class="space-y-3 rounded-2xl border border-ink/10 bg-surface p-3.5 sm:p-4">
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-bold uppercase tracking-wide text-muted">Bahan #{{ idx + 1 }}</span>
                    <div class="flex items-center gap-2">
                      <span class="font-display text-sm font-extrabold text-primary tabular">
                        {{ formatRupiah(result.material_costs[row.id]?.cost ?? 0) }}
                      </span>
                      <button type="button" class="grid size-10 place-items-center rounded-xl bg-red-100 text-red-700 hover:bg-red-200 sm:size-9" aria-label="Hapus bahan" @click="items.materials.splice(idx, 1)">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
                      </button>
                    </div>
                  </div>
                  <input
                    v-model="row.name"
                    list="pricing-materials-list"
                    type="text"
                    class="input bg-card text-base font-semibold md:text-sm"
                    maxlength="80"
                    placeholder="Ketik atau pilih, mis. Akrilik 3mm"
                    aria-label="Nama bahan"
                    @input="onMaterialNameInput(row)"
                    @change="onMaterialNameInput(row)"
                  />
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span v-if="materialSyncState(row).status === 'new'" class="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      Baru · auto-simpan ke master
                    </span>
                    <span v-else-if="materialSyncState(row).status === 'same'" class="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
                      Dari master
                    </span>
                    <label v-else-if="materialSyncState(row).status === 'modified'" class="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-amber-100 px-2.5 py-1 font-semibold text-amber-900">
                      <input v-model="row.update_master" type="checkbox" class="size-4 shrink-0 accent-primary" />
                      <span>Update master (lama: {{ formatRupiah(materialSyncState(row).master?.price ?? 0) }})</span>
                    </label>
                  </div>
                </div>

                <div class="grid gap-2.5 sm:grid-cols-3">
                  <label class="block">
                    <span class="text-xs font-semibold text-muted">Mode Hitung</span>
                    <select v-model="row.mode" class="input mt-1 bg-card text-base md:text-sm">
                      <option v-for="m in MATERIAL_MODES" :key="m" :value="m">{{ MATERIAL_MODE_LABELS[m] }}</option>
                    </select>
                  </label>
                  <div class="grid min-w-0 grid-cols-[minmax(0,1fr)_88px] gap-2.5 sm:col-span-2 sm:grid-cols-2">
                    <label class="block">
                      <span class="text-xs font-semibold text-muted">Harga / {{ row.unit_label || 'satuan' }} (Rp)</span>
                      <NumberInput v-model="row.price" class="input mt-1 bg-card text-base font-bold tabular md:text-sm" />
                    </label>
                    <label class="block">
                      <span class="text-xs font-semibold text-muted">Waste (%)</span>
                      <input v-model.number="row.waste_percent" type="number" inputmode="decimal" min="0" max="200" step="0.5" class="input mt-1 bg-card text-base tabular md:text-sm" />
                    </label>
                  </div>
                </div>

                <!-- Opsi mode Unit -->
                <div v-if="row.mode === 'unit'" class="flex flex-col gap-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <label class="inline-flex min-h-9 cursor-pointer items-center gap-2 font-semibold">
                    <input v-model="row.qty_follows_order" type="checkbox" class="size-4 accent-primary" />
                    Ikut qty pesanan ({{ result.quantity }} pcs)
                  </label>
                  <div class="grid grid-cols-2 gap-2.5 sm:ml-auto sm:flex sm:items-center sm:gap-3">
                    <label v-if="!row.qty_follows_order" class="flex min-w-0 items-center gap-2">
                      <span class="shrink-0 font-semibold text-muted">Pakai:</span>
                      <input v-model.number="row.usage_qty" type="number" inputmode="decimal" min="0" step="0.1" class="input !min-h-10 min-w-0 w-full bg-card text-base tabular sm:!min-h-9 sm:w-24 md:text-sm" />
                    </label>
                    <label class="flex min-w-0 items-center gap-2">
                      <span class="shrink-0 font-semibold text-muted">Satuan:</span>
                      <input v-model="row.unit_label" type="text" maxlength="24" class="input !min-h-10 min-w-0 w-full bg-card text-base sm:!min-h-9 sm:w-24 md:text-sm" placeholder="pcs" />
                    </label>
                  </div>
                </div>

                <!-- Opsi mode Sheet (Lembaran / Paket) -->
                <div v-else-if="row.mode === 'sheet'" class="space-y-2.5 rounded-xl bg-card/80 p-3 text-xs">
                  <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div class="grid w-full grid-cols-2 rounded-xl bg-surface p-0.5 sm:inline-flex sm:w-auto">
                      <button
                        type="button"
                        class="min-h-9 rounded-lg px-2.5 font-bold transition-colors sm:min-h-8 sm:px-3"
                        :class="row.sheet_calc_mode === 'yield' ? 'bg-primary text-highlight' : 'text-muted'"
                        @click="row.sheet_calc_mode = 'yield'"
                      >
                        Kapasitas pcs
                      </button>
                      <button
                        type="button"
                        class="min-h-9 rounded-lg px-2.5 font-bold transition-colors sm:min-h-8 sm:px-3"
                        :class="row.sheet_calc_mode === 'area' ? 'bg-primary text-highlight' : 'text-muted'"
                        @click="row.sheet_calc_mode = 'area'"
                      >
                        Ukuran (cm²)
                      </button>
                    </div>
                    <span v-if="result.material_costs[row.id]?.sheets_used !== null" class="font-bold text-primary tabular">
                      Terpakai:
                      <template v-if="result.material_costs[row.id]?.area_cm2 !== null">
                        {{ result.material_costs[row.id]?.area_cm2?.toLocaleString('id-ID') }} cm²
                        ({{ result.material_costs[row.id]?.sheets_used?.toLocaleString('id-ID') }} {{ row.unit_label || 'lembar' }})
                      </template>
                      <template v-else>
                        {{ result.material_costs[row.id]?.sheets_used?.toLocaleString('id-ID') }} {{ row.unit_label || 'lembar' }}
                      </template>
                    </span>
                  </div>

                  <div v-if="row.sheet_calc_mode === 'yield'" class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-muted">1 {{ row.unit_label || 'lembar' }} muat</span>
                    <NumberInput v-model="row.sheet_yield" class="input !min-h-10 w-24 bg-card text-base font-bold tabular sm:!min-h-9 md:text-sm" placeholder="40" />
                    <span class="font-semibold text-muted">pcs</span>
                  </div>

                  <div v-else class="grid gap-2.5 sm:grid-cols-2">
                    <label class="block min-w-0">
                      <span class="font-semibold text-muted">Ukuran Lembar (cm)</span>
                      <div class="mt-1 flex min-w-0 items-center gap-1.5">
                        <input v-model.number="row.sheet_width" type="number" inputmode="decimal" min="0" step="0.1" class="input !min-h-10 min-w-0 flex-1 bg-card text-base tabular sm:!min-h-9 md:text-sm" placeholder="120" aria-label="Lebar lembar" />
                        <span class="shrink-0 font-bold text-muted">×</span>
                        <input v-model.number="row.sheet_height" type="number" inputmode="decimal" min="0" step="0.1" class="input !min-h-10 min-w-0 flex-1 bg-card text-base tabular sm:!min-h-9 md:text-sm" placeholder="240" aria-label="Tinggi lembar" />
                      </div>
                    </label>
                    <label class="block min-w-0">
                      <span class="font-semibold text-muted">Ukuran 1 Produk (cm)</span>
                      <div class="mt-1 flex min-w-0 items-center gap-1.5">
                        <input v-model.number="row.item_width" type="number" inputmode="decimal" min="0" step="0.1" class="input !min-h-10 min-w-0 flex-1 bg-card text-base tabular sm:!min-h-9 md:text-sm" placeholder="5" aria-label="Lebar produk" />
                        <span class="shrink-0 font-bold text-muted">×</span>
                        <input v-model.number="row.item_height" type="number" inputmode="decimal" min="0" step="0.1" class="input !min-h-10 min-w-0 flex-1 bg-card text-base tabular sm:!min-h-9 md:text-sm" placeholder="7" aria-label="Tinggi produk" />
                      </div>
                    </label>
                  </div>

                  <label class="inline-flex min-h-9 cursor-pointer items-center gap-2 font-semibold text-muted">
                    <input v-model="row.round_up_sheet" type="checkbox" class="size-4 shrink-0 accent-primary" />
                    Bulatkan beli lembar utuh (ceil) — default proporsional
                  </label>
                </div>
              </div>
            </div>
          </section>

          <!-- 2. Mesin / Operasional -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-base font-extrabold sm:text-lg">2. Mesin &amp; Operasional</h2>
                <p class="text-xs text-muted">Laser cutting, UV print, listrik, atau penyusutan mesin (easy-input ke master).</p>
              </div>
              <button type="button" class="btn btn-outline !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs sm:!min-h-9 sm:!px-3" @click="items.machines.push(newMachineRow())">+ Mesin</button>
            </div>

            <p v-if="!items.machines.length" class="mt-3 rounded-2xl bg-surface p-4 text-center text-sm text-muted">
              Belum ada biaya mesin / operasional. Klik <b>+ Mesin</b> bila diperlukan.
            </p>

            <div v-else class="mt-3 space-y-3">
              <div v-for="(row, idx) in items.machines" :key="row.id" class="space-y-3 rounded-2xl border border-ink/10 bg-surface p-3.5 sm:p-4">
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-bold uppercase tracking-wide text-muted">Mesin / Operasional #{{ idx + 1 }}</span>
                    <div class="flex items-center gap-2">
                      <span class="font-display text-sm font-extrabold text-primary tabular">
                        {{ formatRupiah(result.machine_costs[row.id] ?? 0) }}
                      </span>
                      <button type="button" class="grid size-10 place-items-center rounded-xl bg-red-100 text-red-700 hover:bg-red-200 sm:size-9" aria-label="Hapus mesin" @click="items.machines.splice(idx, 1)">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
                      </button>
                    </div>
                  </div>
                  <input
                    v-model="row.name"
                    list="pricing-machines-list"
                    type="text"
                    class="input bg-card text-base font-semibold md:text-sm"
                    maxlength="80"
                    placeholder="mis. Laser Cutting CO2"
                    aria-label="Nama mesin"
                    @input="onMachineNameInput(row)"
                    @change="onMachineNameInput(row)"
                  />
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span v-if="machineSyncState(row).status === 'new'" class="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      Baru · auto-simpan ke master
                    </span>
                    <span v-else-if="machineSyncState(row).status === 'same'" class="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
                      Dari master
                    </span>
                    <label v-else-if="machineSyncState(row).status === 'modified'" class="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-amber-100 px-2.5 py-1 font-semibold text-amber-900">
                      <input v-model="row.update_master" type="checkbox" class="size-4 shrink-0 accent-primary" />
                      <span>Update master (lama: {{ formatRupiah(machineSyncState(row).master?.rate ?? 0) }})</span>
                    </label>
                  </div>
                </div>

                <div class="grid gap-2.5 sm:grid-cols-3">
                  <label class="block">
                    <span class="text-xs font-semibold text-muted">Mode Tarif</span>
                    <select v-model="row.mode" class="input mt-1 bg-card text-base md:text-sm">
                      <option v-for="m in MACHINE_MODES" :key="m" :value="m">{{ MACHINE_MODE_LABELS[m] }}</option>
                    </select>
                  </label>
                  <div :class="row.mode === 'per_minute' || row.mode === 'per_hour' ? 'grid grid-cols-2 gap-2.5 sm:col-span-2' : 'sm:col-span-2'">
                    <label class="block">
                      <span class="text-xs font-semibold text-muted">Tarif (Rp)</span>
                      <NumberInput v-model="row.rate" class="input mt-1 bg-card text-base font-bold tabular md:text-sm" />
                    </label>
                    <label v-if="row.mode === 'per_minute' || row.mode === 'per_hour'" class="block">
                      <span class="text-xs font-semibold text-muted">Durasi ({{ row.mode === 'per_minute' ? 'mnt' : 'jam' }})</span>
                      <input v-model.number="row.duration" type="number" inputmode="decimal" min="0" step="0.25" class="input mt-1 bg-card text-base font-bold tabular md:text-sm" />
                    </label>
                  </div>
                </div>

                <label v-if="row.mode === 'per_minute' || row.mode === 'per_hour'" class="inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs font-semibold text-muted">
                  <input v-model="row.per_unit" type="checkbox" class="size-4 shrink-0 accent-primary" />
                  <span>Durasi di atas untuk <b>1 pcs</b> (otomatis × {{ result.quantity }} pcs)</span>
                </label>
              </div>
            </div>
          </section>

          <!-- 3. Tenaga & Jasa Desain -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <h2 class="text-base font-extrabold sm:text-lg">3. Tenaga &amp; Jasa Desain</h2>
                <p class="text-xs text-muted">Pisahkan jasa layout/vector dan tenaga produksi/finishing.</p>
              </div>
              <div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <button type="button" class="btn btn-outline !min-h-10 !rounded-xl !px-3 !text-xs sm:!min-h-9" @click="items.labors.push(newLaborRow('design'))">+ Desain</button>
                <button type="button" class="btn btn-outline !min-h-10 !rounded-xl !px-3 !text-xs sm:!min-h-9" @click="items.labors.push(newLaborRow('labor'))">+ Tenaga</button>
              </div>
            </div>

            <label class="mt-3 flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs font-semibold">
              <input v-model="designCostInMargin" type="checkbox" class="size-4 shrink-0 accent-primary" />
              <span>Jasa desain ikut kena {{ pricingMode === 'margin' ? 'margin' : 'markup' }} (matikan bila dijual flat terpisah)</span>
            </label>

            <p v-if="!items.labors.length" class="mt-3 rounded-2xl bg-surface p-4 text-center text-sm text-muted">
              Belum ada baris tenaga / jasa desain.
            </p>

            <div v-else class="mt-3 space-y-2.5">
              <div v-for="(row, idx) in items.labors" :key="row.id" class="space-y-2.5 rounded-2xl border border-ink/10 bg-surface p-3.5 sm:p-4">
                <div class="flex items-center justify-between gap-2">
                  <select v-model="row.kind" class="input !min-h-10 w-36 bg-card text-sm font-bold sm:!min-h-9 sm:w-32 sm:text-xs" aria-label="Jenis tenaga">
                    <option value="design">Jasa Desain</option>
                    <option value="labor">Tenaga</option>
                  </select>
                  <div class="flex items-center gap-2">
                    <span class="font-display text-sm font-extrabold text-primary tabular">{{ formatRupiah(result.labor_costs[row.id] ?? 0) }}</span>
                    <button type="button" class="grid size-10 place-items-center rounded-xl bg-red-100 text-red-700 hover:bg-red-200 sm:size-9" aria-label="Hapus baris" @click="items.labors.splice(idx, 1)">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
                    </button>
                  </div>
                </div>
                <input v-model="row.name" type="text" maxlength="80" class="input bg-card text-base font-semibold md:text-sm" placeholder="Keterangan" aria-label="Keterangan tenaga atau desain" />

                <div :class="row.mode === 'per_hour' ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3' : 'grid grid-cols-2 gap-2.5'">
                  <select v-model="row.mode" class="input bg-card text-base md:text-sm">
                    <option v-for="m in LABOR_MODES" :key="m" :value="m">{{ LABOR_MODE_LABELS[m] }}</option>
                  </select>
                  <NumberInput v-model="row.rate" class="input bg-card text-base font-bold tabular md:text-sm" placeholder="Tarif (Rp)" />
                  <input v-if="row.mode === 'per_hour'" v-model.number="row.duration" type="number" inputmode="decimal" min="0" step="0.25" class="input col-span-2 bg-card text-base tabular sm:col-span-1 md:text-sm" placeholder="Durasi (jam)" />
                </div>
              </div>
            </div>
          </section>

          <!-- 4. Biaya Tambahan (Opsional) -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-base font-extrabold sm:text-lg">4. Biaya Tambahan <span class="text-xs font-semibold text-muted">(Opsional)</span></h2>
                <p class="text-xs text-muted">Packing box/bubble, transport, fee marketplace, atau buffer gagal potong (%).</p>
              </div>
              <button type="button" class="btn btn-outline !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs sm:!min-h-9 sm:!px-3" @click="items.extras.push(newExtraRow())">+ Biaya</button>
            </div>

            <p v-if="!items.extras.length" class="mt-3 rounded-2xl bg-surface p-4 text-center text-sm text-muted">
              Belum ada biaya tambahan. Klik <b>+ Biaya</b> bila diperlukan.
            </p>
            <div v-else class="mt-3 space-y-2.5">
              <div v-for="(row, idx) in items.extras" :key="row.id" class="space-y-2.5 rounded-2xl border border-ink/10 bg-surface p-3.5">
                <div class="flex items-center gap-2">
                  <input v-model="row.name" type="text" maxlength="80" class="input min-w-0 flex-1 bg-card text-base font-semibold md:text-sm" placeholder="mis. Buffer Reject / Box Packing" aria-label="Nama biaya tambahan" />
                  <button type="button" class="grid size-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700 hover:bg-red-200 sm:size-9" aria-label="Hapus biaya tambahan" @click="items.extras.splice(idx, 1)">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
                  </button>
                </div>
                <div class="grid min-w-0 grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-2">
                  <select v-model="row.mode" class="input min-w-0 bg-card text-base font-bold md:text-sm" aria-label="Jenis biaya tambahan">
                    <option value="fixed">Rp</option>
                    <option value="percent">%</option>
                  </select>
                  <NumberInput v-if="row.mode === 'fixed'" v-model="row.value" class="input min-w-0 bg-card text-base font-bold tabular md:text-sm" placeholder="0" aria-label="Nominal biaya tambahan" />
                  <input v-else v-model.number="row.value" type="number" inputmode="decimal" min="0" max="200" step="0.5" class="input min-w-0 bg-card text-base font-bold tabular md:text-sm" placeholder="5" aria-label="Persen biaya tambahan" />
                  <span class="shrink-0 whitespace-nowrap text-right font-display text-sm font-extrabold text-primary tabular">
                    {{ formatRupiah(result.extra_costs[row.id] ?? 0) }}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- 5. Target Margin / Markup & Pembulatan -->
          <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 class="text-base font-extrabold sm:text-lg">5. Target Laba &amp; Pembulatan</h2>
                <p class="text-xs text-muted">
                  {{ pricingMode === 'margin' ? 'Margin: Harga = HPP ÷ (1 − Margin%) · % dari harga jual' : 'Markup: Harga = HPP × (1 + Markup%) · % dari modal' }}
                </p>
              </div>
              <div class="grid w-full grid-cols-2 rounded-xl border border-ink/10 bg-surface p-0.5 sm:inline-flex sm:w-auto">
                <button
                  type="button"
                  class="min-h-10 rounded-lg px-3 text-xs font-bold transition-colors sm:min-h-9"
                  :class="pricingMode === 'margin' ? 'bg-primary text-highlight' : 'text-muted'"
                  @click="pricingMode = 'margin'; if (targetPercent > 95) targetPercent = 95"
                >
                  Margin
                </button>
                <button
                  type="button"
                  class="min-h-10 rounded-lg px-3 text-xs font-bold transition-colors sm:min-h-9"
                  :class="pricingMode === 'markup' ? 'bg-primary text-highlight' : 'text-muted'"
                  @click="pricingMode = 'markup'"
                >
                  Markup
                </button>
              </div>
            </div>

            <div class="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)_96px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
              <input
                v-model.number="targetPercent"
                type="range"
                min="0"
                :max="pricingMode === 'margin' ? 85 : 250"
                step="1"
                class="h-8 w-full accent-primary"
                aria-label="Target persen"
              />
              <div class="relative">
                <input
                  v-model.number="targetPercent"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  :max="pricingMode === 'margin' ? 95 : 1000"
                  step="0.5"
                  class="input pr-7 text-right text-base font-extrabold tabular md:text-sm"
                />
                <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">%</span>
              </div>
            </div>

            <div class="mt-4 grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="text-xs font-semibold text-muted">Pembulatan Harga / Unit (ke atas)</span>
                <select v-model.number="roundingStep" class="input mt-1 text-base font-semibold md:text-sm">
                  <option v-for="step in ROUNDING_OPTIONS" :key="step" :value="step">
                    {{ step === 0 ? 'Tanpa pembulatan' : `Ke atas kelipatan ${formatRupiah(step)}` }}
                  </option>
                </select>
              </label>
              <label class="block">
                <span class="text-xs font-semibold text-muted">Simulasi Nego / Harga Manual (Rp / unit)</span>
                <NumberInput v-model="overrideUnitPrice" class="input mt-1 text-base font-bold tabular md:text-sm" placeholder="Kosong = ikut rekomendasi" />
              </label>
            </div>
          </section>

          <!-- Simulasi Tier Qty -->
          <section class="min-w-0 overflow-hidden rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <h2 class="text-base font-extrabold sm:text-lg">Simulasi Harga per Jumlah Pesanan</h2>
            <p class="mt-0.5 text-xs text-muted">Geser tabel ke samping di layar kecil untuk melihat semua kolom.</p>
            <div class="mt-3 max-w-full overflow-x-auto">
              <table class="w-full min-w-[460px] text-left text-xs">
                <thead>
                  <tr class="border-b border-ink/10 text-muted">
                    <th class="sticky left-0 bg-card py-2 pr-3 font-bold">Qty</th>
                    <th class="py-2 pr-3 text-right font-bold">HPP / unit</th>
                    <th class="py-2 pr-3 text-right font-bold">Harga / unit</th>
                    <th class="py-2 pr-3 text-right font-bold">Total Omset</th>
                    <th class="py-2 text-right font-bold">Est. Laba (Margin)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="t in tierSimulations"
                    :key="t.quantity"
                    class="border-b border-ink/5 tabular last:border-b-0"
                    :class="t.quantity === result.quantity ? 'bg-primary/5 font-bold' : ''"
                  >
                    <td class="sticky left-0 py-2.5 pr-3 font-bold" :class="t.quantity === result.quantity ? 'bg-card' : 'bg-card'">{{ t.quantity }} pcs</td>
                    <td class="py-2.5 pr-3 text-right">{{ formatRupiah(t.unit_cost) }}</td>
                    <td class="py-2.5 pr-3 text-right font-extrabold text-primary">{{ formatRupiah(t.unit_price) }}</td>
                    <td class="py-2.5 pr-3 text-right">{{ formatRupiah(t.total_revenue) }}</td>
                    <td class="py-2.5 text-right" :class="t.estimated_profit >= 0 ? 'text-emerald-700' : 'text-danger'">
                      {{ formatRupiah(t.estimated_profit) }} ({{ t.actual_margin_percent }}%)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <!-- Kolom Kanan: Sticky Ringkasan Output -->
        <aside id="pricing-summary" class="min-w-0 scroll-mt-20 space-y-3 lg:sticky lg:top-5">
          <section class="rounded-2xl border border-ink/10 bg-primary p-4 text-white shadow-sm md:p-5">
            <div class="flex items-center justify-between gap-2">
              <p class="eyebrow text-white/75">Rekomendasi Harga Jual</p>
              <span v-if="overrideUnitPrice !== ''" class="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                Harga Manual
              </span>
            </div>
            <p class="mt-1 font-display text-3xl font-extrabold tracking-tight text-highlight tabular">
              {{ formatRupiah(result.recommended_unit_price) }}
              <span class="text-sm font-semibold text-white/75">/ unit</span>
            </p>
            <p v-if="overrideUnitPrice === '' && result.raw_unit_price !== result.rounded_unit_price" class="mt-0.5 text-xs text-white/75 tabular">
              Sebelum dibulatkan: {{ formatRupiah(result.raw_unit_price) }} / unit
            </p>
            <p v-else-if="overrideUnitPrice !== ''" class="mt-0.5 text-xs text-white/75 tabular">
              Rekomendasi awal: {{ formatRupiah(result.rounded_unit_price) }} / unit
            </p>

            <div class="mt-3.5 grid grid-cols-2 gap-2.5 rounded-2xl bg-white/10 p-3.5">
              <div>
                <p class="text-[11px] font-semibold text-white/75">Total Omset ({{ result.quantity }} pcs)</p>
                <p class="mt-0.5 font-display text-base font-extrabold tabular">{{ formatRupiah(result.total_revenue) }}</p>
              </div>
              <div>
                <p class="text-[11px] font-semibold text-white/75">Estimasi Laba Bersih</p>
                <p class="mt-0.5 font-display text-base font-extrabold tabular" :class="result.estimated_profit >= 0 ? 'text-highlight' : 'text-red-300'">
                  {{ formatRupiah(result.estimated_profit) }}
                </p>
              </div>
              <div>
                <p class="text-[11px] font-semibold text-white/75">Margin Aktual</p>
                <p class="mt-0.5 text-sm font-extrabold tabular">{{ result.actual_margin_percent }}%</p>
              </div>
              <div>
                <p class="text-[11px] font-semibold text-white/75">Markup Aktual</p>
                <p class="mt-0.5 text-sm font-extrabold tabular">{{ result.actual_markup_percent }}%</p>
              </div>
            </div>

            <div class="mt-3.5 space-y-2">
              <button type="button" :disabled="saving" class="btn btn-lime w-full !min-h-10 !rounded-xl" @click="saveCalculation">
                {{ saving ? 'Menyimpan…' : currentId ? 'Perbarui Kalkulasi' : 'Simpan Kalkulasi' }}
              </button>
              <p v-if="newMastersCount > 0" class="text-center text-[11px] font-semibold text-highlight">
                +{{ newMastersCount }} item bahan/mesin baru akan otomatis masuk Master Data
              </p>
              <button type="button" class="btn w-full !min-h-10 !rounded-xl bg-white/15 text-white hover:bg-white/25" @click="copyWaQuote">
                {{ waCopied ? 'Tersalin ke Clipboard ✓' : 'Salin Penawaran WA' }}
              </button>
            </div>
          </section>

          <section class="rounded-2xl border border-ink/10 bg-card p-4 md:p-5">
            <h2 class="text-base font-extrabold">Rincian Biaya (HPP)</h2>
            <div class="mt-2.5 space-y-1.5 text-sm tabular">
              <div class="flex justify-between">
                <span class="text-muted">Total Bahan</span>
                <span class="font-bold">{{ formatRupiah(result.materials_total) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">Mesin &amp; Operasional</span>
                <span class="font-bold">{{ formatRupiah(result.machines_total) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">Jasa Desain</span>
                <span class="font-bold">{{ formatRupiah(result.design_total) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">Tenaga Produksi</span>
                <span class="font-bold">{{ formatRupiah(result.labor_total) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">Biaya Tambahan</span>
                <span class="font-bold">{{ formatRupiah(result.extras_total) }}</span>
              </div>
              <div class="flex justify-between border-t border-ink/10 pt-2.5 text-base">
                <span class="font-extrabold">Total Biaya Pesanan</span>
                <span class="font-display font-extrabold text-primary">{{ formatRupiah(result.total_cost) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="font-semibold text-muted">HPP per Unit</span>
                <span class="font-extrabold">{{ formatRupiah(result.unit_cost) }}</span>
              </div>
            </div>

            <div v-if="breakdownBars.length" class="mt-4 space-y-2">
              <div class="flex h-3 w-full overflow-hidden rounded-full bg-surface">
                <div
                  v-for="b in breakdownBars"
                  :key="b.label"
                  :class="b.color"
                  :style="{ width: `${Math.max(4, b.pct)}%` }"
                  :title="`${b.label}: ${b.pct}%`"
                ></div>
              </div>
              <div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-muted">
                <span v-for="b in breakdownBars" :key="b.label" class="inline-flex items-center gap-1.5">
                  <i class="size-2.5 rounded-full" :class="b.color"></i>
                  {{ b.label }} {{ b.pct }}%
                </span>
              </div>
            </div>
          </section>
        </aside>
        <!-- Bar ringkasan cepat mobile (di atas bottom tab bar) -->
        <div class="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-20 px-3 pb-2 lg:hidden">
          <div class="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-primary px-4 py-2.5 text-white shadow-lg">
            <div class="min-w-0">
              <p class="truncate text-[10px] font-bold uppercase tracking-wide text-white/75">
                Rekomendasi · Margin {{ result.actual_margin_percent }}%
              </p>
              <p class="font-display text-lg font-extrabold leading-tight text-highlight tabular">
                {{ formatRupiah(result.recommended_unit_price) }}
                <span class="text-xs font-semibold text-white/75">/ unit</span>
              </p>
            </div>
            <a
              href="#pricing-summary"
              class="btn btn-lime !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs"
            >
              Ringkasan ↓
            </a>
          </div>
        </div>
      </div>

      <!-- ── TAB RIWAYAT ── -->
      <PricingHistoryPanel
        v-else-if="activeTab === 'history'"
        :calculations="savedCalculations"
        @load="loadSaved"
        @refresh="loadAll"
      />

      <!-- ── TAB MASTER DATA ── -->
      <PricingMasterPanel
        v-else
        :materials="masterMaterials"
        :machines="masterMachines"
        @refresh="loadAll"
      />
    </template>
  </div>
</template>
