<template>
  <div class="space-y-8 max-w-6xl mx-auto pb-12">
    <!-- Header Page Banner -->
    <div class="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl border border-slate-700/80 shadow-xl p-6 sm:p-8 text-white relative overflow-hidden">
      <div class="absolute -right-12 -bottom-12 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div class="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div class="flex items-center space-x-5">
          <!-- Avatar with change hint -->
          <div class="relative group">
            <div class="w-20 h-20 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 p-0.5 shadow-lg">
              <div class="w-full h-full rounded-[14px] bg-slate-900 overflow-hidden flex items-center justify-center font-bold text-2xl text-white">
                <img v-if="profileForm.avatarUrl" :src="profileForm.avatarUrl" class="w-full h-full object-cover" />
                <span v-else>{{ profileForm.firstName?.[0] || 'U' }}{{ profileForm.lastName?.[0] || '' }}</span>
              </div>
            </div>
            <button
              @click="activeTab = 'profile'"
              class="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-md transition-all active:scale-95"
              title="Change Avatar"
            >
              <CameraIcon class="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-2xl font-black tracking-tight">
                {{ profileForm.firstName || user?.employee?.firstName || 'My' }} {{ profileForm.lastName || user?.employee?.lastName || 'Profile' }}
              </h1>
              <span class="px-2.5 py-0.5 text-[11px] font-bold rounded-lg uppercase tracking-wide bg-brand-500/20 text-brand-300 border border-brand-500/30">
                {{ userRole?.displayName || 'Employee' }}
              </span>
              <span
                v-if="profileData?.employee?.employmentStatus"
                class="px-2.5 py-0.5 text-[11px] font-bold rounded-lg uppercase tracking-wide bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
              >
                {{ profileData.employee.employmentStatus }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-2 font-mono">
              <span class="flex items-center space-x-1.5">
                <MailIcon class="w-3.5 h-3.5 text-slate-400" />
                <span>{{ profileData?.email || user?.email }}</span>
              </span>
              <span v-if="profileData?.employee?.employeeId" class="flex items-center space-x-1.5">
                <BadgeCheckIcon class="w-3.5 h-3.5 text-brand-400" />
                <span>{{ profileData.employee.employeeId }}</span>
              </span>
              <span v-if="profileData?.employee?.workLocation" class="flex items-center space-x-1.5">
                <MapPinIcon class="w-3.5 h-3.5 text-slate-400" />
                <span>{{ profileData.employee.workLocation }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Super Admin Quick Action -->
        <div v-if="isSuperAdmin" class="flex items-center space-x-3">
          <NuxtLink
            to="/employees"
            class="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md transition-all shadow-sm"
          >
            <UsersIcon class="w-4 h-4 text-brand-400" />
            <span>Manage Employee Directory</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
      <button
        @click="activeTab = 'profile'"
        :class="[
          'flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all',
          activeTab === 'profile'
            ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        ]"
      >
        <UserIcon class="w-4 h-4" />
        <span>Personal Details</span>
      </button>

      <button
        @click="activeTab = 'security'"
        :class="[
          'flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all',
          activeTab === 'security'
            ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        ]"
      >
        <KeyRoundIcon class="w-4 h-4" />
        <span>Security & Password</span>
      </button>

      <button
        @click="activeTab = 'permissions'"
        :class="[
          'flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all',
          activeTab === 'permissions'
            ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        ]"
      >
        <ShieldCheckIcon class="w-4 h-4" />
        <span>Role & Permissions</span>
      </button>
    </div>

    <!-- TAB 1: Personal Details Form -->
    <div v-show="activeTab === 'profile'" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 lg:p-8 shadow-sm space-y-6">
        <div>
          <h2 class="text-base font-bold text-slate-800 dark:text-white">Profile Information</h2>
          <p class="text-xs text-slate-400 mt-0.5">Update your personal contact information and work location.</p>
        </div>

        <!-- Success/Error Banner -->
        <div v-if="profileSuccess" class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircleIcon class="w-4 h-4 shrink-0" />
          <span>{{ profileSuccess }}</span>
        </div>

        <div v-if="profileError" class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircleIcon class="w-4 h-4 shrink-0" />
          <span>{{ profileError }}</span>
        </div>

        <form @submit.prevent="handleUpdateProfile" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">First Name</label>
              <input
                v-model="profileForm.firstName"
                type="text"
                required
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Last Name</label>
              <input
                v-model="profileForm.lastName"
                type="text"
                required
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <input
                :value="profileData?.email || user?.email"
                type="email"
                disabled
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
              <p class="text-[10px] text-slate-400 mt-1">To change your primary email, contact IT or HR administration.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Phone Number</label>
              <input
                v-model="profileForm.phone"
                type="text"
                placeholder="+1 (555) 000-0000"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Work Location</label>
            <select
              v-model="profileForm.workLocation"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            >
              <option value="HQ Office">HQ Office - Main Campus</option>
              <option value="Remote">Fully Remote</option>
              <option value="Hybrid (HQ)">Hybrid (HQ Office)</option>
              <option value="Tech Hub">Tech Hub - Engineering Annex</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Avatar Image URL</label>
            <div class="flex items-center space-x-2">
              <input
                v-model="profileForm.avatarUrl"
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
              <button
                type="button"
                @click="profileForm.avatarUrl = ''"
                class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                title="Clear Avatar"
              >
                Clear
              </button>
            </div>
            <!-- Preset Quick Avatars -->
            <div class="flex items-center space-x-2 mt-2">
              <span class="text-[10px] text-slate-400">Presets:</span>
              <button
                v-for="(preset, idx) in presetAvatars"
                :key="idx"
                type="button"
                @click="profileForm.avatarUrl = preset"
                class="w-6 h-6 rounded-full overflow-hidden ring-1 ring-slate-300 dark:ring-slate-700 hover:scale-110 transition-transform"
              >
                <img :src="preset" class="w-full h-full object-cover" />
              </button>
            </div>
          </div>

          <div class="pt-4 flex justify-end">
            <button
              type="submit"
              :disabled="savingProfile"
              class="flex items-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
            >
              <span v-if="savingProfile" class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <SaveIcon v-else class="w-4 h-4" />
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Right Column: Employee Badge Card -->
      <div class="space-y-6">
        <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-sm space-y-4">
          <h3 class="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">Employment Details</h3>

          <div class="space-y-3 divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">Employee ID</span>
              <span class="font-mono font-bold text-slate-800 dark:text-slate-200">{{ profileData?.employee?.employeeId || 'EMP-N/A' }}</span>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">Department</span>
              <span class="font-semibold text-slate-800 dark:text-slate-200">{{ profileData?.employee?.department?.name || 'General' }}</span>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">Designation</span>
              <span class="font-semibold text-slate-800 dark:text-slate-200">{{ profileData?.employee?.designation?.title || 'Staff' }}</span>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">System Role</span>
              <span class="font-bold text-brand-600 dark:text-brand-400">{{ userRole?.displayName || 'Employee' }}</span>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">Joining Date</span>
              <span class="text-slate-700 dark:text-slate-300">{{ formatDate(profileData?.employee?.joiningDate) }}</span>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span class="text-slate-400">Timezone</span>
              <span class="text-slate-700 dark:text-slate-300 font-mono">{{ profileData?.employee?.timezone || 'UTC' }}</span>
            </div>
          </div>
        </div>

        <!-- Super Admin Badge -->
        <div v-if="isSuperAdmin" class="bg-gradient-to-br from-indigo-950 to-slate-900 rounded-3xl border border-indigo-500/30 p-6 text-white shadow-md">
          <div class="flex items-center space-x-3 mb-2">
            <ShieldAlertIcon class="w-5 h-5 text-indigo-400" />
            <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-300">Super Admin Privileges</h4>
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">
            As a Super Administrator, you have full privileges to reset any user's password, modify employee details, manage roles, and review audit trails.
          </p>
          <NuxtLink
            to="/employees"
            class="mt-4 inline-flex items-center space-x-2 text-xs font-bold text-brand-300 hover:text-white"
          >
            <span>Open Employee Directory</span>
            <ArrowRightIcon class="w-3.5 h-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- TAB 2: Change Password / Security -->
    <div v-show="activeTab === 'security'" class="max-w-2xl bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 lg:p-8 shadow-sm space-y-6">
      <div>
        <h2 class="text-base font-bold text-slate-800 dark:text-white">Security & Password</h2>
        <p class="text-xs text-slate-400 mt-0.5">Ensure your account uses a secure password with uppercase, numbers, and symbols.</p>
      </div>

      <!-- Password Success / Error Banner -->
      <div v-if="passwordSuccess" class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center space-x-2">
        <CheckCircleIcon class="w-4 h-4 shrink-0" />
        <span>{{ passwordSuccess }}</span>
      </div>

      <div v-if="passwordError" class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
        <AlertCircleIcon class="w-4 h-4 shrink-0" />
        <span>{{ passwordError }}</span>
      </div>

      <form @submit.prevent="handleChangePassword" class="space-y-4">
        <!-- Current Password -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Current Password</label>
          <div class="relative">
            <input
              v-model="passwordForm.currentPassword"
              :type="showCurrentPassword ? 'text' : 'password'"
              required
              placeholder="Enter current password"
              class="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <button
              type="button"
              @click="showCurrentPassword = !showCurrentPassword"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <EyeOffIcon v-if="showCurrentPassword" class="w-4 h-4" />
              <EyeIcon v-else class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- New Password -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">New Password</label>
            <button
              type="button"
              @click="generatePassword"
              class="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center space-x-1"
            >
              <SparklesIcon class="w-3 h-3" />
              <span>Generate Strong Password</span>
            </button>
          </div>
          <div class="relative">
            <input
              v-model="passwordForm.newPassword"
              :type="showNewPassword ? 'text' : 'password'"
              required
              minlength="8"
              placeholder="Minimum 8 characters"
              class="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <button
              type="button"
              @click="showNewPassword = !showNewPassword"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <EyeOffIcon v-if="showNewPassword" class="w-4 h-4" />
              <EyeIcon v-else class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Confirm New Password -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label>
          <input
            v-model="passwordForm.confirmPassword"
            :type="showNewPassword ? 'text' : 'password'"
            required
            placeholder="Re-enter new password"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
        </div>

        <div class="pt-4 flex justify-end">
          <button
            type="submit"
            :disabled="savingPassword"
            class="flex items-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
          >
            <span v-if="savingPassword" class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <LockIcon v-else class="w-4 h-4" />
            <span>Update Password</span>
          </button>
        </div>
      </form>
    </div>

    <!-- TAB 3: Role & Permissions -->
    <div v-show="activeTab === 'permissions'" class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 lg:p-8 shadow-sm space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold text-slate-800 dark:text-white">Role & Permissions Overview</h2>
          <p class="text-xs text-slate-400 mt-0.5">Assigned security permissions and functional privileges.</p>
        </div>
        <span class="px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300 border border-brand-500/30">
          {{ userRole?.displayName || 'Employee' }}
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="perm in displayedPermissions"
          :key="perm"
          class="p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex items-center space-x-3"
        >
          <div class="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs">
            <CheckIcon class="w-4 h-4" />
          </div>
          <div class="truncate">
            <div class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{{ formatPermissionName(perm) }}</div>
            <div class="text-[10px] text-slate-400 font-mono">{{ perm }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import {
  User as UserIcon,
  Camera as CameraIcon,
  Mail as MailIcon,
  MapPin as MapPinIcon,
  BadgeCheck as BadgeCheckIcon,
  Users as UsersIcon,
  KeyRound as KeyRoundIcon,
  ShieldCheck as ShieldCheckIcon,
  ShieldAlert as ShieldAlertIcon,
  CheckCircle as CheckCircleIcon,
  AlertCircle as AlertCircleIcon,
  Save as SaveIcon,
  Lock as LockIcon,
  Sparkles as SparklesIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Check as CheckIcon,
  ArrowRight as ArrowRightIcon
} from 'lucide-vue-next'

const { user, isSuperAdmin, fetchUser } = useAuth()

const activeTab = ref<'profile' | 'security' | 'permissions'>('profile')

// Preset avatars for quick choice
const presetAvatars = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256'
]

