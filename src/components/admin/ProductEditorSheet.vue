<script setup lang="ts">
import { confirmDialog } from '@/composables/useConfirm'
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref } from 'vue'
import { api, ApiError, mediaUrl } from '@/lib/api'
import { closeDialog, openDialog } from '@/lib/motion'
import { compressImage } from '@/services/imageCompressor'
import { removeProduct, saveProduct, type ProductInput } from '@/repositories/adminCatalogRepository'
import { refreshPending } from '@/services/syncEngine'
import { useOnline } from '@/composables/useOnline'
import type { Category, Product } from '@shared/types'

const props = defineProps<{ product: Product | null; categories: Category[] }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const online = useOnline()
const dlg = ref<HTMLDialogElement>()
const p = props.product
const form = ref({
  category_id: p?.category_id ?? props.categories[0]?.id ?? '',
  name: p?.name ?? '',
  summary: p?.summary ?? '',
  description: p?.description ?? '',
  badge: p?.badge ?? '',
  specsText: (p?.specs ?? []).join('\n'),
  price_min: p?.price_min ?? 0,
  price_max: p?.price_max ?? (null as number | null),
  price_unit: p?.price_unit ?? 'pcs',
  material: p?.material ?? '',
  lead_time_days: p?.lead_time_days ?? 3,
  min_order_qty: p?.min_order_qty ?? 1,
  is_featured: p?.is_featured ?? false,
  is_active: p?.is_active ?? true,
  sort_order: p?.sort_order ?? 0,
})
const images = ref<string[]>([...(p?.images ?? [])])
const busy = ref(false)
const uploading = ref(false)
const error = ref('')
const isLocal = computed(() => !!p?.id.startsWith('local-'))

onMounted(() => openDialog(dlg.value))

function requestClose() {
  void closeDialog(dlg.value, () => emit('close'))
}

async function onFiles(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  error.value = ''
  uploading.value = true
  try {
    for (const f of files) {
      if (images.value.length >= 6) { error.value = 'Maksimal 6 foto'; break }
      if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type) && !f.type.startsWith('image/')) { error.value = 'File harus berupa gambar'; continue }
      const blob = await compressImage(f)
      const fd = new FormData()
      fd.append('file', blob, `foto.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`)
      const r = await api.post<{ key: string }>('/api/admin/media', fd)
      images.value.push(r.key)
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Upload gagal'
  } finally {
    uploading.value = false
  }
}
function move(i: number, d: number) {
  const j = i + d
  if (j < 0 || j >= images.value.length) return
  ;[images.value[i], images.value[j]] = [images.value[j], images.value[i]]
}

async function submit() {
  if (busy.value) return
  error.value = ''
  if (!form.value.name.trim()) { error.value = 'Nama produk wajib diisi'; return }
  if (!form.value.category_id) { error.value = 'Pilih kategori'; return }
  busy.value = true
  try {
    const { specsText, ...rest } = form.value
    const input: ProductInput = {
      ...rest,
      price_max: rest.price_max || null,
      specs: specsText.split('\n').map((s) => s.trim()).filter(Boolean),
      images: images.value,
    }
    await saveProduct(input, p?.id)
    await refreshPending()
    await closeDialog(dlg.value, () => emit('saved'))
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Gagal menyimpan'
  } finally {
    busy.value = false
  }
}

