<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <div class="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
          <ShieldCheckIcon class="w-4 h-4" />
          <span>Super Admin Exclusive</span>
        </div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight mt-1">
          Organizational Hierarchy & Promotion Governance
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Promote, demote, transfer, and adjust designations, rank levels, and system permissions with immutable auditing.
        </p>
      </div>
    </div>

    <!-- Employee Hierarchy Table -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <div class="p-6 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
        <h3 class="text-base font-bold text-slate-800 dark:text-white">Active Personnel Hierarchy</h3>
        <input
          v-model="search"
          type="text"
          placeholder="Filter personnel..."
          class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs w-56"
        />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th class="px-6 py-4">Employee</th>
              <th class="px-6 py-4">Designation & Level</th>
              <th class="px-6 py-4">Department</th>
              <th class="px-6 py-4">Reporting Manager</th>
              <th class="px-6 py-4">System Role</th>
              <th class="px-6 py-4">Status</th>
              <th class="px-6 py-4 text-right">Super Admin Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr
              v-for="emp in filteredEmployees"
              :key="emp.id"
              class="hover:bg-slate-50/50 dark:hover:bg-slate-700/30"
            >
              <td class="px-6 py-4">
                <div class="font-bold text-slate-800 dark:text-white">{{ emp.fullName }}</div>
                <div class="text-[10px] text-slate-400 font-mono">{{ emp.employeeId }}</div>
              </td>
              <td class="px-6 py-4">
                <div class="font-semibold text-purple-700 dark:text-purple-300">{{ emp.designation }}</div>
                <div class="text-[10px] text-slate-400 font-mono">Rank Level {{ emp.designationLevel }}</div>
              </td>
              <td class="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">
                {{ emp.department }}
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-400">
                {{ emp.manager }}
              </td>
              <td class="px-6 py-4">
                <span class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                  {{ emp.role }}
                </span>
              </td>
              <td class="px-6 py-4">
                <StatusBadge :status="emp.employmentStatus" />
              </td>
              <td class="px-6 py-4 text-right">
                <button
                  @click="openPromotion(emp)"
                  class="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 transition-all shadow-sm"
                >
                  Promote / Demote
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Promotion / Demotion Modal -->
    <PromotionDemotionModal
      v-if="selectedEmployee"
      :employee="selectedEmployee"
      @close="selectedEmployee = null"
      @success="fetchEmployees"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ShieldCheck as ShieldCheckIcon } from 'lucide-vue-next'

const employees = ref<any[]>([])
const search = ref('')
const selectedEmployee = ref<any>(null)

const filteredEmployees = computed(() => {
  if (!search.value) return employees.value
  const q = search.value.toLowerCase()
  return employees.value.filter(
    (e: any) =>
      e.fullName.toLowerCase().includes(q) ||
      e.employeeId.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q) ||
      e.designation.toLowerCase().includes(q)
  )
})

const openPromotion = (emp: any) => {
  selectedEmployee.value = emp
}

const fetchEmployees = async () => {
  try {
    const data = await $fetch<{ employees: any[] }>('/api/employees')
    employees.value = data.employees || []
  } catch (e) {
    console.error(e)
  }
}

onMounted(() => {
  fetchEmployees()
})
</script>
