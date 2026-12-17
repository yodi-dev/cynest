import type { Directive } from 'vue'

/**
 * Membuka elemen <dialog> secara aman sambil mereset atribut exit [data-closing].
 */
export function openDialog(el: HTMLDialogElement | undefined | null): void {
  if (!el) return
  el.removeAttribute('data-closing')
  if (!el.open) el.showModal()
}

/**
 * Menutup elemen <dialog> dengan menunggu transisi exit selesai
 * (termasuk di browser yang belum mendukung `overlay` / discrete `display` transition).
 */
export async function closeDialog(
  el: HTMLDialogElement | undefined | null,
  afterClose?: () => void,
): Promise<void> {
  if (!el || !el.open) {
    afterClose?.()
    return
  }
  if (el.hasAttribute('data-closing')) return

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (!reduced) {
    el.setAttribute('data-closing', '')
    // Paksa style flush agar WebKit/Blink/Gecko langsung memulai transisi exit
    void el.offsetWidth
    const anims = typeof el.getAnimations === 'function' ? el.getAnimations({ subtree: true }) : []
    if (anims.length > 0) {
      await Promise.race([
        Promise.allSettled(anims.map((a) => a.finished)),
        new Promise<void>((resolve) => setTimeout(resolve, 320)),
      ])
    }
    if (!el.hasAttribute('data-closing')) return
    el.removeAttribute('data-closing')
  }

  if (el.open) el.close()
  afterClose?.()
}

let sharedObserver: IntersectionObserver | null = null

function getRevealObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            ;(entry.target as HTMLElement).dataset.reveal = 'shown'
            sharedObserver?.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    )
  }
  return sharedObserver
}

/**
 * Directive v-reveal untuk scroll reveal ringan sekali jalan (once: true).
 * Nilai opsional berupa delay stagger dalam ms (mis. v-reveal="70").
 */
export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }
    if (typeof binding.value === 'number' && binding.value > 0) {
      el.style.setProperty('--reveal-delay', `${binding.value}ms`)
    }
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.94) return

    el.dataset.reveal = 'pending'
    getRevealObserver()?.observe(el)
  },
  unmounted(el) {
    sharedObserver?.unobserve(el)
  },
}
