import { reactive } from 'vue'

export interface ConfirmOptions {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

export const confirmState = reactive<{ open: boolean; opts: ConfirmOptions; resolve: ((v: boolean) => void) | null }>({
  open: false,
  opts: { title: '' },
  resolve: null,
})

/** Pengganti window.confirm: `if (!(await confirmDialog({...}))) return` */
export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  confirmState.resolve?.(false)
  return new Promise((resolve) => {
    confirmState.opts = { confirmText: 'Ya, lanjutkan', cancelText: 'Batal', danger: false, ...opts }
    confirmState.resolve = resolve
    confirmState.open = true
  })
}

export function answerConfirm(v: boolean) {
  confirmState.open = false
  confirmState.resolve?.(v)
  confirmState.resolve = null
}
