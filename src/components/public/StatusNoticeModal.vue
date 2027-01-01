<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useCatalog } from '@/composables/useCatalog'
import { trackContact } from '@/lib/metaPixel'
import { closeDialog, openDialog } from '@/lib/motion'

const { settings } = useCatalog()
const dlg = ref<HTMLDialogElement>()
const NOTICE_KEY = 'cyn_status_notice'

const status = computed(() => settings.value.operational_status)
const isClosed = computed(() => status.value === 'TUTUP')
const isFull = computed(() => status.value === 'FULL SLOT')

const waHref = computed(() => {
  const msg = isClosed.value
    ? `Halo ${settings.value.studio_name}, kapan studio buka kembali untuk pemesanan?`
    : `Halo ${settings.value.studio_name}, saya mau konsultasi jadwal antrean slot produksi.`
  return `https://wa.me/${settings.value.whatsapp}?text=${encodeURIComponent(msg)}`
})

watch(
  status,
  async (st) => {
    if (st === 'TUTUP' || st === 'FULL SLOT') {
      if (sessionStorage.getItem(NOTICE_KEY) === st) return
      await nextTick()
      openDialog(dlg.value)
    } else {
      sessionStorage.removeItem(NOTICE_KEY)
      await closeDialog(dlg.value)
    }
  },
  { immediate: true },
)

function dismiss() {
  if (isClosed.value || isFull.value) sessionStorage.setItem(NOTICE_KEY, status.value)
  void closeDialog(dlg.value)
}
</script>

<template>
  <dialog
    ref="dlg"
    class="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-ink/10 bg-card p-0 text-ink shadow-2xl"
    aria-labelledby="status-notice-title"
    @cancel.prevent="dismiss"
    @click.self="dismiss"
  >
    <div class="p-6">
      <span
        class="eyebrow inline-block rounded-full px-3 py-1"
        :class="isClosed ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'"
      >
        {{ isClosed ? 'Tutup Sementara' : 'Full Slot' }}
      </span>
      <h2 id="status-notice-title" class="mt-3 text-xl font-extrabold">
        {{ isClosed ? 'Studio Sedang Tutup Sementara' : 'Slot Produksi Sedang Penuh' }}
      </h2>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        <template v-if="isClosed">
          Saat ini kami sedang libur dan belum menerima pesanan baru. Anda tetap dapat melihat katalog karya atau menghubungi kami via WhatsApp untuk jadwal buka kembali.
        </template>
        <template v-else>
          Antrean produksi saat ini sedang penuh. Pesanan baru tetap bisa dikirim, namun estimasi pengerjaan menyesuaikan antrean berikutnya.
        </template>
      </p>
      <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button type="button" class="btn btn-outline flex-1 !min-h-11 !rounded-xl !text-sm" @click="dismiss">
          {{ isClosed ? 'Lihat Katalog' : 'Mengerti, Lanjutkan' }}
        </button>
        <a :href="waHref" target="_blank" rel="noopener noreferrer" class="btn btn-primary flex-1 !min-h-11 !rounded-xl !text-sm" @click="trackContact('status_notice_wa'); dismiss()">
          {{ isClosed ? 'Tanya via WA ↗' : 'Konsultasi WA ↗' }}
        </a>
      </div>
    </div>
  </dialog>
</template>
