<template>
  <div class="bg-slate-800/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl p-8 shadow-2xl">
    <!-- Brand Header -->
    <div class="text-center mb-6">
      <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 mx-auto flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-brand-500/25">
        A
      </div>
      <h1 class="text-2xl font-bold text-white tracking-tight mt-4">Create Account</h1>
      <p class="text-xs text-slate-400 mt-1">Join ApexHR Attendance & Workstation</p>
    </div>

    <!-- Error Banner -->
    <div v-if="errorMessage" class="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2 animate-fade-in">
      <AlertCircleIcon class="w-4 h-4 flex-shrink-0" />
      <span>{{ errorMessage }}</span>
    </div>

    <!-- Signup Form -->
    <form @submit.prevent="handleSignup" class="space-y-3.5">
      <!-- First & Last Name -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5">First Name</label>
          <input
            v-model="firstName"
            type="text"
            required
            placeholder="John"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5">Last Name</label>
          <input
            v-model="lastName"
            type="text"
            required
            placeholder="Doe"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <!-- Email Address -->
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1.5">Work Email Address</label>
        <input
          v-model="email"
          type="email"
          required
          placeholder="name@company.com"
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <!-- Password -->
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
        <input
          v-model="password"
          type="password"
          required
          minlength="6"
          placeholder="Minimum 6 characters"
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <!-- Confirm Password -->
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1.5">Confirm Password</label>
        <input
          v-model="confirmPassword"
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
        {{ loading ? 'Creating Account...' : 'Sign Up to Workstation' }}
      </button>
    </form>

    <!-- Sign In Link -->
    <div class="mt-5 text-center text-xs text-slate-400">
      <span>Already have an account? </span>
      <NuxtLink to="/auth/login" class="text-brand-400 font-semibold hover:text-brand-300 hover:underline">
        Sign In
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

const { signup } = useAuth()
const { isStandalone, promptInstall } = usePwaInstall()

const firstName = ref('')
const lastName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMessage = ref('')

const handleSignup = async () => {
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match. Please verify both passwords.'
    return
  }

  loading.value = true
  errorMessage.value = ''
  try {
    await signup({
      firstName: firstName.value,
      lastName: lastName.value,
      email: email.value,
      password: password.value
    })
    await navigateTo('/')
  } catch (err: any) {
    errorMessage.value = err.data?.statusMessage || err.message || 'Registration failed. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
