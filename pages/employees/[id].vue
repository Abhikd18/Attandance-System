<template>
  <div v-if="loading" class="py-20 text-center text-xs text-slate-400">
    Loading employee profile...
  </div>

  <div v-else-if="!employee" class="py-20 text-center text-xs text-slate-400">
    Employee not found
  </div>

  <div v-else class="space-y-8">
    <!-- Header with Employee Avatar & Super Admin Action -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 lg:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
      <div class="flex items-center space-x-5">
        <div class="w-16 h-16 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xl border border-brand-500/20 overflow-hidden shadow-sm">
          <img v-if="employee.avatarUrl" :src="employee.avatarUrl" class="w-full h-full object-cover" />
          <span v-else>{{ employee.firstName[0] }}{{ employee.lastName[0] }}</span>
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h1 class="text-xl font-extrabold text-slate-800 dark:text-white">
              {{ employee.firstName }} {{ employee.lastName }}
            </h1>
            <StatusBadge :status="employee.employmentStatus" />
          </div>
          <div class="text-xs text-slate-400 font-mono mt-1">
            {{ employee.employeeId }} • {{ employee.designation?.title || 'Staff' }} (Level {{ employee.designation?.level || 1 }})
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          v-if="hasPermission('CREATE_EDIT_EMPLOYEES')"
          @click="showEditModal = true"
          class="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 border border-brand-500/20 shadow-sm transition-all"
        >
          <PencilIcon class="w-4 h-4" />
          <span>Edit Details</span>
        </button>

        <button
          v-if="hasPermission('CREATE_EDIT_EMPLOYEES') || isSuperAdmin"
          @click="showPasswordModal = true"
          class="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs text-amber-600 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-500/20 shadow-sm transition-all"
        >
          <KeyIcon class="w-4 h-4" />
          <span>Reset Password</span>
        </button>

        <button
          v-if="hasPermission('CREATE_EDIT_EMPLOYEES') && employee.employmentStatus !== 'ACTIVE'"
          @click="handleToggleStatus('ACTIVE')"
          class="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all"
        >
          <CheckCircleIcon class="w-4 h-4" />
          <span>Activate Account</span>
        </button>
        <button
          v-if="hasPermission('CREATE_EDIT_EMPLOYEES') && employee.employmentStatus === 'ACTIVE'"
          @click="handleToggleStatus('INACTIVE')"
          class="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs text-rose-600 border border-rose-200 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all"
        >
          <XCircleIcon class="w-4 h-4" />
          <span>Deactivate Account</span>
        </button>
        <button
          v-if="isSuperAdmin"
          @click="showPromoModal = true"
          class="flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold text-xs text-white bg-purple-600 hover:bg-purple-700 shadow-sm transition-all"
        >
          <SparklesIcon class="w-4 h-4" />
          <span>Promote / Demote</span>
        </button>
      </div>
    </div>

    <!-- 2 Column Details: Organizational Info & Assignment Settings -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left: Employment Details -->
      <div class="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 space-y-6">
        <h3 class="text-sm font-bold text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-700">
          Employment & Hierarchy Details
        </h3>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-5 text-xs">
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Email Address</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ employee.email }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Phone Number</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ employee.phone || 'Not configured' }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Work Location</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ employee.workLocation }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Department</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ employee.department?.name || 'Unassigned' }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Designation</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ employee.designation?.title || 'Staff' }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Organizational Level</span>
            <div class="font-semibold text-purple-600 font-mono mt-0.5">Level {{ employee.designation?.level || 1 }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Reporting Manager</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
              {{ employee.manager ? `${employee.manager.firstName} ${employee.manager.lastName}` : 'Direct Executive Report' }}
            </div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">System Role</span>
            <div class="font-semibold text-brand-600 font-mono mt-0.5">{{ employee.systemRole.displayName }}</div>
          </div>
          <div>
            <span class="text-slate-400 text-[10px] uppercase font-bold">Joining Date</span>
            <div class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{{ formatDate(employee.joiningDate) }}</div>
          </div>
        </div>

        <!-- Direct Reports -->
        <div v-if="employee.directReports?.length" class="pt-4 border-t border-slate-100 dark:border-slate-700">
          <h4 class="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">Direct Reports ({{ employee.directReports.length }})</h4>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div
              v-for="dr in employee.directReports"
              :key="dr.id"
              class="p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700 text-xs bg-slate-50 dark:bg-slate-900/40"
            >
              <div class="font-bold text-slate-800 dark:text-white">{{ dr.firstName }} {{ dr.lastName }}</div>
              <div class="text-[10px] text-slate-400 font-mono">{{ dr.employeeId }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Work Schedule & Attendance Policy -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 space-y-4">
        <h3 class="text-sm font-bold text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-700">
          Attendance Policy & Schedule
        </h3>

        <div class="space-y-3 text-xs">
          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50">
            <div class="text-[10px] uppercase font-bold text-slate-400">Assigned Schedule</div>
            <div class="font-bold text-slate-800 dark:text-white mt-0.5">{{ employee.workSchedule?.name || 'Standard 9:30 - 18:30' }}</div>
            <div class="text-[11px] text-slate-400 mt-1">Expected: {{ employee.workSchedule?.expectedCheckIn || '09:30' }} - {{ employee.workSchedule?.expectedCheckOut || '18:30' }}</div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50">
            <div class="text-[10px] uppercase font-bold text-slate-400">Assigned Attendance Policy</div>
            <div class="font-bold text-slate-800 dark:text-white mt-0.5">{{ employee.attendancePolicy?.name || 'Default Corporate Policy' }}</div>
            <div class="text-[11px] text-slate-400 mt-1">Version v{{ employee.attendancePolicy?.currentVersion || 1 }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Complete Promotion & Demotion History Timeline (Section 18) -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 lg:p-8">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Promotion & Organizational History</h3>
          <p class="text-xs text-slate-400">Immutable record of title promotions, rank demotions, role changes, and transfers</p>
        </div>
        <span class="text-xs font-mono text-slate-400">{{ employee.promotionHistory?.length || 0 }} events logged</span>
      </div>

      <div v-if="!employee.promotionHistory?.length" class="py-8 text-center text-xs text-slate-400 italic">
        No promotions or demotions have been recorded for this employee yet.
      </div>

      <div v-else class="space-y-4 pt-2">
        <div
          v-for="item in employee.promotionHistory"
          :key="item.id"
          class="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 space-y-2 text-xs"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-2">
              <span
                :class="[
                  'px-2.5 py-0.5 rounded text-[10px] font-bold uppercase',
                  item.changeType === 'PROMOTION' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' :
                  item.changeType === 'DEMOTION' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' :
                  'bg-brand-100 text-brand-700'
                ]"
              >
                {{ item.changeType }}
              </span>
              <span class="text-slate-400 font-mono text-[11px]">Effective: {{ formatDate(item.effectiveDate) }}</span>
            </div>
            <span class="text-[10px] text-slate-400 font-mono">Recorded: {{ formatDateTime(item.createdAt) }}</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <span class="text-slate-400 text-[10px] uppercase font-bold">Designation</span>
              <div class="text-slate-700 dark:text-slate-300 font-medium">
                {{ item.previousDesignation }} → <strong class="text-purple-600">{{ item.newDesignation }}</strong> (L{{ item.newLevel }})
              </div>
            </div>
            <div>
              <span class="text-slate-400 text-[10px] uppercase font-bold">Department</span>
              <div class="text-slate-700 dark:text-slate-300 font-medium">
                {{ item.previousDepartment }} → <strong>{{ item.newDepartment }}</strong>
              </div>
            </div>
            <div>
              <span class="text-slate-400 text-[10px] uppercase font-bold">System Role</span>
              <div class="text-slate-700 dark:text-slate-300 font-medium">
                {{ item.previousRole }} → <strong>{{ item.newRole }}</strong>
              </div>
            </div>
          </div>

          <div class="pt-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/40 dark:border-slate-800">
            <strong>Reason:</strong> {{ item.reason }}
          </div>
        </div>
      </div>
    </div>

    <!-- Promotion / Demotion Modal -->
    <PromotionDemotionModal
      v-if="showPromoModal"
      :employee="{
        id: employee.id,
        employeeId: employee.employeeId,
        fullName: `${employee.firstName} ${employee.lastName}`,
        designation: employee.designation?.title,
        department: employee.department?.name,
        role: employee.systemRole.displayName,
        employmentStatus: employee.employmentStatus
      }"
      @close="showPromoModal = false"
      @success="fetchEmployee"
    />

    <!-- Edit Employee Details Modal -->
    <EditEmployeeModal
      v-if="showEditModal"
      :employee="employee"
      @close="showEditModal = false"
      @success="fetchEmployee"
    />

    <!-- Reset Password Modal -->
    <ResetPasswordModal
      v-if="showPasswordModal"
      :employee="{
        id: employee.id,
        employeeId: employee.employeeId,
        fullName: `${employee.firstName} ${employee.lastName}`,
        email: employee.email
      }"
      @close="showPasswordModal = false"
      @success="fetchEmployee"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import {
  Sparkles as SparklesIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  Pencil as PencilIcon,
  Key as KeyIcon
} from 'lucide-vue-next'

