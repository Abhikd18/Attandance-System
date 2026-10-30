<template>
  <div class="bg-slate-800/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl p-8 shadow-2xl">
    <!-- Brand Header -->
    <div class="text-center mb-8">
      <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 mx-auto flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-brand-500/25">
        A
      </div>
      <h1 class="text-2xl font-bold text-white tracking-tight mt-4">ApexHR Suite</h1>
      <p class="text-xs text-slate-400 mt-1">Enterprise Employee Attendance & Workstation</p>
    </div>

    <!-- Error Banner -->
    <div v-if="errorMessage" class="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
      <AlertCircleIcon class="w-4 h-4 flex-shrink-0" />
      <span>{{ errorMessage }}</span>
    </div>

    <!-- Login Form -->
    <form @submit.prevent="handleLogin" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
        <input
          v-model="email"
          type="email"
          required
          placeholder="name@company.com"
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
        <input
          v-model="password"
          type="password"
          required
          placeholder="••••••••"
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="w-full py-3 px-4 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 active:scale-[0.98] transition-all shadow-lg shadow-brand-600/25 disabled:opacity-50 mt-2"
      >
        {{ loading ? 'Signing in...' : 'Sign In to Workstation' }}
      </button>
    </form>

    <!-- Sign Up Link -->
    <div class="mt-5 text-center text-xs text-slate-400">
      <span>Don't have an account? </span>
      <NuxtLink to="/auth/signup" class="text-brand-400 font-semibold hover:text-brand-300 hover:underline">
        Sign Up
      </NuxtLink>
    </div>

    <!-- Mobile Shortcut Link -->
    <div v-if="!isStandalone" class="mt-5 pt-4 border-t border-slate-700/60 text-center">
      <button
        type="button"
        @click="promptInstall"
        class="inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors"
      >
        <SmartphoneIcon class="w-3.5 h-3.5" />
        <span>Add mobile shortcut to phone</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { AlertCircle as AlertCircleIcon, Smartphone as SmartphoneIcon } from 'lucide-vue-next'

definePageMeta({
  layout: 'auth'
})

const { login } = useAuth()
const { isStandalone, promptInstall } = usePwaInstall()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await login(email.value, password.value)
    if (res.user.isFirstLogin) {
      await navigateTo('/auth/change-password')
    } else {
      await navigateTo('/')
    }
  } catch (err: any) {
    errorMessage.value = err.data?.statusMessage || err.message || 'Invalid credentials'
  } finally {
    loading.value = false
  }
}
</script>
