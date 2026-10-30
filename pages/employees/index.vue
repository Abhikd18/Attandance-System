<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Employee Directory</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage personnel, user accounts, roles, and departmental assignments.</p>
      </div>

      <button
        v-if="hasPermission('CREATE_EDIT_EMPLOYEES')"
        @click="showAddModal = true"
        class="flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
      >
        <UserPlusIcon class="w-4 h-4" />
        <span>Add Employee</span>
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center space-x-3">
        <!-- Search -->
        <div class="relative">
          <input
            v-model="search"
            @input="debounceSearch"
            type="text"
            placeholder="Search by name, email, or EMP ID..."
            class="pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 w-64"
          />
          <SearchIcon class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <!-- Department Filter -->
        <select
          v-model="departmentId"
          @change="fetchEmployees"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
        >
          <option value="">All Departments</option>
          <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>

        <!-- Status Filter -->
        <select
          v-model="statusFilter"
          @change="fetchEmployees"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="ON_LEAVE">On Leave</option>
        </select>
      </div>

      <div class="text-xs text-slate-400">
        Total: <strong class="text-slate-700 dark:text-slate-200">{{ employees.length }}</strong> employees
      </div>
    </div>

    <!-- Employees Table Card -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <div v-if="loading" class="py-16 text-center text-xs text-slate-400">
        Loading directory...
      </div>

      <div v-else-if="employees.length === 0" class="py-16 text-center">
        <UsersIcon class="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <h4 class="text-sm font-bold text-slate-700 dark:text-slate-300">No employees match criteria</h4>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th class="px-6 py-4">Employee</th>
              <th class="px-6 py-4">Department & Team</th>
              <th class="px-6 py-4">Designation</th>
              <th class="px-6 py-4">System Role</th>
              <th class="px-6 py-4">Status</th>
              <th class="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="emp in employees" :key="emp.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/30">
              <td class="px-6 py-4">
                <div class="flex items-center space-x-3">
                  <div class="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 overflow-hidden">
                    <img v-if="emp.avatarUrl" :src="emp.avatarUrl" class="w-full h-full object-cover" />
                    <span v-else>{{ emp.firstName[0] }}{{ emp.lastName[0] }}</span>
                  </div>
                  <div>
                    <div class="font-bold text-slate-800 dark:text-white">{{ emp.fullName }}</div>
                    <div class="text-[10px] text-slate-400 font-mono">{{ emp.employeeId }} • {{ emp.email }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="font-semibold text-slate-700 dark:text-slate-300">{{ emp.department }}</div>
                <div class="text-[10px] text-slate-400">{{ emp.team }}</div>
              </td>
              <td class="px-6 py-4">
                <div class="font-medium text-slate-700 dark:text-slate-300">{{ emp.designation }}</div>
                <div class="text-[10px] text-slate-400">Level {{ emp.designationLevel }}</div>
              </td>
              <td class="px-6 py-4">
                <span class="px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {{ emp.role }}
                </span>
              </td>
              <td class="px-6 py-4">
                <StatusBadge :status="emp.employmentStatus" />
              </td>
              <td class="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                <NuxtLink
                  :to="`/employees/${emp.id}`"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 transition-colors"
                  title="View complete 360 profile"
                >
                  View 360
                </NuxtLink>
                <button
                  v-if="hasPermission('CREATE_EDIT_EMPLOYEES')"
                  @click="openEditModal(emp)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 transition-colors"
                  title="Edit profile & details"
                >
                  <PencilIcon class="w-3.5 h-3.5 inline mr-1" />
                  <span>Edit</span>
                </button>
                <button
                  v-if="hasPermission('CREATE_EDIT_EMPLOYEES') || isSuperAdmin"
                  @click="openPasswordModal(emp)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 transition-colors"
                  title="Reset employee password"
                >
                  <KeyIcon class="w-3.5 h-3.5 inline mr-1" />
                  <span>Password</span>
                </button>
                <button
                  v-if="hasPermission('CREATE_EDIT_EMPLOYEES') && emp.employmentStatus === 'ACTIVE'"
                  @click="handleDeactivate(emp)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Deactivate account"
                >
                  Deactivate
                </button>
                <button
                  v-if="hasPermission('CREATE_EDIT_EMPLOYEES') && emp.employmentStatus !== 'ACTIVE'"
                  @click="handleActivate(emp)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                  title="Reactivate account"
                >
                  Activate
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add Employee Modal -->
    <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Add New Employee Account</h3>
          <button @click="showAddModal = false" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
            <XIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleAddEmployee" class="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">First Name *</label>
              <input v-model="newEmp.firstName" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Last Name *</label>
              <input v-model="newEmp.lastName" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
              <input v-model="newEmp.email" type="email" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
              <input v-model="newEmp.phone" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <select v-model="newEmp.departmentId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200">
                <option :value="null">None</option>
                <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Designation</label>
              <select v-model="newEmp.designationId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200">
                <option :value="null">None</option>
                <option v-for="des in designations" :key="des.id" :value="des.id">{{ des.title }} (L{{ des.level }})</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">System Role *</label>
              <select v-model="newEmp.systemRoleId" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200">
                <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.displayName }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reporting Manager</label>
              <select v-model="newEmp.managerId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200">
                <option :value="null">None</option>
                <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.fullName }} ({{ e.employeeId }})</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Temporary Password (Default: Welcome@2026)</label>
            <input v-model="newEmp.temporaryPassword" placeholder="Welcome@2026" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
            <p class="text-[10px] text-slate-400 mt-1">Employee will be required to change password on first login.</p>
          </div>

          <div v-if="addError" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">
            {{ addError }}
          </div>

          <div class="pt-2 flex items-center justify-end space-x-3">
            <button type="button" @click="showAddModal = false" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
            <button type="submit" :disabled="addLoading" class="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm disabled:opacity-50">
              {{ addLoading ? 'Creating...' : 'Create Employee Account' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Employee Modal -->
    <EditEmployeeModal
      v-if="selectedEmpForEdit"
      :employee="selectedEmpForEdit"
      @close="selectedEmpForEdit = null"
      @success="fetchEmployees"
    />

    <!-- Reset Password Modal -->
    <ResetPasswordModal
      v-if="selectedEmpForPassword"
      :employee="selectedEmpForPassword"
      @close="selectedEmpForPassword = null"
      @success="fetchEmployees"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  UserPlus as UserPlusIcon,
  Search as SearchIcon,
  Users as UsersIcon,
  X as XIcon,
  Key as KeyIcon,
  Pencil as PencilIcon
} from 'lucide-vue-next'

const { hasPermission, isSuperAdmin } = useAuth()
const { confirm, alert, prompt } = useDialog()
const toast = useToast()

const selectedEmpForEdit = ref<any>(null)
const selectedEmpForPassword = ref<any>(null)

const openEditModal = (emp: any) => {
  selectedEmpForEdit.value = emp
}

const openPasswordModal = (emp: any) => {
  selectedEmpForPassword.value = {
    id: emp.id,
    employeeId: emp.employeeId,
    fullName: emp.fullName,
    email: emp.email
  }
}

const employees = ref<any[]>([])
const departments = ref<any[]>([])
const designations = ref<any[]>([])
const roles = ref<any[]>([])

const search = ref('')
const departmentId = ref('')
const statusFilter = ref('')
const loading = ref(false)

const showAddModal = ref(false)
const addLoading = ref(false)
const addError = ref('')

const newEmp = ref({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  departmentId: null,
  designationId: null,
  systemRoleId: '',
  managerId: null,
  temporaryPassword: ''
})

let searchTimeout: any = null
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchEmployees, 300)
}

