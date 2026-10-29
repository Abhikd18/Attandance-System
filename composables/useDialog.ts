import { ref } from 'vue'

export interface DialogOptions {
  mode: 'alert' | 'confirm' | 'prompt'
  title: string
  message?: string
  placeholder?: string
  defaultValue?: string
  confirmText?: string
  cancelText?: string
  type?: 'primary' | 'danger' | 'warning' | 'success'
}

interface DialogState extends DialogOptions {
  isOpen: boolean
  inputValue: string
  resolve: (value: any) => void
}

const dialogState = ref<DialogState>({
  isOpen: false,
  mode: 'alert',
  title: '',
  message: '',
  placeholder: '',
  defaultValue: '',
  confirmText: 'OK',
  cancelText: 'Cancel',
  type: 'primary',
  inputValue: '',
  resolve: () => {}
})

export function useDialog() {
  const prompt = (options: Omit<DialogOptions, 'mode'> | string): Promise<string | null> => {
    const opts: DialogOptions = typeof options === 'string'
      ? { mode: 'prompt', title: options, message: '' }
      : { mode: 'prompt', ...options }

    return new Promise((resolve) => {
      dialogState.value = {
        ...opts,
        isOpen: true,
        inputValue: opts.defaultValue || '',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        type: opts.type || 'primary',
        resolve
      }
    })
  }

  const confirm = (options: Omit<DialogOptions, 'mode'> | string): Promise<boolean> => {
    const opts: DialogOptions = typeof options === 'string'
      ? { mode: 'confirm', title: options, message: '' }
      : { mode: 'confirm', ...options }

    return new Promise((resolve) => {
      dialogState.value = {
        ...opts,
        isOpen: true,
        inputValue: '',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        type: opts.type || 'primary',
        resolve
      }
    })
  }

  const alert = (options: Omit<DialogOptions, 'mode'> | string): Promise<void> => {
    const opts: DialogOptions = typeof options === 'string'
      ? { mode: 'alert', title: options, message: '' }
      : { mode: 'alert', ...options }

    return new Promise((resolve) => {
      dialogState.value = {
        ...opts,
        isOpen: true,
        inputValue: '',
        confirmText: opts.confirmText || 'OK',
        cancelText: '',
        type: opts.type || 'primary',
        resolve
      }
    })
  }

  const closeWithConfirm = () => {
    if (!dialogState.value.isOpen) return
    const resolve = dialogState.value.resolve
    const mode = dialogState.value.mode
    const value = dialogState.value.inputValue

    dialogState.value.isOpen = false

    if (mode === 'prompt') {
      resolve(value)
    } else if (mode === 'confirm') {
      resolve(true)
    } else {
      resolve(undefined)
    }
  }

  const closeWithCancel = () => {
    if (!dialogState.value.isOpen) return
    const resolve = dialogState.value.resolve
    const mode = dialogState.value.mode

    dialogState.value.isOpen = false

    if (mode === 'prompt') {
      resolve(null)
    } else if (mode === 'confirm') {
      resolve(false)
    } else {
      resolve(undefined)
    }
  }

  return {
    dialogState,
    prompt,
    confirm,
    alert,
    closeWithConfirm,
    closeWithCancel
  }
}