async function del() {
  if (!p || !(await confirmDialog({ title: `Hapus "${p.name}"?`, message: 'Karya akan dihapus dari katalog. Gunakan Arsip bila hanya ingin menyembunyikannya.', confirmText: 'Hapus', danger: true }))) return
  busy.value = true
  try {
    await removeProduct(p.id)
    await refreshPending()
    await closeDialog(dlg.value, () => emit('saved'))
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menghapus'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <dialog ref="dlg" aria-label="Editor produk" class="dialog-sheet m-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-surface p-0 text-ink" @cancel.prevent="requestClose" @click.self="requestClose">
    <form class="flex h-dvh flex-col" @submit.prevent="submit">
      <header class="flex items-center justify-between border-b border-ink/10 bg-card px-5 pb-4 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
        <h2 class="text-xl font-bold">{{ p ? 'Edit Produk' : 'Tambah Produk Baru' }}</h2>
        <button type="button" class="grid size-11 place-items-center rounded-full bg-primary/10" aria-label="Tutup" @click="requestClose">✕</button>
      </header>

      <div class="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
        <div>
          <p class="mb-2 text-sm font-semibold">Foto ({{ images.length }}/6) — otomatis dikompres ke WebP</p>
          <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <div v-for="(k, i) in images" :key="k" class="relative overflow-hidden rounded-xl bg-card">
              <img :src="mediaUrl(k)" alt="" class="aspect-square w-full object-cover" />
              <span v-if="i === 0" class="absolute left-1 top-1 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-highlight">UTAMA</span>
              <div class="absolute inset-x-0 bottom-0 flex divide-x divide-white/20 bg-ink/85 text-white">
                <button type="button" class="grid min-h-11 flex-1 place-items-center text-base font-bold" aria-label="Geser kiri" @click="move(i, -1)">←</button>
                <button type="button" class="grid min-h-11 flex-1 place-items-center text-base" aria-label="Hapus foto" @click="images.splice(i, 1)">🗑</button>
                <button type="button" class="grid min-h-11 flex-1 place-items-center text-base font-bold" aria-label="Geser kanan" @click="move(i, 1)">→</button>
              </div>
            </div>
            <label v-if="images.length < 6" class="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink/30 bg-card text-center text-sm font-semibold" :class="{ 'pointer-events-none opacity-50': !online || uploading || isLocal }">
              <span>{{ uploading ? 'Mengunggah…' : '+ Foto' }}</span>
              <input type="file" accept="image/*" multiple class="sr-only" :disabled="!online || uploading || isLocal" @change="onFiles" />
            </label>
          </div>
          <p v-if="!online" class="mt-1 text-xs text-amber-800">Upload foto butuh koneksi internet.</p>
          <p v-else-if="isLocal" class="mt-1 text-xs text-amber-800">Produk ini belum tersinkron; foto bisa ditambah setelah tersimpan di server.</p>
        </div>

        <label class="block"><span class="text-sm font-semibold">Nama produk *</span><input v-model="form.name" class="input mt-1" required maxlength="100" /></label>
        <label class="block"><span class="text-sm font-semibold">Kategori *</span>
          <select v-model="form.category_id" class="input mt-1"><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select>
        </label>
        <label class="block"><span class="text-sm font-semibold">Ringkasan</span><input v-model="form.summary" class="input mt-1" maxlength="200" /></label>
        <label class="block"><span class="text-sm font-semibold">Deskripsi</span><textarea v-model="form.description" class="input mt-1" rows="3" maxlength="2000"></textarea></label>
        <div class="grid grid-cols-2 gap-3">
          <label class="block"><span class="text-sm font-semibold">Harga mulai (Rp)</span><NumberInput v-model="form.price_min" min="0" class="input mt-1" /></label>
          <label class="block"><span class="text-sm font-semibold">Harga maks (opsional)</span><NumberInput v-model="form.price_max" min="0" class="input mt-1" /></label>
          <label class="block"><span class="text-sm font-semibold">Satuan</span><input v-model="form.price_unit" class="input mt-1" maxlength="20" /></label>
          <label class="block"><span class="text-sm font-semibold">Badge (mis. BEST SELLER)</span><input v-model="form.badge" class="input mt-1" maxlength="40" /></label>
          <label class="block"><span class="text-sm font-semibold">Min. order (pcs)</span><NumberInput v-model="form.min_order_qty" min="1" class="input mt-1" /></label>
          <label class="block"><span class="text-sm font-semibold">Estimasi (hari kerja)</span><NumberInput v-model="form.lead_time_days" min="0" class="input mt-1" /></label>
        </div>
        <label class="block"><span class="text-sm font-semibold">Material / spesifikasi singkat</span><input v-model="form.material" class="input mt-1" maxlength="120" placeholder="Akrilik 3mm · UV Print 2 sisi" /></label>
        <label class="block"><span class="text-sm font-semibold">Poin spesifikasi (satu per baris)</span><textarea v-model="form.specsText" class="input mt-1" rows="3"></textarea></label>
        <label class="block"><span class="text-sm font-semibold">Urutan tampil</span><NumberInput v-model="form.sort_order" min="0" class="input mt-1" /></label>
        <div class="flex flex-wrap gap-6">
          <label class="flex min-h-11 items-center gap-2 font-semibold"><input v-model="form.is_active" type="checkbox" class="size-5" /> Tayang di katalog</label>
          <label class="flex min-h-11 items-center gap-2 font-semibold"><input v-model="form.is_featured" type="checkbox" class="size-5" /> Produk unggulan (landing)</label>
        </div>
        <p v-if="error" role="alert" class="rounded-xl bg-red-50 p-3 text-sm text-danger">{{ error }}</p>
      </div>

      <footer class="flex items-center justify-between gap-3 border-t border-ink/10 bg-card px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <button v-if="p" type="button" class="btn btn-danger" :disabled="busy" @click="del">Hapus</button><span v-else></span>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost" @click="requestClose()">Batal</button>
          <button class="btn btn-primary" :disabled="busy || uploading">{{ busy ? 'Menyimpan…' : online ? 'Simpan' : 'Simpan (offline)' }}</button>
        </div>
      </footer>
    </form>
  </dialog>
</template>
