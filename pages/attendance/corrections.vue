<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Attendance Correction Requests</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Review missed check-in adjustments and submit corrections with full audit logging.</p>
      </div>

      <button
        @click="showCreateModal = true"
        class="flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
      >
        <PlusIcon class="w-4 h-4" />
        <span>New Correction Request</span>
      </button>
    </div>

    <!-- Corrections Table Card -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <div v-if="loading" class="py-16 text-center text-xs text-slate-400">
        Loading requests...
      </div>

      <div v-else-if="corrections.length === 0" class="py-16 text-center">
        <CheckSquareIcon class="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <h4 class="text-sm font-bold text-slate-700 dark:text-slate-300">No correction requests found</h4>
        <p class="text-xs text-slate-400 mt-0.5">All attendance logs are up-to-date and reconciled.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th class="px-6 py-4">Employee</th>
              <th class="px-6 py-4">Target Date</th>
              <th class="px-6 py-4">Requested Punch</th>
              <th class="px-6 py-4">Original Recorded</th>
              <th class="px-6 py-4">Reason</th>
              <th class="px-6 py-4">Status</th>
              <th v-if="canApprove" class="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="c in corrections" :key="c.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/30">
              <td class="px-6 py-4">
                <div class="font-bold text-slate-800 dark:text-white">{{ c.employee.firstName }} {{ c.employee.lastName }}</div>
                <div class="text-[10px] text-slate-400 font-mono">{{ c.employee.employeeId }}</div>
              </td>
              <td class="px-6 py-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                {{ c.date }}
              </td>
              <td class="px-6 py-4 font-mono text-emerald-600">
                In: {{ formatTime(c.requestedCheckIn) }} • Out: {{ formatTime(c.requestedCheckOut) }}
              </td>
              <td class="px-6 py-4 font-mono text-slate-400">
                In: {{ formatTime(c.originalCheckIn) }} • Out: {{ formatTime(c.originalCheckOut) }}
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300 max-w-xs truncate" :title="c.reason">
                {{ c.reason }}
              </td>
              <td class="px-6 py-4">
                <StatusBadge :status="c.status" />
              </td>
              <td v-if="canApprove" class="px-6 py-4 text-right space-x-2">
                <template v-if="c.status === 'PENDING'">
                  <button
                    @click="handleReview(c.id, 'APPROVED')"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
                  >
                    Approve
                  </button>
                  <button
                    @click="handleReview(c.id, 'REJECTED')"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200"
                  >
                    Reject
                  </button>
                </template>
                <span v-else class="text-[10px] text-slate-400 italic">Resolved</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Submit Modal -->
    <CorrectionRequestModal
      v-if="showCreateModal"
      @close="showCreateModal = false"
      @success="fetchCorrections"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { Plus as PlusIcon, CheckSquare as CheckSquareIcon } from 'lucide-vue-next'

dayjs.extend(utc)

const { hasPermission, isSuperAdmin, isHR } = useAuth()
const { prompt, confirm, alert } = useDialog()
const toast = useToast()
const corrections = ref<any[]>([])
const loading = ref(false)
const showCreateModal = ref(false)

const canApprove = computed(() => hasPermission('APPROVE_ATTENDANCE_CORRECTIONS') || isSuperAdmin.value || isHR.value)

const formatTime = (iso?: string | null) => {
  if (!iso) return '-'
  return dayjs.utc(iso).format('HH:mm')
}

const fetchCorrections = async () => {
  loading.value = true
  try {
    const data = await $fetch<{ corrections: any[] }>('/api/attendance/corrections')
    corrections.value = data.corrections || []
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message || 'Failed to fetch corrections')
  } finally {
    loading.value = false
  }
}

const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
  const isApprove = status === 'APPROVED'
  const comments = await prompt({
    title: isApprove ? 'Approve Correction Request' : 'Reject Correction Request',
    message: `You are about to mark this attendance adjustment as ${status}. You can optionally enter reviewer comments below.`,
    placeholder: 'Reviewer comments (optional)...',
    confirmText: isApprove ? 'Approve Request' : 'Reject Request',
    cancelText: 'Cancel',
    type: isApprove ? 'success' : 'danger'
  })

  if (comments === null) return // cancelled by user

  try {
    await $fetch(`/api/attendance/corrections/${id}/review`, {
      method: 'PUT',
      body: { status, reviewComments: comments }
    })
    toast.success(`Correction request ${status.toLowerCase()} successfully.`)
    fetchCorrections()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

onMounted(() => {
  fetchCorrections()
})
</script>
