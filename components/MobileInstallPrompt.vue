<template>
  <div>
    <!-- 1. Floating Mobile Banner / Card (Appears if not standalone and not dismissed) -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="transform translate-y-full opacity-0"
      enter-to-class="transform translate-y-0 opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="transform translate-y-0 opacity-100"
      leave-to-class="transform translate-y-full opacity-0"
    >
      <aside
        v-if="!isStandalone && !isDismissed && (isInstallable || isMobileDevice)"
        aria-label="Mobile app shortcut installation prompt"
        class="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:w-96 z-50 bg-slate-900/95 text-white backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl p-4 flex flex-col gap-3 ring-1 ring-white/10"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 p-0.5 shadow-md shadow-brand-500/30 flex-shrink-0">
              <img src="/icon-192.png" alt="ApexHR" class="w-full h-full rounded-[10px] object-cover" />
            </div>
            <div>
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold text-white tracking-tight">Add ApexHR to Phone</span>
                <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  App Shortcut
                </span>
              </div>
              <p class="text-[11px] text-slate-300 mt-0.5 leading-snug">
                One-tap mobile shortcut for instant punch-in, attendance & leaves.
              </p>
            </div>
          </div>
          <button
            @click="dismissPrompt(7)"
            class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            title="Dismiss for 7 days"
          >
            <XIcon class="w-4 h-4" />
          </button>
        </div>

        <div class="flex items-center gap-2 pt-1 border-t border-slate-800/80">
          <button
            @click="promptInstall"
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white shadow-lg shadow-brand-600/30 active:scale-[0.98] transition-all"
          >
            <SmartphoneIcon class="w-4 h-4" />
            <span>Add to Home Screen</span>
          </button>
          <button
            @click="dismissPrompt(14)"
            class="px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Not Now
          </button>
        </div>
      </aside>
    </Transition>

    <!-- 2. Step-by-Step Installation Modal (especially for iOS Safari or manual instructions) -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showIosModal"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
        @click.self="showIosModal = false"
      >
        <div class="bg-slate-900 border border-slate-800 text-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden p-6 animate-scale-up">
          <div class="flex items-center justify-between pb-4 border-b border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 p-0.5">
                <img src="/icon-192.png" alt="ApexHR" class="w-full h-full rounded-[14px] object-cover" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-white">Add ApexHR to Phone</h3>
                <p class="text-[11px] text-slate-400">Install as a native home screen app</p>
              </div>
            </div>
            <button
              @click="showIosModal = false"
              class="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <XIcon class="w-5 h-5" />
            </button>
          </div>

          <div class="py-5 space-y-4">
            <p class="text-xs text-slate-300">
              Install ApexHR on your iPhone, iPad, or Android phone for instant access to your attendance workstation:
            </p>

            <div class="space-y-3">
              <!-- Step 1 -->
              <div class="flex items-start gap-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
                <div class="w-7 h-7 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  1
                </div>
                <div class="text-xs">
                  <div class="font-bold text-white flex items-center gap-1.5">
                    <span>Tap the</span>
                    <span class="inline-flex items-center gap-1 bg-slate-700 text-sky-400 px-1.5 py-0.5 rounded font-mono text-[11px]">
                      <Share2Icon class="w-3.5 h-3.5 inline" /> Share
                    </span>
                    <span>button</span>
                  </div>
                  <p class="text-slate-400 text-[11px] mt-0.5">
                    Located in Safari's bottom toolbar (or top menu ⋮ in Chrome).
                  </p>
                </div>
              </div>

              <!-- Step 2 -->
              <div class="flex items-start gap-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
                <div class="w-7 h-7 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  2
                </div>
                <div class="text-xs">
                  <div class="font-bold text-white flex items-center gap-1.5">
                    <span>Select</span>
                    <span class="inline-flex items-center gap-1 bg-slate-700 text-emerald-400 px-1.5 py-0.5 rounded font-mono text-[11px]">
                      <PlusCircleIcon class="w-3.5 h-3.5 inline" /> Add to Home Screen
                    </span>
                  </div>
                  <p class="text-slate-400 text-[11px] mt-0.5">
                    Scroll down the share options list to find it.
                  </p>
                </div>
              </div>

              <!-- Step 3 -->
              <div class="flex items-start gap-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
                <div class="w-7 h-7 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  3
                </div>
                <div class="text-xs">
                  <div class="font-bold text-white">
                    Tap <span class="text-brand-400 font-bold">"Add"</span> in the top-right
                  </div>
                  <p class="text-slate-400 text-[11px] mt-0.5">
                    ApexHR will now sit on your home screen just like a regular mobile app!
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-2">
            <button
              @click="showIosModal = false"
              class="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs transition-colors"
            >
              Got it, thanks!
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  Smartphone as SmartphoneIcon,
  Share2 as Share2Icon,
  PlusCircle as PlusCircleIcon,
  X as XIcon
} from 'lucide-vue-next'

const {
  isStandalone,
  isInstallable,
  showIosModal,
  isDismissed,
  promptInstall,
  dismissPrompt
} = usePwaInstall()

const isMobileDevice = ref(false)

onMounted(() => {
  if (typeof window !== 'undefined') {
    isMobileDevice.value = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768
  }
})
</script>
