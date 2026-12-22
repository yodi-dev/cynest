<script setup lang="ts">
import { computed, ref } from 'vue'
import NumberInput from '@/components/ui/NumberInput.vue'
import { confirmDialog } from '@/composables/useConfirm'
import { ApiError } from '@/lib/api'
import { formatRupiah } from '@/lib/format'
import { pricingRepository } from '@/repositories/pricingRepository'
import {
  MACHINE_MODE_LABELS,
  MACHINE_MODES,
  MATERIAL_MODE_LABELS,
  MATERIAL_MODES,
  type MachineMode,
  type MaterialMode,
  type PricingMachine,
  type PricingMaterial,
} from '@shared/pricing'

const props = defineProps<{
  materials: PricingMaterial[]
  machines: PricingMachine[]
}>()

const emit = defineEmits<{
  refresh: []
}>()

const section = ref<'materials' | 'machines'>('materials')
const search = ref('')
const msg = ref('')
const err = ref('')
const saving = ref(false)

interface MatForm {
  id: string | null
  name: string
  mode: MaterialMode
  price: number | ''
  unit_label: string
  sheet_width: number | ''
  sheet_height: number | ''
  sheet_yield: number | ''
  waste_percent: number | ''
  notes: string
}

interface McForm {
  id: string | null
  name: string
  mode: MachineMode
  rate: number | ''
  notes: string
}

const matForm = ref<MatForm | null>(null)
const mcForm = ref<McForm | null>(null)

const blankMat = (): MatForm => ({
  id: null,
  name: '',
  mode: 'sheet',
  price: '',
  unit_label: 'lembar',
  sheet_width: '',
  sheet_height: '',
  sheet_yield: '',
  waste_percent: 0,
  notes: '',
})

const blankMc = (): McForm => ({
  id: null,
  name: '',
  mode: 'per_minute',
  rate: '',
  notes: '',
})

const filteredMaterials = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.materials
  return props.materials.filter((m) => m.name.toLowerCase().includes(q) || m.notes.toLowerCase().includes(q))
})

const filteredMachines = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.machines
  return props.machines.filter((m) => m.name.toLowerCase().includes(q) || m.notes.toLowerCase().includes(q))
})

function editMat(m: PricingMaterial) {
  msg.value = err.value = ''
  section.value = 'materials'
  matForm.value = {
    id: m.id,
    name: m.name,
    mode: m.mode,
    price: m.price,
    unit_label: m.unit_label,
    sheet_width: m.sheet_width ?? '',
    sheet_height: m.sheet_height ?? '',
    sheet_yield: m.sheet_yield ?? '',
    waste_percent: m.waste_percent,
    notes: m.notes,
  }
}

function editMc(m: PricingMachine) {
  msg.value = err.value = ''
  section.value = 'machines'
  mcForm.value = {
    id: m.id,
    name: m.name,
    mode: m.mode,
    rate: m.rate,
    notes: m.notes,
  }
}

async function saveMat() {
  const f = matForm.value
  if (!f || saving.value) return
  saving.value = true
  msg.value = err.value = ''
  const payload = {
    name: f.name.trim(),
    mode: f.mode,
    price: Number(f.price) || 0,
    unit_label: f.unit_label.trim() || (f.mode === 'sheet' ? 'lembar' : f.mode === 'total' ? 'paket' : 'pcs'),
    sheet_width: f.mode === 'sheet' && f.sheet_width !== '' ? Number(f.sheet_width) : null,
    sheet_height: f.mode === 'sheet' && f.sheet_height !== '' ? Number(f.sheet_height) : null,
    sheet_yield: f.mode === 'sheet' && f.sheet_yield !== '' ? Math.max(1, Math.floor(Number(f.sheet_yield))) : null,
    waste_percent: Number(f.waste_percent) || 0,
    notes: f.notes.trim(),
  }
  try {
    if (f.id) await pricingRepository.updateMaterial(f.id, payload)
    else await pricingRepository.createMaterial(payload)
    msg.value = f.id ? 'Master bahan diperbarui.' : 'Master bahan ditambahkan.'
    matForm.value = null
    emit('refresh')
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menyimpan bahan (periksa koneksi)'
  } finally {
    saving.value = false
  }
}

