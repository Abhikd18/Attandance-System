<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
    <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-base font-bold text-slate-800 dark:text-white">Request Attendance Correction</h3>
        <button @click="$emit('close')" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-6 space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Attendance Date</label>
          <input
            v-model="form.date"
            type="date"
            required
            class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Requested Check-In (UTC)</label>
            <input
              v-model="form.requestedCheckIn"
              type="time"
              required
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Requested Check-Out (UTC)</label>
            <input
              v-model="form.requestedCheckOut"
              type="time"
              required
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Reason / Supporting Notes <span class="text-rose-500">*</span>
          </label>
          <textarea
            v-model="form.reason"
            rows="3"
            required
            placeholder="Explain why the attendance punch was missed or requires adjustment..."
            class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          ></textarea>
        </div>

        <div v-if="errorMessage" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">
          {{ errorMessage }}
        </div>

        <div class="pt-2 flex items-center justify-end space-x-3">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm disabled:opacity-50"
          >
            {{ loading ? 'Submitting...' : 'Submit Correction' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { X as XIcon } from 'lucide-vue-next'

dayjs.extend(utc)

const props = defineProps<{
  initialDate?: string
}>()

const emit = defineEmits(['close', 'success'])

const loading = ref(false)
const errorMessage = ref('')

const form = ref({
  date: props.initialDate || dayjs.utc().format('YYYY-MM-DD'),
  requestedCheckIn: '09:30',
  requestedCheckOut: '18:30',
  reason: ''
})

const handleSubmit = async () => {
  if (!form.value.reason || form.value.reason.length < 5) {
    errorMessage.value = 'Please provide a reason of at least 5 characters.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const fullIn = `${form.value.date}T${form.value.requestedCheckIn}:00Z`
    const fullOut = `${form.value.date}T${form.value.requestedCheckOut}:00Z`

    await $fetch('/api/attendance/corrections', {
      method: 'POST',
      body: {
        date: form.value.date,
        requestedCheckIn: fullIn,
        requestedCheckOut: fullOut,
        reason: form.value.reason
      }
    })

    emit('success')
    emit('close')
  } catch (err: any) {
    errorMessage.value = err.data?.statusMessage || err.message || 'Submission failed'
  } finally {
    loading.value = false
  }
}
</script>