// Profile Form State
const profileData = ref<any>(null)
const profileForm = reactive({
  firstName: user.value?.employee?.firstName || '',
  lastName: user.value?.employee?.lastName || '',
  phone: user.value?.employee?.phone || '',
  workLocation: user.value?.employee?.workLocation || 'HQ Office',
  avatarUrl: user.value?.employee?.avatarUrl || ''
})

watch(() => user.value, (u) => {
  if (u && !profileForm.firstName) {
    profileForm.firstName = u.employee?.firstName || ''
    profileForm.lastName = u.employee?.lastName || ''
    profileForm.avatarUrl = u.employee?.avatarUrl || ''
    profileForm.workLocation = u.employee?.workLocation || 'HQ Office'
    profileForm.phone = u.employee?.phone || ''
  }
}, { immediate: true })

const savingProfile = ref(false)
const profileSuccess = ref('')
const profileError = ref('')

// Password Form State
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const savingPassword = ref(false)
const passwordSuccess = ref('')
const passwordError = ref('')

const userRole = computed(() => profileData.value?.role || user.value?.role)

const displayedPermissions = computed(() => {
  const perms = profileData.value?.role?.permissions || user.value?.role?.permissions || []
  if (perms && perms.length > 0) return perms
  if (isSuperAdmin.value) {
    return [
      'SUPER_ADMIN_FULL_ACCESS',
      'MANAGE_EMPLOYEES',
      'MANAGE_ROLES',
      'VIEW_AUDIT_LOGS',
      'APPROVE_CORRECTIONS',
      'APPROVE_LEAVES',
      'VIEW_MONTHLY_REPORTS',
      'EXPORT_REPORTS'
    ]
  }
  return ['VIEW_OWN_ATTENDANCE', 'REQUEST_CORRECTIONS', 'REQUEST_LEAVES']
})

