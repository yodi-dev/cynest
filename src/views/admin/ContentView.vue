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
const photoDirty = ref(false)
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
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  uploadingKey.value = slot
  err.value = ''
  msg.value = ''
  try {
    const webp = await compressImage(f)
    const fd = new FormData()
    fd.append('file', webp, `workshop-${slot}.${webp.type === 'image/webp' ? 'webp' : 'jpg'}`)
    const res = await api.post<{ key: string }>('/api/admin/media', fd)
    form.workshop_photos[slot] = res.key
    photoDirty.value = true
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
    photoDirty.value = false
    msg.value = 'Konten Web Publik tersimpan & langsung tayang.'
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal menyimpan konten'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="space-y-4 sm:space-y-5" @submit.prevent="save">
    <header class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Konten Web Publik</h1>
        <p class="mt-0.5 text-xs text-muted sm:text-sm">Kelola status buka, teks Beranda, karya unggulan &amp; foto workshop</p>
      </div>
      <button type="submit" :disabled="saving" class="btn btn-primary hidden !min-h-10 !rounded-xl !px-4 !text-xs sm:inline-flex">
        {{ saving ? 'Menyimpan…' : 'Simpan & Tayangkan' }}
      </button>
    </header>

    <Transition name="ui-pop">
      <p v-if="msg" role="status" class="hidden rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-900 sm:block">{{ msg }}</p>
    </Transition>
    <Transition name="ui-pop">
      <p v-if="err" role="alert" class="hidden rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800 sm:block">{{ err }}</p>
    </Transition>

    <div class="grid items-start gap-4 sm:gap-5 lg:grid-cols-[1fr_1.15fr]">
      <!-- Kolom Kiri: Status & Teks Beranda -->
      <section class="min-w-0 space-y-4 rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
        <fieldset>
          <legend class="eyebrow text-primary">Status operasional studio</legend>
          <div class="mt-2 grid grid-cols-3 gap-2">
            <button
              v-for="st in (['OPEN ORDER', 'FULL SLOT', 'TUTUP'] as OperationalStatus[])"
              :key="st"
              type="button"
              class="min-h-11 rounded-xl px-1.5 text-[11px] font-bold transition-colors sm:text-xs"
              :class="form.operational_status === st ? 'bg-primary text-highlight shadow-xs' : 'bg-surface text-ink hover:bg-ink/5'"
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
          <textarea id="cw-sub" v-model="form.hero_subheadline" rows="3" required class="input mt-1 text-base md:text-sm"></textarea>
        </div>
        <div>
          <label for="cw-marq" class="block text-xs font-semibold text-muted">Teks Marquee Banner (pisahkan dengan •)</label>
          <textarea id="cw-marq" v-model="form.marquee_text" rows="2" class="input mt-1 font-mono text-base leading-relaxed md:text-xs"></textarea>
        </div>
        <div>
          <label for="cw-lead" class="block text-xs font-semibold text-muted">Estimasi Pengerjaan Default (Section 03)</label>
          <input id="cw-lead" v-model="form.default_lead_time" type="text" class="input mt-1 text-base font-semibold md:text-sm" />
        </div>
      </section>

      <!-- Kolom Kanan: Karya Unggulan & Foto Workshop -->
      <div class="min-w-0 space-y-4 sm:space-y-5">
        <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-extrabold sm:text-lg">Karya Unggulan Beranda</h2>
              <p class="text-xs text-muted">Section 02 · Maks. 3 karya di Bento Showcase</p>
            </div>
            <RouterLink to="/admin/katalog" class="shrink-0 text-xs font-bold text-primary hover:underline">Atur di Katalog →</RouterLink>
          </div>
          <p v-if="!featuredSlots.length" class="mt-3 rounded-xl bg-surface p-3.5 text-center text-xs text-muted">
            Belum ada karya unggulan. Tandai karya sebagai unggulan di menu Katalog.
          </p>
          <div v-else class="mt-3 space-y-2">
            <div v-for="(p, idx) in featuredSlots" :key="p.id" class="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
              <img v-if="p.images[0]" :src="mediaUrl(p.images[0])" :alt="p.name" class="size-10 shrink-0 rounded-lg object-cover" />
              <div class="min-w-0 flex-1">
                <p class="eyebrow text-primary">Slot 0{{ idx + 1 }}</p>
                <p class="truncate text-sm font-bold">{{ p.name }}</p>
              </div>
              <RouterLink to="/admin/katalog" class="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-ink/15 bg-card px-3 text-xs font-bold text-primary">Ganti</RouterLink>
            </div>
          </div>
        </section>

        <section class="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
          <h2 class="text-base font-extrabold sm:text-lg">Foto Workshop</h2>
          <p class="text-xs text-muted">Hero &amp; FIG. 01–03 · Otomatis kompres ke R2</p>
          <p v-if="photoDirty" role="status" class="mt-2.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">
            Foto baru terunggah — ketuk Simpan &amp; Tayangkan untuk menerbitkan.
          </p>
          <div class="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
            <div
              v-for="slot in ([
                ['hero', 'HERO · CYN-01'],
                ['fig1', 'FIG. 01 · PRODUKSI'],
                ['fig2', 'FIG. 02 · LAYOUT'],
                ['fig3', 'FIG. 03 · LASER'],
              ] as const)"
              :key="slot[0]"
              class="flex min-w-0 flex-col rounded-xl bg-surface p-2 sm:p-2.5"
            >
              <img :src="mediaUrl(form.workshop_photos[slot[0]])" :alt="slot[1]" class="aspect-[16/10] w-full rounded-lg object-cover" />
              <div class="mt-auto flex flex-col gap-1.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <span class="eyebrow min-w-0 truncate text-[10px] text-muted">{{ slot[1] }}</span>
                <label class="inline-flex min-h-10 w-full shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary/10 px-3 text-xs font-bold text-primary hover:bg-primary/15 sm:w-auto">
                  <input type="file" accept="image/*" class="sr-only" @change="uploadSlot(slot[0], $event)" />
                  {{ uploadingKey === slot[0] ? 'Upload…' : 'Ganti' }}
                </label>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div class="space-y-2.5 sm:hidden">
      <Transition name="ui-pop">
        <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-900">{{ msg }}</p>
      </Transition>
      <Transition name="ui-pop">
        <p v-if="err" role="alert" class="rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800">{{ err }}</p>
      </Transition>
      <button type="submit" :disabled="saving" class="btn btn-primary w-full !min-h-11 !rounded-xl">
        {{ saving ? 'Menyimpan…' : 'Simpan & Tayangkan' }}
      </button>
    </div>
  </form>
</template>
