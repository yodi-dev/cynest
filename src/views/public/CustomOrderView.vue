<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { api } from '@/lib/api'
import { trackContact, trackLead } from '@/lib/metaPixel'
import { SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo'

useHead({
  title: 'Custom Order — Cynest Creative Studio',
  link: [{ rel: 'canonical', href: `${SITE_URL}/custom` }],
  meta: [
    { name: 'description', content: 'Ajukan ide custom: gantungan kunci, plakat, medali, dan souvenir. Simpan brief otomatis lalu konsultasi via WhatsApp.' },
    { property: 'og:title', content: 'Custom Order — Cynest Creative Studio' },
    { property: 'og:description', content: 'Ajukan ide custom: gantungan kunci, plakat, medali, dan souvenir. Simpan brief otomatis lalu konsultasi via WhatsApp.' },
    { property: 'og:image', content: absoluteUrl('/img/plakat-wisuda.webp') },
    { property: 'og:url', content: `${SITE_URL}/custom` },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
})

const { settings } = useCatalog()

const materials = ['Hobby & Merchandise', 'Room Decor & Lampu', 'Family & Gift', 'Institutions / Plakat', 'Gift & Wedding / Hantaran', 'Custom Bebas (Lain-Lain)']
const selectedMat = ref(materials[0])
const customerName = ref('')
const customerWa = ref('')
const quantity = ref(35)
const deadlineDate = ref('')
const notes = ref('')
const website = ref('') // honeypot
const refUrl = ref<string | null>(null)
const refName = ref('')
const uploading = ref(false)
const submitting = ref(false)
const err = ref('')

const confirmed = ref<{
  orderCode: string
  waMessage: string
} | null>(null)

const waLink = computed(() => `https://wa.me/${settings.value.whatsapp}?text=${encodeURIComponent(confirmed.value?.waMessage ?? '')}`)

async function onPickFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  err.value = ''
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', f)
    const res = await api.post<{ key: string; url: string }>('/api/public/upload', fd)
    refUrl.value = res.url
    refName.value = f.name
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal upload referensi'
  } finally {
    uploading.value = false
  }
}