const formatPermissionName = (perm: any) => {
  if (!perm || typeof perm !== 'string') return ''
  return perm
    .split('_')
    .map((w: string) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ')
}

const formatDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return 'N/A'
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return dateStr
  }
}

// Fetch Profile
const loadProfile = async () => {
  try {
    const res = await $fetch<{ success: boolean; user: any }>('/api/profile')
    if (res && res.user) {
      profileData.value = res.user
      profileForm.firstName = res.user.employee?.firstName || ''
      profileForm.lastName = res.user.employee?.lastName || ''
      profileForm.phone = res.user.employee?.phone || ''
      profileForm.workLocation = res.user.employee?.workLocation || 'HQ Office'
      profileForm.avatarUrl = res.user.employee?.avatarUrl || ''
    }
  } catch (err: any) {
    // Fallback to session user
    if (user.value) {
      profileForm.firstName = user.value.employee?.firstName || ''
      profileForm.lastName = user.value.employee?.lastName || ''
      profileForm.avatarUrl = user.value.employee?.avatarUrl || ''
    }
  }
}

onMounted(() => {
  loadProfile()
})

// Handle Profile Update
const handleUpdateProfile = async () => {
  profileSuccess.value = ''
  profileError.value = ''
  savingProfile.value = true

  try {
    const res = await $fetch<{ success: boolean; message: string; profile: any }>('/api/profile', {
      method: 'PUT',
      body: {
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        phone: profileForm.phone,
        workLocation: profileForm.workLocation,
        avatarUrl: profileForm.avatarUrl
      }
    })

    profileSuccess.value = res.message || 'Profile updated successfully!'
    await fetchUser() // Refresh auth session so header & sidebar update
    await loadProfile()
  } catch (err: any) {
    profileError.value = err.data?.statusMessage || err.message || 'Failed to update profile.'
  } finally {
    savingProfile.value = false
  }
}

// Generate strong password
const generatePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*'
  let pwd = ''
  for (let i = 0; i < 12; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  passwordForm.newPassword = pwd
  passwordForm.confirmPassword = pwd
  showNewPassword.value = true
}

// Handle Password Change
const handleChangePassword = async () => {
  passwordSuccess.value = ''
  passwordError.value = ''

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = 'New password and confirmation do not match.'
    return
  }

  if (passwordForm.newPassword.length < 8) {
    passwordError.value = 'Password must be at least 8 characters long.'
    return
  }

  savingPassword.value = true
  try {
    const res = await $fetch<{ success: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }
    })

    passwordSuccess.value = res.message || 'Password has been updated successfully.'
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
  } catch (err: any) {
    passwordError.value = err.data?.statusMessage || err.message || 'Failed to update password.'
  } finally {
    savingPassword.value = false
  }
}
</script>
