import { ref } from 'vue'

export interface ToastItem {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
  title?: string
  duration?: number
}

const toasts = ref<ToastItem[]>([])

export function useToast() {
  const show = (type: ToastItem['type'], message: string, title?: string, duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9)
    const toast: ToastItem = { id, type, message, title, duration }
    toasts.value.push(toast)

    if (duration > 0) {
      setTimeout(() => {
        remove(id)
      }, duration)
    }
  }

  const remove = (id: string) => {
    const idx = toasts.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      toasts.value.splice(idx, 1)
    }
  }

  const success = (message: string, title = 'Success') => show('success', message, title)
  const error = (message: string, title = 'Error') => show('error', message, title, 5000)
  const warning = (message: string, title = 'Warning') => show('warning', message, title)
  const info = (message: string, title = 'Information') => show('info', message, title)

  return {
    toasts,
    show,
    remove,
    success,
    error,
    warning,
    info
  }
}
