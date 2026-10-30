<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" @click.self="$emit('close')">
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden p-6 animate-scale-up">
      <!-- Header -->
      <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
            <KeyIcon class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-slate-800 dark:text-white">Reset Account Password</h3>
            <p class="text-[11px] text-slate-400">Super Admin security management</p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
        >
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Employee Info Banner -->
      <div class="my-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
        <div>
          <div class="text-xs font-bold text-slate-800 dark:text-white">{{ employee.fullName }}</div>
          <div class="text-[11px] text-slate-400 font-mono">{{ employee.email }}</div>
        </div>
        <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-brand-500/10 text-brand-600 dark:text-brand-400">
          {{ employee.employeeId }}
        </span>
      </div>

      <!-- Form -->
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">New Password</label>
            <button
              type="button"
              @click="generatePassword"
              class="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
            >
              <SparklesIcon class="w-3 h-3" />
              <span>Generate Strong Password</span>
            </button>
          </div>

          <div class="relative">
            <input
              v-model="newPassword"
              :type="showPassword ? 'text' : 'password'"
              required
              minlength="6"
              placeholder="Enter new password (min. 6 characters)"
              class="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <EyeOffIcon v-if="showPassword" class="w-4 h-4" />
              <EyeIcon v-else class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="flex items-center space-x-2 pt-1">
          <input
            id="requireFirstLogin"
            v-model="requireFirstLoginChange"
            type="checkbox"
            class="w-4 h-4 text-brand-600 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus:ring-brand-500"
          />
          <label for="requireFirstLogin" class="text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
            Require employee to change password on next sign-in
          </label>
        </div>

        <!-- Buttons -->
        <div class="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="loading || !newPassword"
            class="flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 active:scale-[0.98] transition-all shadow-md shadow-amber-600/20 disabled:opacity-50"
          >
            <KeyIcon class="w-4 h-4" />
            <span>{{ loading ? 'Updating...' : 'Update Password' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  Key as KeyIcon,
  X as XIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Sparkles as SparklesIcon
} from 'lucide-vue-next'

const props = defineProps<{
  employee: {
    id: string
    employeeId: string
    fullName: string
    email: string
  }
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'success'): void
}>()

const toast = useToast()
const newPassword = ref('')
const showPassword = ref(false)
const requireFirstLoginChange = ref(false)
const loading = ref(false)

const generatePassword = () => {
  const randomNum = Math.floor(1000 + Math.random() * 9000)
  newPassword.value = `Apex@${randomNum}!`
  showPassword.value = true
}

const handleSubmit = async () => {
  loading.value = true
  try {
    const res = await $fetch<{ success: boolean; message: string }>(`/api/employees/${props.employee.id}/password`, {
      method: 'POST',
      body: {
        password: newPassword.value,
        requireFirstLoginChange: requireFirstLoginChange.value
      }
    })
    toast.show({
      type: 'success',
      title: 'Password Updated',
      message: res.message || `Password for ${props.employee.fullName} updated successfully.`
    })
    emit('success')
    emit('close')
  } catch (err: any) {
    toast.show({
      type: 'error',
      title: 'Update Failed',
      message: err.data?.statusMessage || err.message || 'Failed to update user password.'
    })
  } finally {
    loading.value = false
  }
}
</script>
