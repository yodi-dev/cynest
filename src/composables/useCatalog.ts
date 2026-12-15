import { computed, ref } from 'vue'
import { fetchPublicCatalog, readCachedCatalog } from '@/repositories/catalogRepository'
import type { BootstrapPayload } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

const data = ref<BootstrapPayload | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
let started = false

function applyPalette(p: string) {
  const q = new URLSearchParams(location.search).get('palette')
  document.documentElement.dataset.palette = q === 'palette-1' || q === 'palette-2' ? q : p
}

export function useCatalog() {
  async function load() {
    error.value = null
    const cached = await readCachedCatalog().catch(() => null)
    if (cached) {
      data.value = cached
      loading.value = false
      applyPalette(cached.settings.active_palette)
    }
    try {
      data.value = await fetchPublicCatalog()
      applyPalette(data.value.settings.active_palette)
    } catch {
      if (!data.value) error.value = 'Katalog belum bisa dimuat. Periksa koneksi lalu coba lagi.'
    } finally {
      loading.value = false
    }
  }
  if (!started) {
    started = true
    void load()
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void load()
      })
    }
  }
  return {
    loading,
    error,
    reload: load,
    settings: computed(() => data.value?.settings ?? DEFAULT_SETTINGS),
    categories: computed(() => data.value?.categories ?? []),
    products: computed(() => data.value?.products ?? []),
  }
}
