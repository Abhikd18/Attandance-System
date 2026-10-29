<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Leaves & Company Holidays</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Submit time-off requests, manage balances, and view global company holidays.</p>
      </div>

      <button
        @click="showRequestModal = true"
        class="flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
      >
        <PlusIcon class="w-4 h-4" />
        <span>Request Leave</span>
      </button>
    </div>

    <!-- 2 Columns: Requests List on Left, Holidays on Right -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Leave Requests Table -->
      <div class="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Leave Requests & Approvals</h3>
        </div>

        <div v-if="loading" class="py-12 text-center text-xs text-slate-400">Loading leave requests...</div>
        <div v-else-if="leaveRequests.length === 0" class="py-12 text-center text-xs text-slate-400 italic">No leave requests found.</div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
              <tr>
                <th class="px-5 py-3.5">Employee</th>
                <th class="px-5 py-3.5">Leave Type</th>
                <th class="px-5 py-3.5">Date Range</th>
                <th class="px-5 py-3.5">Days</th>
                <th class="px-5 py-3.5">Status</th>
                <th v-if="canManageLeaves" class="px-5 py-3.5 text-right">Review</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr v-for="l in leaveRequests" :key="l.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/30">
                <td class="px-5 py-3.5">
                  <div class="font-bold text-slate-800 dark:text-white">{{ l.employee.firstName }} {{ l.employee.lastName }}</div>
                  <div class="text-[10px] text-slate-400 font-mono">{{ l.employee.employeeId }}</div>
                </td>
                <td class="px-5 py-3.5 font-semibold text-indigo-600 dark:text-indigo-400">
                  {{ l.leaveType.name }}
                </td>
                <td class="px-5 py-3.5 font-mono text-slate-700 dark:text-slate-300">
                  {{ formatDate(l.startDate) }} - {{ formatDate(l.endDate) }}
                </td>
                <td class="px-5 py-3.5 font-mono font-bold text-slate-700 dark:text-slate-200">
                  {{ l.totalDays }} d
                </td>
                <td class="px-5 py-3.5">
                  <StatusBadge :status="l.status" />
                </td>
                <td v-if="canManageLeaves" class="px-5 py-3.5 text-right space-x-1.5">
                  <template v-if="l.status === 'PENDING'">
                    <button
                      @click="handleReview(l.id, 'APPROVED')"
                      class="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
                    >
                      Approve
                    </button>
                    <button
                      @click="handleReview(l.id, 'REJECTED')"
                      class="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200"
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

      <!-- Company Holidays Card -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 space-y-4">
        <h3 class="text-sm font-bold text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-700">
          Official Company Holidays
        </h3>

        <div class="space-y-3">
          <div
            v-for="h in holidays"
            :key="h.id"
            class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs"
          >
            <div>
              <div class="font-bold text-slate-800 dark:text-white">{{ h.name }}</div>
              <div class="text-[10px] text-slate-400 mt-0.5">{{ h.description || 'Global Holiday' }}</div>
            </div>
            <div class="text-right font-mono font-semibold text-teal-600 dark:text-teal-400">
              {{ h.date }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Request Leave Modal -->
    <div v-if="showRequestModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Submit Leave Request</h3>
          <button @click="showRequestModal = false" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
            <XIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmitLeave" class="p-6 space-y-4 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Leave Type *</label>
            <select v-model="form.leaveTypeId" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option v-for="t in leaveTypes" :key="t.id" :value="t.id">{{ t.name }} ({{ t.daysAllowed }} days/yr)</option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
              <input v-model="form.startDate" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
              <input v-model="form.endDate" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
          </div>

          <div class="flex items-center space-x-3">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.isHalfDay" class="rounded text-brand-600" />
              <span class="font-semibold text-slate-700 dark:text-slate-300">Half Day Request</span>
            </label>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
            <textarea v-model="form.reason" rows="3" required placeholder="Explain reason for leave..." class="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"></textarea>
          </div>

          <div class="pt-2 flex justify-end space-x-3">
            <button type="button" @click="showRequestModal = false" class="px-4 py-2 font-semibold text-slate-600 rounded-xl">Cancel</button>
            <button type="submit" class="px-5 py-2.5 font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm">Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { Plus as PlusIcon, X as XIcon } from 'lucide-vue-next'

const { hasPermission, isSuperAdmin } = useAuth()

const leaveTypes = ref<any[]>([])
const leaveRequests = ref<any[]>([])
const holidays = ref<any[]>([])
const loading = ref(false)
const showRequestModal = ref(false)

const canManageLeaves = computed(() => hasPermission('MANAGE_HOLIDAYS_LEAVE') || isSuperAdmin.value)

const form = ref({
  leaveTypeId: '',
  startDate: dayjs().format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD'),
  totalDays: 1.0,
  isHalfDay: false,
  reason: ''
})

const formatDate = (iso: string) => {
  if (!iso) return '-'
  return dayjs(iso).format('MMM DD, YYYY')
}

const fetchLeaves = async () => {
  loading.value = true
  try {
    const [leavesRes, holidaysRes] = await Promise.all([
      $fetch<{ leaveTypes: any[]; leaveRequests: any[] }>('/api/leaves'),
      $fetch<{ holidays: any[] }>('/api/holidays')
    ])
    leaveTypes.value = leavesRes.leaveTypes || []
    leaveRequests.value = leavesRes.leaveRequests || []
    holidays.value = holidaysRes.holidays || []
    if (leaveTypes.value.length > 0 && !form.value.leaveTypeId) {
      form.value.leaveTypeId = leaveTypes.value[0].id
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const { prompt, confirm, alert } = useDialog()
const toast = useToast()

const handleSubmitLeave = async () => {
  try {
    await $fetch('/api/leaves', {
      method: 'POST',
      body: form.value
    })
    toast.success('Leave request submitted successfully.')
    showRequestModal.value = false
    fetchLeaves()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
  const isApprove = status === 'APPROVED'
  const comments = await prompt({
    title: isApprove ? 'Approve Leave Request' : 'Reject Leave Request',
    message: `You are about to mark this leave request as ${status}. You can optionally enter reviewer comments below.`,
    placeholder: 'Reviewer notes (optional)...',
    confirmText: isApprove ? 'Approve Leave' : 'Reject Leave',
    cancelText: 'Cancel',
    type: isApprove ? 'success' : 'danger'
  })

  if (comments === null) return // cancelled by user

  try {
    await $fetch(`/api/leaves/${id}/review`, {
      method: 'PUT',
      body: { status, reviewerComments: comments }
    })
    toast.success(`Leave request ${status.toLowerCase()} successfully.`)
    fetchLeaves()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

onMounted(() => {
  fetchLeaves()
})
</script>
