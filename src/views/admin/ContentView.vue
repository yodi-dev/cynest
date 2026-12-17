<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { OperationalStatus } from '@shared/types'
import { useCatalog } from '@/composables/useCatalog'
import { api, mediaUrl } from '@/lib/api'
import { compressImage } from '@/services/imageCompressor'

const { settings, products, reload } = useCatalog()

const form = reactive({
  operational_status: settings.value.operational_status as OperationalStatus,
  hero_headline: settings.value.hero_headline,
  hero_subheadline: settings.value.hero_subheadline,
  marquee_text: settings.value.marquee_text,
  default_lead_time: settings.value.default_lead_time,
  workshop_photos: { ...settings.value.workshop_photos },
})

const saving = ref(false)
const uploadingKey = ref<string | null>(null)
const msg = ref('')
const err = ref('')

onMounted(async () => {
  const s = await api.get<typeof settings.value>('/api/admin/settings').catch(() => settings.value)
  form.operational_status = s.operational_status
  form.hero_headline = s.hero_headline
  form.hero_subheadline = s.hero_subheadline
  form.marquee_text = s.marquee_text
  form.default_lead_time = s.default_lead_time
  form.workshop_photos = { ...s.workshop_photos }
})

const featuredSlots = computed(() => products.value.filter((p) => p.is_featured).slice(0, 3))

async function uploadSlot(slot: 'hero' | 'fig1' | 'fig2' | 'fig3', e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  uploadingKey.value = slot
  err.value = ''
  try {
    const webp = await compressImage(f)
    const fd = new FormData()
    fd.append('file', webp)
    const res = await api.post<{ key: string }>('/api/admin/media', fd)
    form.workshop_photos[slot] = res.key
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal upload foto'
  } finally {
    uploadingKey.value = null
  }
}

async function save() {
  saving.value = true
  msg.value = ''
  err.value = ''
  try {
    await api.put<typeof settings.value>('/api/admin/settings', {
      operational_status: form.operational_status,
      hero_headline: form.hero_headline,
      hero_subheadline: form.hero_subheadline,
      marquee_text: form.marquee_text,
      default_lead_time: form.default_lead_time,
      workshop_photos: form.workshop_photos,
    })
    await reload()
    msg.value = 'Konten Web Publik tersimpan & langsung tayang.'
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal menyimpan konten'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="save">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Konten Web Publik</h1>
        <p class="mt-0.5 text-sm text-muted">Kelola status buka, teks Beranda, karya unggulan &amp; foto workshop</p>
      </div>
      <button type="submit" :disabled="saving" class="btn btn-primary !min-h-11 !rounded-xl">
        {{ saving ? 'Menyimpan…' : 'Simpan & Tayangkan' }}
      </button>
    </header>

    <Transition name="ui-pop">
      <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-900">{{ msg }}</p>
    </Transition>
    <Transition name="ui-pop">
      <p v-if="err" role="alert" class="rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800">{{ err }}</p>
    </Transition>

    <div class="grid items-start gap-5 lg:grid-cols-[1fr_1.15fr]">
      <!-- Kolom Kiri: Status & Teks Beranda -->
      <section class="space-y-4 rounded-2xl border border-ink/10 bg-card p-5">
        <fieldset>
          <legend class="eyebrow text-primary">Status operasional studio</legend>
          <div class="mt-2 grid grid-cols-3 gap-2">
            <button
              v-for="st in (['OPEN ORDER', 'FULL SLOT', 'TUTUP'] as OperationalStatus[])"
              :key="st"
              type="button"
              class="min-h-10 rounded-xl text-xs font-bold transition-colors"
              :class="form.operational_status === st ? 'bg-highlight text-ink' : 'bg-surface text-ink hover:bg-ink/5'"
              @click="form.operational_status = st"
            >
              {{ st }}
            </button>
          </div>
        </fieldset>

        <div>
          <label for="cw-hero" class="block text-xs font-semibold text-muted">Headline Hero Beranda</label>
          <input id="cw-hero" v-model="form.hero_headline" type="text" required class="input mt-1 font-display font-bold" />
        </div>
        <div>
          <label for="cw-sub" class="block text-xs font-semibold text-muted">Subheadline Hero Beranda</label>
          <textarea id="cw-sub" v-model="form.hero_subheadline" rows="3" required class="input mt-1 text-sm"></textarea>
        </div>
        <div>
          <label for="cw-marq" class="block text-xs font-semibold text-muted">Teks Marquee Banner (pisahkan dengan •)</label>
          <input id="cw-marq" v-model="form.marquee_text" type="text" class="input mt-1 font-mono text-xs" />
        </div>
        <div>
          <label for="cw-lead" class="block text-xs font-semibold text-muted">Estimasi Pengerjaan Default (Section 03)</label>
          <input id="cw-lead" v-model="form.default_lead_time" type="text" class="input mt-1 text-sm font-semibold" />
        </div>
      </section>

      <!-- Kolom Kanan: Karya Unggulan & Foto Workshop -->
      <div class="space-y-5">
        <section class="rounded-2xl border border-ink/10 bg-card p-5">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-lg font-extrabold">3 Karya Unggulan Beranda (Section 02)</h2>
              <p class="text-xs text-muted">Tampil di Bento Showcase halaman depan</p>
            </div>
            <RouterLink to="/admin/katalog" class="text-xs font-bold text-primary hover:underline">Atur di Katalog →</RouterLink>
          </div>
          <div class="mt-3 space-y-2">
            <div v-for="(p, idx) in featuredSlots" :key="p.id" class="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
              <img v-if="p.images[0]" :src="mediaUrl(p.images[0])" :alt="p.name" class="size-10 rounded-lg object-cover" />
              <div class="min-w-0 flex-1">
                <p class="eyebrow text-primary">Slot 0{{ idx + 1 }}</p>
                <p class="truncate text-sm font-bold">{{ p.name }}</p>
              </div>
              <RouterLink to="/admin/katalog" class="rounded-lg border border-ink/15 bg-card px-3 py-1.5 text-xs font-bold text-primary">Ganti</RouterLink>
            </div>
          </div>
        </section>

        <section class="rounded-2xl border border-ink/10 bg-card p-5">
          <h2 class="text-lg font-extrabold">Galeri Foto Workshop (Hero &amp; FIG. 01–03)</h2>
          <p class="text-xs text-muted">Ketuk Ganti untuk mengunggah foto baru ke Cloudflare R2</p>
          <div class="mt-3 grid grid-cols-2 gap-3">
            <div
              v-for="slot in ([
                ['hero', 'HERO · CYN-01'],
                ['fig1', 'FIG. 01 · MEJA PRODUKSI'],
                ['fig2', 'FIG. 02 · LAYOUTING'],
                ['fig3', 'FIG. 03 · LASER CUT'],
              ] as const)"
              :key="slot[0]"
              class="rounded-xl bg-surface p-2"
            >
              <img :src="mediaUrl(form.workshop_photos[slot[0]])" :alt="slot[1]" class="aspect-[16/10] w-full rounded-lg object-cover" />
              <div class="mt-2 flex items-center justify-between gap-2">
                <span class="eyebrow text-[10px] text-muted">{{ slot[1] }}</span>
                <label class="cursor-pointer text-xs font-bold text-primary underline">
                  <input type="file" accept="image/*" class="sr-only" @change="uploadSlot(slot[0], $event)" />
                  {{ uploadingKey === slot[0] ? 'Upload…' : 'Ganti' }}
                </label>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </form>
</template>