const fetchEmployees = async () => {
  loading.value = true
  try {
    const data = await $fetch<{ employees: any[] }>('/api/employees', {
      params: {
        search: search.value || undefined,
        departmentId: departmentId.value || undefined,
        status: statusFilter.value || undefined
      }
    })
    employees.value = data.employees || []
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const handleAddEmployee = async () => {
  addLoading.value = true
  addError.value = ''

  try {
    const res = await $fetch<{ message: string }>('/api/employees', {
      method: 'POST',
      body: newEmp.value
    })
    toast.success(res.message || 'Employee created successfully.')
    showAddModal.value = false
    fetchEmployees()
  } catch (err: any) {
    addError.value = err.data?.statusMessage || err.message || 'Creation failed'
  } finally {
    addLoading.value = false
  }
}

const handleDeactivate = async (emp: any) => {
  const confirmed = await confirm({
    title: `Deactivate Employee: ${emp.fullName}`,
    message: `Are you sure you want to deactivate ${emp.fullName} (${emp.employeeId})? This will suspend their system login access while preserving their historical attendance records.`,
    confirmText: 'Deactivate Account',
    cancelText: 'Cancel',
    type: 'danger'
  })
  if (!confirmed) return

  try {
    await $fetch(`/api/employees/${emp.id}`, { method: 'DELETE' })
    toast.success(`Employee ${emp.fullName} deactivated.`)
    fetchEmployees()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

const handleActivate = async (emp: any) => {
  const confirmed = await confirm({
    title: `Reactivate Employee: ${emp.fullName}`,
    message: `Are you sure you want to reactivate ${emp.fullName} (${emp.employeeId})? This will restore their system login access and mark their status as ACTIVE.`,
    confirmText: 'Activate Account',
    cancelText: 'Cancel',
    type: 'success'
  })
  if (!confirmed) return

  try {
    await $fetch(`/api/employees/${emp.id}`, {
      method: 'PUT',
      body: { employmentStatus: 'ACTIVE' }
    })
    toast.success(`Employee ${emp.fullName} has been reactivated.`)
    fetchEmployees()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message || 'Failed to activate employee')
  }
}

onMounted(async () => {
  try {
    const [deptRes, desigRes, roleRes] = await Promise.all([
      $fetch<{ departments: any[] }>('/api/departments'),
      $fetch<{ designations: any[] }>('/api/designations'),
      $fetch<{ roles: any[] }>('/api/roles')
    ])
    departments.value = deptRes.departments || []
    designations.value = desigRes.designations || []
    roles.value = roleRes.roles || []
    if (roles.value.length > 0) {
      const empRole = roles.value.find((r: any) => r.name === 'EMPLOYEE')
      newEmp.value.systemRoleId = empRole ? empRole.id : roles.value[0].id
    }
  } catch (e) {
    console.error(e)
  }
  fetchEmployees()
})
</script>
