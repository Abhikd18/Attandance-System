<template>
  <div class="bg-slate-800/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl p-8 shadow-2xl">
    <div class="text-center mb-6">
      <div class="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center font-bold text-xl mb-3">
        <LockIcon class="w-6 h-6" />
      </div>
      <h1 class="text-xl font-bold text-white tracking-tight">Security Check: Set Password</h1>
      <p class="text-xs text-slate-400 mt-1">
        Please establish your permanent password before accessing your workstation.
      </p>
    </div>

    <div v-if="errorMessage" class="mb-5 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
      {{ errorMessage }}
    </div>

    <form @submit.prevent="handleChangePassword" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Current / Temporary Password</label>
        <input
          v-model="currentPassword"
          type="password"
          required
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">New Permanent Password</label>
        <input
          v-model="newPassword"
          type="password"
          required
          placeholder="Min 8 chars, 1 uppercase, 1 number"
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
        <input
          v-model="confirmPassword"
          type="password"
          required
          class="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-white text-xs focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="w-full py-3 px-4 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 active:scale-[0.98] transition-all shadow-lg shadow-brand-600/25 disabled:opacity-50 mt-4"
      >
        {{ loading ? 'Updating Password...' : 'Save Password & Continue' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Lock as LockIcon } from 'lucide-vue-next'

definePageMeta({
  layout: 'auth'
})

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMessage = ref('')

const handleChangePassword = async () => {
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'New password and confirmation do not match.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    await $fetch('/api/auth/change-password', {
      method: 'POST',
      body: {
        currentPassword: currentPassword.value,
        newPassword: newPassword.value
      }
    })

    const { fetchUser } = useAuth()
    await fetchUser()
    await navigateTo('/')
  } catch (err: any) {
    errorMessage.value = err.data?.statusMessage || err.message || 'Password update failed'
  } finally {
    loading.value = false
  }
}
</script>