dayjs.extend(utc)

const route = useRoute()
const { isSuperAdmin, hasPermission } = useAuth()
const { confirm, alert, prompt } = useDialog()
const toast = useToast()

const employee = ref<any>(null)
const loading = ref(false)
const showPromoModal = ref(false)
const showEditModal = ref(false)
const showPasswordModal = ref(false)

const handleToggleStatus = async (targetStatus: 'ACTIVE' | 'INACTIVE') => {
  if (!employee.value) return
  const isActivating = targetStatus === 'ACTIVE'
  const confirmed = await confirm({
    title: isActivating
      ? `Reactivate Employee: ${employee.value.firstName} ${employee.value.lastName}`
      : `Deactivate Employee: ${employee.value.firstName} ${employee.value.lastName}`,
    message: isActivating
      ? `Are you sure you want to reactivate ${employee.value.firstName} ${employee.value.lastName} (${employee.value.employeeId})? This will restore their system login access and set status to ACTIVE.`
      : `Are you sure you want to deactivate ${employee.value.firstName} ${employee.value.lastName} (${employee.value.employeeId})? This will revoke active sessions and block system login access.`,
    confirmText: isActivating ? 'Activate Account' : 'Deactivate Account',
    cancelText: 'Cancel',
    type: isActivating ? 'success' : 'danger'
  })
  if (!confirmed) return

  try {
    if (isActivating) {
      await $fetch(`/api/employees/${employee.value.id}`, {
        method: 'PUT',
        body: { employmentStatus: 'ACTIVE' }
      })
      toast.success(`Employee ${employee.value.firstName} ${employee.value.lastName} has been reactivated.`)
    } else {
      await $fetch(`/api/employees/${employee.value.id}`, {
        method: 'DELETE'
      })
      toast.success(`Employee ${employee.value.firstName} ${employee.value.lastName} deactivated.`)
    }
    fetchEmployee()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message || 'Operation failed')
  }
}

const formatDate = (iso: string) => {
  if (!iso) return '-'
  return dayjs(iso).format('MMM DD, YYYY')
}

const formatDateTime = (iso: string) => {
  if (!iso) return '-'
  return dayjs(iso).format('MMM DD, YYYY HH:mm')
}

const fetchEmployee = async () => {
  loading.value = true
  try {
    const data = await $fetch<{ employee: any }>(`/api/employees/${route.params.id}`)
    employee.value = data.employee
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchEmployee()
})
</script>
