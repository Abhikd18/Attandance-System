<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Security & System Audit Trail</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Immutable administrative activity log, attendance overrides, and security events.</p>
      </div>

      <div class="flex items-center space-x-3">
        <input
          v-model="actionFilter"
          @input="fetchLogs"
          placeholder="Filter by action..."
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-56"
        />
      </div>
    </div>

    <!-- Logs Table -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <div v-if="loading" class="py-16 text-center text-xs text-slate-400">Loading audit trail...</div>
      <div v-else-if="logs.length === 0" class="py-16 text-center text-xs text-slate-400 italic">No audit records match.</div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th class="px-6 py-4">Timestamp (UTC)</th>
              <th class="px-6 py-4">Actor</th>
              <th class="px-6 py-4">Action</th>
              <th class="px-6 py-4">Entity</th>
              <th class="px-6 py-4">Details</th>
              <th class="px-6 py-4">IP Address</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
            <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/30">
              <td class="px-6 py-4 text-slate-500 whitespace-nowrap">
                {{ formatDateTime(log.timestamp) }}
              </td>
              <td class="px-6 py-4 font-sans font-bold text-slate-800 dark:text-white">
                {{ log.actorName }}
              </td>
              <td class="px-6 py-4">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {{ log.action }}
                </span>
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300 font-sans">
                {{ log.entityType }}
              </td>
              <td class="px-6 py-4 max-w-xs truncate text-[11px] text-slate-500 font-mono" :title="JSON.stringify(log.details)">
                {{ log.details ? JSON.stringify(log.details) : '-' }}
              </td>
              <td class="px-6 py-4 text-slate-400">
                {{ log.ipAddress || 'Internal' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'

dayjs.extend(utc)

const logs = ref<any[]>([])
const loading = ref(false)
const actionFilter = ref('')

const formatDateTime = (iso: string) => {
  return dayjs.utc(iso).format('YYYY-MM-DD HH:mm:ss')
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const data = await $fetch<{ logs: any[] }>('/api/audit-logs', {
      params: { action: actionFilter.value || undefined }
    })
    logs.value = data.logs || []
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchLogs()
})
</script>
