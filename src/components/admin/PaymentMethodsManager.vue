<script setup lang="ts">
import { confirmDialog } from '@/composables/useConfirm'
import NumberInput from '@/components/ui/NumberInput.vue'
import { onMounted, ref } from 'vue'
import { PAYMENT_METHOD_LABELS, PAYMENT_METHOD_TYPES, type PaymentMethod, type PaymentMethodType } from '@shared/types'
import { api, ApiError } from '@/lib/api'
import { refreshPaymentMethods, usePaymentMethods } from '@/composables/usePaymentMethods'

const { methods } = usePaymentMethods()
const loading = ref(true)
const err = ref('')
const msg = ref('')
const saving = ref(false)

interface Form {
  id: string | null
  name: string
  type: PaymentMethodType
  account_info: string
  is_active: boolean
  sort_order: number | ''
}
const blank = (): Form => ({ id: null, name: '', type: 'bank', account_info: '', is_active: true, sort_order: methods.value.length })
const form = ref<Form | null>(null)

onMounted(async () => {
  await refreshPaymentMethods()
  loading.value = false
})

function edit(m: PaymentMethod) {
  msg.value = err.value = ''
  form.value = { ...m }
}

function payload(f: Form, over: Partial<Form> = {}) {
  return { name: f.name, type: f.type, account_info: f.account_info, is_active: f.is_active, sort_order: Number(f.sort_order) || 0, ...over }
}

async function run(fn: () => Promise<unknown>, ok: string) {
  err.value = msg.value = ''
  try {
    await fn()
    await refreshPaymentMethods()
    msg.value = ok
    return true
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menyimpan (periksa koneksi)'
    return false
  }
}

async function save() {
  const f = form.value
  if (!f || saving.value) return
  saving.value = true
  const ok = await run(
    () => (f.id ? api.put(`/api/admin/payment-methods/${f.id}`, payload(f)) : api.post('/api/admin/payment-methods', payload(f))),
    f.id ? 'Metode diperbarui.' : 'Metode ditambahkan.',
  )
  saving.value = false
  if (ok) form.value = null
}

function toggle(m: PaymentMethod) {
  return run(() => api.put(`/api/admin/payment-methods/${m.id}`, payload({ ...m }, { is_active: !m.is_active })), m.is_active ? 'Metode dinonaktifkan.' : 'Metode diaktifkan.')
}

async function remove(m: PaymentMethod) {
  if (!(await confirmDialog({ title: `Hapus "${m.name}"?`, message: 'Transaksi lama tetap tersimpan. Metode ini tidak akan muncul lagi di pilihan pembayaran.', confirmText: 'Hapus', danger: true }))) return
  return run(() => api.del(`/api/admin/payment-methods/${m.id}`), 'Metode dihapus.')
}
</script>

<template>
  <section class="rounded-3xl border border-ink/10 bg-card p-5 md:p-6">
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-lg font-extrabold">Metode Pembayaran</h2>
      <button v-if="!form" type="button" class="btn btn-primary !min-h-9 !rounded-xl !text-xs" @click="form = blank(); msg = err = ''">+ Tambah</button>
    </div>
    <p class="mt-1 text-xs text-muted">Metode aktif muncul di pilihan pembayaran order &amp; keuangan. Detail rekening tampil di invoice.</p>

    <p v-if="msg" role="status" class="mt-3 rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ msg }}</p>
    <p v-if="err" role="alert" class="mt-3 rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>

    <Transition name="ui-pop">
      <form v-if="form" class="mt-4 space-y-3 rounded-2xl bg-surface p-4" @submit.prevent="save">
      <p class="text-sm font-extrabold">{{ form.id ? 'Ubah Metode' : 'Metode Baru' }}</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="block"><span class="text-xs font-semibold text-muted">Nama</span><input v-model="form.name" class="input mt-1 bg-card" maxlength="40" required placeholder="mis. Transfer Mandiri" /></label>
        <label class="block"><span class="text-xs font-semibold text-muted">Jenis</span>
          <select v-model="form.type" class="input mt-1 bg-card"><option v-for="t in PAYMENT_METHOD_TYPES" :key="t" :value="t">{{ PAYMENT_METHOD_LABELS[t] }}</option></select>
        </label>
      </div>
      <label class="block"><span class="text-xs font-semibold text-muted">Detail rekening / nomor (opsional, tampil di invoice)</span>
        <textarea v-model="form.account_info" class="input mt-1 bg-card font-mono text-base md:text-xs" rows="2" maxlength="300" placeholder="Bank Mandiri : 123 000 456&#10;a.n. NAMA PEMILIK"></textarea>
      </label>
      <div class="grid items-end gap-3 sm:grid-cols-2">
        <label class="block"><span class="text-xs font-semibold text-muted">Urutan tampil</span><NumberInput v-model="form.sort_order" class="input mt-1 bg-card" /></label>
        <label class="flex min-h-11 items-center gap-2 text-sm font-semibold"><input v-model="form.is_active" type="checkbox" class="size-[18px] accent-primary" /> Aktif</label>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-primary !min-h-10 !rounded-xl !text-xs" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan' }}</button>
        <button type="button" class="btn btn-ghost !min-h-10 !rounded-xl !text-xs" @click="form = null">Batal</button>
      </div>
      </form>
    </Transition>

    <p v-if="loading" class="mt-4 text-sm text-muted">Memuat…</p>
    <p v-else-if="!methods.length" class="mt-4 rounded-xl bg-surface p-4 text-center text-sm text-muted">Belum ada metode pembayaran.</p>
    <ul v-else class="mt-4 space-y-2">
      <li v-for="m in methods" :key="m.id" class="flex flex-col gap-3 rounded-xl bg-surface px-4 py-3 sm:flex-row sm:items-center" :class="{ 'opacity-60': !m.is_active }">
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-bold">{{ m.name }} <span class="eyebrow ml-1 rounded-full bg-card px-2 py-0.5 text-muted">{{ PAYMENT_METHOD_LABELS[m.type] }}</span></p>
          <p class="truncate text-xs text-muted">{{ m.account_info ? m.account_info.replace(/\n/g, ' · ') : 'Tanpa detail rekening' }}</p>
        </div>
        <div class="flex items-center justify-end gap-2 border-t border-ink/10 pt-2.5 sm:border-t-0 sm:pt-0">
          <button type="button" role="switch" :aria-checked="m.is_active" :aria-label="`Aktifkan ${m.name}`" class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center" @click="toggle(m)">
            <span class="relative block h-6 w-11 rounded-full transition-colors duration-150" :class="m.is_active ? 'bg-primary' : 'bg-ink/20'">
              <span class="absolute left-0.5 top-0.5 size-5 rounded-full bg-white transition-transform duration-150 ease-[var(--ease-out)]" :class="m.is_active ? 'translate-x-5' : 'translate-x-0'"></span>
            </span>
          </button>
          <button type="button" class="min-h-10 rounded-xl border border-ink/15 bg-card px-3.5 text-xs font-bold text-primary hover:bg-card/80" @click="edit(m)">Ubah</button>
          <button type="button" class="min-h-10 rounded-xl bg-red-100 px-3.5 text-xs font-bold text-red-700 hover:bg-red-200" @click="remove(m)">Hapus</button>
        </div>
      </li>
    </ul>
  </section>
</template>