async function removeMat(m: PricingMaterial) {
  if (!(await confirmDialog({
    title: `Hapus bahan "${m.name}"?`,
    message: 'Riwayat kalkulasi lama tetap aman karena menyimpan snapshot harga sendiri.',
    confirmText: 'Hapus',
    danger: true,
  }))) return
  msg.value = err.value = ''
  try {
    await pricingRepository.deleteMaterial(m.id)
    msg.value = 'Bahan dihapus dari master.'
    emit('refresh')
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menghapus bahan'
  }
}

async function saveMc() {
  const f = mcForm.value
  if (!f || saving.value) return
  saving.value = true
  msg.value = err.value = ''
  const payload = {
    name: f.name.trim(),
    mode: f.mode,
    rate: Number(f.rate) || 0,
    notes: f.notes.trim(),
  }
  try {
    if (f.id) await pricingRepository.updateMachine(f.id, payload)
    else await pricingRepository.createMachine(payload)
    msg.value = f.id ? 'Master mesin/operasional diperbarui.' : 'Master mesin/operasional ditambahkan.'
    mcForm.value = null
    emit('refresh')
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menyimpan mesin (periksa koneksi)'
  } finally {
    saving.value = false
  }
}

async function removeMc(m: PricingMachine) {
  if (!(await confirmDialog({
    title: `Hapus mesin "${m.name}"?`,
    message: 'Riwayat kalkulasi lama tetap aman karena menyimpan snapshot tarif sendiri.',
    confirmText: 'Hapus',
    danger: true,
  }))) return
  msg.value = err.value = ''
  try {
    await pricingRepository.deleteMachine(m.id)
    msg.value = 'Mesin dihapus dari master.'
    emit('refresh')
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menghapus mesin'
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div class="grid w-full grid-cols-2 rounded-2xl border border-ink/10 bg-card p-1 sm:inline-flex sm:w-auto">
        <button
          type="button"
          class="min-h-10 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors sm:px-4 sm:text-sm"
          :class="section === 'materials' ? 'bg-primary text-highlight' : 'text-muted hover:text-ink'"
          @click="section = 'materials'; msg = err = ''"
        >
          Bahan ({{ materials.length }})
        </button>
        <button
          type="button"
          class="min-h-10 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors sm:px-4 sm:text-sm"
          :class="section === 'machines' ? 'bg-primary text-highlight' : 'text-muted hover:text-ink'"
          @click="section = 'machines'; msg = err = ''"
        >
          Mesin ({{ machines.length }})
        </button>
      </div>
      <div class="flex items-center gap-2 sm:justify-end">
        <input v-model="search" type="search" placeholder="Cari nama…" class="input !min-h-10 min-w-0 flex-1 text-base sm:w-52 sm:flex-none md:text-sm" />
        <button
          v-if="section === 'materials' && !matForm"
          type="button"
          class="btn btn-primary !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs"
          @click="matForm = blankMat(); msg = err = ''"
        >
          + Bahan
        </button>
        <button
          v-if="section === 'machines' && !mcForm"
          type="button"
          class="btn btn-primary !min-h-10 shrink-0 !rounded-xl !px-3.5 !text-xs"
          @click="mcForm = blankMc(); msg = err = ''"
        >
          + Mesin
        </button>
      </div>
    </div>

    <Transition name="ui-pop">
      <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ msg }}</p>
    </Transition>
    <Transition name="ui-pop">
      <p v-if="err" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>
    </Transition>

    <!-- ── MASTER BAHAN ── -->
    <template v-if="section === 'materials'">
      <Transition name="ui-pop">
        <form v-if="matForm" class="min-w-0 space-y-3 rounded-3xl border border-ink/10 bg-card p-4 sm:p-5" @submit.prevent="saveMat">
          <p class="text-base font-extrabold">{{ matForm.id ? 'Ubah Master Bahan' : 'Tambah Master Bahan' }}</p>
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label class="block sm:col-span-2">
              <span class="text-xs font-semibold text-muted">Nama Bahan *</span>
              <input v-model="matForm.name" class="input mt-1 font-semibold" maxlength="80" required placeholder="mis. Akrilik Bening 3mm" />
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Mode Hitung</span>
              <select v-model="matForm.mode" class="input mt-1">
                <option v-for="m in MATERIAL_MODES" :key="m" :value="m">{{ MATERIAL_MODE_LABELS[m] }}</option>
              </select>
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Harga (Rp) *</span>
              <NumberInput v-model="matForm.price" class="input mt-1 font-bold tabular" required placeholder="120000" />
            </label>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label class="block">
              <span class="text-xs font-semibold text-muted">Satuan</span>
              <input v-model="matForm.unit_label" class="input mt-1" maxlength="24" placeholder="pcs / lembar / paket" />
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Default Waste / Sisa (%)</span>
              <input v-model.number="matForm.waste_percent" type="number" min="0" max="200" step="0.5" class="input mt-1 tabular" />
            </label>
            <template v-if="matForm.mode === 'sheet'">
              <label class="block">
                <span class="text-xs font-semibold text-muted">Lebar × Tinggi Lembar (cm)</span>
                <div class="mt-1 flex min-w-0 items-center gap-1.5">
                  <input v-model.number="matForm.sheet_width" type="number" inputmode="decimal" min="0" step="0.1" class="input min-w-0 flex-1 tabular" placeholder="120" aria-label="Lebar lembar cm" />
                  <span class="shrink-0 text-xs font-bold text-muted">×</span>
                  <input v-model.number="matForm.sheet_height" type="number" inputmode="decimal" min="0" step="0.1" class="input min-w-0 flex-1 tabular" placeholder="240" aria-label="Tinggi lembar cm" />
                </div>
              </label>
              <label class="block">
                <span class="text-xs font-semibold text-muted">Atau Muat Berapa pcs / lembar</span>
                <NumberInput v-model="matForm.sheet_yield" class="input mt-1 tabular" placeholder="mis. 40" />
              </label>
            </template>
          </div>

          <label class="block">
            <span class="text-xs font-semibold text-muted">Catatan (opsional)</span>
            <input v-model="matForm.notes" class="input mt-1" maxlength="300" placeholder="Supplier, ketebalan, atau catatan pembelian" />
          </label>

          <div class="flex flex-wrap gap-2 pt-1">
            <button type="submit" :disabled="saving" class="btn btn-primary !min-h-10 !rounded-xl !text-xs">
              {{ saving ? 'Menyimpan…' : 'Simpan Bahan' }}
            </button>
            <button type="button" class="btn btn-ghost !min-h-10 !rounded-xl !text-xs" @click="matForm = null">Batal</button>
          </div>
        </form>
      </Transition>

      <div v-if="!filteredMaterials.length" class="rounded-3xl border border-dashed border-ink/15 bg-card p-8 text-center">
        <p class="font-bold">Belum ada master bahan</p>
        <p class="mt-1 text-sm text-muted">Tambah di sini, atau ketik langsung nama bahan baru di tab <b>Hitung</b> — otomatis masuk ke master saat disimpan!</p>
      </div>

      <ul v-else class="grid gap-3 md:grid-cols-2">
        <li v-for="m in filteredMaterials" :key="m.id" class="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-card p-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <p class="font-extrabold leading-snug">{{ m.name }}</p>
              <span class="eyebrow shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-muted">{{ MATERIAL_MODE_LABELS[m.mode] }}</span>
            </div>
            <p class="font-display text-lg font-extrabold text-primary tabular">
              {{ formatRupiah(m.price) }} <span class="text-xs font-semibold text-muted">/ {{ m.unit_label }}</span>
            </p>
            <p class="text-xs text-muted">
              <span v-if="m.mode === 'sheet' && m.sheet_width && m.sheet_height">Lembar {{ m.sheet_width }}×{{ m.sheet_height }} cm · </span>
              <span v-if="m.mode === 'sheet' && m.sheet_yield">Muat {{ m.sheet_yield }} pcs · </span>
              <span v-if="m.waste_percent > 0">Waste {{ m.waste_percent }}%</span>
              <span v-if="m.notes">{{ (m.waste_percent > 0 || (m.mode === 'sheet' && (m.sheet_yield || m.sheet_width))) ? ' · ' : '' }}{{ m.notes }}</span>
            </p>
          </div>
          <div class="flex justify-end gap-2 border-t border-ink/10 pt-2.5">
            <button type="button" class="min-h-10 rounded-xl border border-ink/15 bg-surface px-4 text-xs font-bold text-primary hover:bg-ink/5 sm:min-h-9 sm:px-3.5" @click="editMat(m)">Ubah</button>
            <button type="button" class="min-h-10 rounded-xl bg-red-100 px-4 text-xs font-bold text-red-700 hover:bg-red-200 sm:min-h-9 sm:px-3.5" @click="removeMat(m)">Hapus</button>
          </div>
        </li>
      </ul>
    </template>

    <!-- ── MASTER MESIN ── -->
    <template v-else>
      <Transition name="ui-pop">
        <form v-if="mcForm" class="space-y-3 rounded-3xl border border-ink/10 bg-card p-5" @submit.prevent="saveMc">
          <p class="text-base font-extrabold">{{ mcForm.id ? 'Ubah Master Mesin / Operasional' : 'Tambah Master Mesin / Operasional' }}</p>
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label class="block sm:col-span-2">
              <span class="text-xs font-semibold text-muted">Nama Mesin / Biaya Operasional *</span>
              <input v-model="mcForm.name" class="input mt-1 font-semibold" maxlength="80" required placeholder="mis. Laser Cutting CO2" />
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Mode Tarif</span>
              <select v-model="mcForm.mode" class="input mt-1">
                <option v-for="m in MACHINE_MODES" :key="m" :value="m">{{ MACHINE_MODE_LABELS[m] }}</option>
              </select>
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Tarif (Rp) *</span>
              <NumberInput v-model="mcForm.rate" class="input mt-1 font-bold tabular" required placeholder="1500" />
            </label>
          </div>
          <label class="block">
            <span class="text-xs font-semibold text-muted">Catatan (opsional)</span>
            <input v-model="mcForm.notes" class="input mt-1" maxlength="300" placeholder="Termasuk listrik / penyusutan / tinta UV" />
          </label>
          <div class="flex flex-wrap gap-2 pt-1">
            <button type="submit" :disabled="saving" class="btn btn-primary !min-h-10 !rounded-xl !text-xs">
              {{ saving ? 'Menyimpan…' : 'Simpan Mesin' }}
            </button>
            <button type="button" class="btn btn-ghost !min-h-10 !rounded-xl !text-xs" @click="mcForm = null">Batal</button>
          </div>
        </form>
      </Transition>

      <div v-if="!filteredMachines.length" class="rounded-3xl border border-dashed border-ink/15 bg-card p-8 text-center">
        <p class="font-bold">Belum ada master mesin / operasional</p>
        <p class="mt-1 text-sm text-muted">Tambah di sini, atau ketik langsung di tab <b>Hitung</b> — otomatis tersimpan ke master saat kalkulasi disimpan!</p>
      </div>

      <ul v-else class="grid gap-3 md:grid-cols-2">
        <li v-for="m in filteredMachines" :key="m.id" class="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-card p-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <p class="font-extrabold leading-snug">{{ m.name }}</p>
              <span class="eyebrow shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-muted">{{ MACHINE_MODE_LABELS[m.mode] }}</span>
            </div>
            <p class="font-display text-lg font-extrabold text-primary tabular">
              {{ formatRupiah(m.rate) }}
              <span class="text-xs font-semibold text-muted">
                / {{ m.mode === 'per_minute' ? 'menit' : m.mode === 'per_hour' ? 'jam' : m.mode === 'per_unit' ? 'pcs' : 'order' }}
              </span>
            </p>
            <p v-if="m.notes" class="text-xs text-muted">{{ m.notes }}</p>
          </div>
          <div class="flex justify-end gap-2 border-t border-ink/10 pt-2.5">
            <button type="button" class="min-h-10 rounded-xl border border-ink/15 bg-surface px-4 text-xs font-bold text-primary hover:bg-ink/5 sm:min-h-9 sm:px-3.5" @click="editMc(m)">Ubah</button>
            <button type="button" class="min-h-10 rounded-xl bg-red-100 px-4 text-xs font-bold text-red-700 hover:bg-red-200 sm:min-h-9 sm:px-3.5" @click="removeMc(m)">Hapus</button>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>