async function submitBrief() {
  err.value = ''
  if (!customerName.value.trim() || !customerWa.value.trim() || !notes.value.trim()) {
    err.value = 'Nama, No. WhatsApp, dan deskripsi ide custom wajib diisi.'
    return
  }
  submitting.value = true
  try {
    const res = await api.post<{ order_code: string }>('/api/public/orders', {
      order_type: 'custom',
      customer_name: customerName.value.trim(),
      customer_whatsapp: customerWa.value.trim(),
      material_pref: selectedMat.value,
      quantity: quantity.value || 1,
      deadline_date: deadlineDate.value || null,
      notes: notes.value.trim(),
      reference_image_url: refUrl.value,
      website: website.value,
    })

    const msg = [
      `Halo ${settings.value.studio_name}! Saya mau ajukan Custom Order:`,
      `• Kode Antrean: ${res.order_code}`,
      `• Pemesan: ${customerName.value.trim()} (${customerWa.value.trim()})`,
      `• Material / Kategori: ${selectedMat.value}`,
      `• Estimasi Qty: ${quantity.value || 1} pcs${deadlineDate.value ? ` | Deadline: ${deadlineDate.value}` : ''}`,
      `• Deskripsi Ide: ${notes.value.trim()}`,
    ].join('\n')

    confirmed.value = { orderCode: res.order_code, waMessage: msg }
    trackLead({
      content_name: 'Custom Order',
      content_category: selectedMat.value,
      num_items: quantity.value || 1,
    })
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal mengirim brief custom'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-[1200px] px-5 py-10 md:px-8 md:py-14">
    <!-- Konfirmasi Custom Order (PUB-D5 / PUB-M5) -->
    <Transition name="ui-swap" mode="out-in">
      <section v-if="confirmed" key="confirmed" class="mx-auto max-w-xl rounded-3xl border-2 border-ink bg-card p-6 md:p-8">
      <div class="text-center">
        <span class="tag-label">[ Order tercatat di studio ]</span>
        <h1 class="mt-4 text-3xl font-extrabold">Brief Custom {{ confirmed.orderCode }} Masuk Studio</h1>
        <p class="mt-2 text-sm text-muted">Brief tersimpan di antrean studio Cynest. Kirim ringkasan ke WhatsApp untuk diskusi desain &amp; estimasi harga.</p>
      </div>
      <div class="mt-5 rounded-2xl border border-ink/10 bg-surface p-4 text-left">
        <p class="eyebrow text-primary">Preview pesan WhatsApp otomatis</p>
        <pre class="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">{{ confirmed.waMessage }}</pre>
      </div>
      <div class="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
        <a :href="waLink" target="_blank" rel="noopener noreferrer" class="btn btn-primary flex-1 !rounded-2xl" @click="trackContact('custom_confirm_wa')">Konfirmasi WhatsApp →</a>
        <RouterLink to="/" class="btn btn-outline flex-1 !rounded-2xl">← Kembali ke Beranda</RouterLink>
      </div>
    </section>

    <!-- Form Custom Order (PUB-D4 / PUB-M4) -->
    <div v-else key="custom-form" class="grid items-start gap-6 lg:grid-cols-[0.95fr_1.25fr] lg:gap-8">
      <div class="hero-card-float">
        <span class="eyebrow tab-shape inline-block bg-primary px-4 py-2 text-highlight">Custom lab · Cynest Studio</span>
        <div class="rounded-b-[1.75rem] rounded-tr-[1.75rem] bg-primary p-6 text-white md:p-8">
          <h1 class="text-3xl font-extrabold md:text-4xl">From idea to thing.</h1>
          <img src="/img/plakat-wisuda.webp" alt="Contoh karya custom Cynest" class="mt-5 aspect-[16/10] w-full rounded-2xl object-cover" />
          <ol class="mt-5 space-y-2 text-sm text-white/85 md:hidden">
            <li><span class="font-mono font-bold text-highlight">01 ·</span> Ganci akrilik &amp; kayu bentuk bebas</li>
            <li><span class="font-mono font-bold text-highlight">02 ·</span> Plakat wisuda, instansi &amp; penghargaan</li>
            <li><span class="font-mono font-bold text-highlight">03 ·</span> Frame meja, medali &amp; ide kreatif bebas custom</li>
          </ol>
          <div class="mt-6 hidden rounded-2xl bg-primary-deep p-5 md:block">
            <p class="eyebrow text-highlight">Yang bisa di-custom</p>
            <ol class="mt-3 space-y-2 text-sm text-white/85">
              <li><span class="font-mono font-bold text-highlight">01 ·</span> Gantungan kunci akrilik &amp; kayu bentuk bebas</li>
              <li><span class="font-mono font-bold text-highlight">02 ·</span> Plakat wisuda, instansi &amp; penghargaan</li>
              <li><span class="font-mono font-bold text-highlight">03 ·</span> Frame foto meja &amp; pajangan ilustrasi</li>
              <li><span class="font-mono font-bold text-highlight">04 ·</span> Medali, name tag &amp; souvenir acara sekolah</li>
              <li><span class="font-mono font-bold text-highlight">05 ·</span> Ide kreatifmu, bebas custom</li>
            </ol>
          </div>
        </div>
      </div>

      <form class="hero-stagger rounded-3xl border-2 border-ink bg-card p-6 md:p-8" style="--stagger: 1" @submit.prevent="submitBrief">
        <span class="tag-label">[ Brief pesanan custom ]</span>
        <h2 class="mt-3 text-2xl font-extrabold">Ceritakan Ide Custom-mu</h2>
        <input v-model="website" type="text" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />

        <div class="mt-5 space-y-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="cust-name" class="block text-xs font-semibold text-muted">Nama Lengkap / Instansi *</label>
              <input id="cust-name" v-model="customerName" type="text" required autocomplete="name" class="input mt-1" placeholder="Panitia Wisuda MI Pagondangan" />
            </div>
            <div>
              <label for="cust-wa" class="block text-xs font-semibold text-muted">No. WhatsApp *</label>
              <input id="cust-wa" v-model="customerWa" type="tel" required autocomplete="tel" class="input mt-1" placeholder="0857-9911-2233" />
            </div>
          </div>

          <fieldset>
            <legend class="text-xs font-semibold text-muted">Kategori / Material yang Diinginkan</legend>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                v-for="m in materials"
                :key="m"
                type="button"
                class="chip !min-h-9 !border-transparent !bg-ink/[0.06] !px-3.5 !text-xs aria-pressed:!bg-primary"
                :aria-pressed="selectedMat === m"
                @click="selectedMat = m"
              >
                {{ m }}
              </button>
            </div>
          </fieldset>

          <div class="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2.5 sm:grid-cols-2 sm:gap-3">
            <div>
              <label for="cust-qty" class="block text-xs font-semibold text-muted">Estimasi Qty</label>
              <NumberInput id="cust-qty" v-model="quantity" min="1" class="input mt-1 !px-3 sm:!px-3.5" />
            </div>
            <div>
              <label for="cust-dl" class="block text-xs font-semibold text-muted">Deadline Acara</label>
              <input id="cust-dl" v-model="deadlineDate" type="date" class="input mt-1 !px-2.5 !text-sm sm:!px-3.5 sm:!text-base" />
            </div>
          </div>

          <div>
            <label for="cust-desc" class="block text-xs font-semibold text-muted">Deskripsi Ide, Ukuran &amp; Teks Custom *</label>
            <textarea
              id="cust-desc"
              v-model="notes"
              rows="3"
              required
              class="input mt-1"
              placeholder="Contoh: Plakat wisuda kayu solid + print logo sekolah resin bulat, ukuran sekitar 20×12cm."
            ></textarea>
          </div>

          <div>
            <label for="cust-file" class="flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-primary/40 bg-surface px-4 py-2.5 text-center text-sm font-bold text-primary">
              <input id="cust-file" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="onPickFile" />
              {{ uploading ? 'Mengupload referensi…' : refName ? `✓ File terlampir: ${refName}` : '+ Upload Foto / Sketsa Referensi (Opsional)' }}
            </label>
          </div>

          <p v-if="settings.operational_status === 'TUTUP'" role="alert" class="rounded-xl bg-red-100 p-3 text-xs font-semibold text-red-800">
            Studio sedang tutup sementara — pengiriman brief baru dinonaktifkan.
          </p>
          <p v-else-if="settings.operational_status === 'FULL SLOT'" role="status" class="rounded-xl bg-amber-100 p-3 text-xs font-semibold text-amber-900">
            Slot produksi sedang penuh — estimasi pengerjaan menyesuaikan antrean berikutnya.
          </p>

          <p v-if="err" role="alert" class="text-sm font-semibold text-danger">{{ err }}</p>

          <button type="submit" :disabled="submitting || uploading || settings.operational_status === 'TUTUP'" class="btn btn-primary w-full !min-h-12">
            {{ settings.operational_status === 'TUTUP' ? 'Studio Sedang Tutup' : submitting ? 'Menyimpan Brief…' : 'Kirim Brief & Diskusi via WA →' }}
          </button>
          <p class="text-center text-xs text-muted">Brief tersimpan otomatis ke antrean studio lalu langsung terhubung ke WhatsApp.</p>
        </div>
      </form>
      </div>
    </Transition>
  </div>
</template>
