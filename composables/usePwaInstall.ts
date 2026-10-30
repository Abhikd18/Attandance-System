import { ref, onMounted } from 'vue'

const deferredPrompt = ref<any>(null)
const isStandalone = ref(false)
const isIos = ref(false)
const isAndroid = ref(false)
const isInstallable = ref(false)
const showIosModal = ref(false)
const isDismissed = ref(false)

const DISMISS_KEY = 'apexhr_pwa_dismissed_until'

export const usePwaInstall = () => {
  const checkStatus = () => {
    if (typeof window === 'undefined') return

    // 1. Check if already installed / running in standalone mode
    isStandalone.value =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')

    // 2. Detect iOS Safari
    const ua = window.navigator.userAgent
    isIos.value = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream
    isAndroid.value = /Android/i.test(ua)

    // 3. Check dismissal timestamp
    const dismissedUntil = localStorage.getItem(DISMISS_KEY)
    if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
      isDismissed.value = true
    } else {
      isDismissed.value = false
    }

    // iOS users don't fire beforeinstallprompt, but can always install via Share sheet
    if (isIos.value && !isStandalone.value) {
      isInstallable.value = true
    }
  }

  const promptInstall = async () => {
    if (isStandalone.value) return

    if (deferredPrompt.value) {
      try {
        deferredPrompt.value.prompt()
        const choice = await deferredPrompt.value.userChoice
        if (choice.outcome === 'accepted') {
          isInstallable.value = false
          deferredPrompt.value = null
        }
      } catch (err) {
        console.warn('Install prompt error:', err)
      }
      return
    }

    // On iOS Safari, display the visual 3-step guide
    if (isIos.value) {
      showIosModal.value = true
      return
    }

    // If on generic browser without prompt captured yet, show guide modal
    showIosModal.value = true
  }

  const dismissPrompt = (days = 7) => {
    isDismissed.value = true
    if (typeof window !== 'undefined') {
      const expiry = Date.now() + days * 24 * 60 * 60 * 1000
      localStorage.setItem(DISMISS_KEY, expiry.toString())
    }
  }

  const registerServiceWorker = () => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          // Service worker registered
        })
        .catch((err) => {
          console.warn('SW registration failed:', err)
        })
    }
  }

  onMounted(() => {
    checkStatus()
    registerServiceWorker()

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', (e: Event) => {
        // Prevent default browser banner to show our custom styled prompt
        e.preventDefault()
        deferredPrompt.value = e
        isInstallable.value = true
      })

      window.addEventListener('appinstalled', () => {
        isStandalone.value = true
        isInstallable.value = false
        deferredPrompt.value = null
      })
    }
  })

  return {
    deferredPrompt,
    isStandalone,
    isIos,
    isAndroid,
    isInstallable,
    showIosModal,
    isDismissed,
    promptInstall,
    dismissPrompt,
    checkStatus
  }
}
