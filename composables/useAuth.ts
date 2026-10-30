import { computed } from 'vue'

export interface UserRole {
  id: string
  name: string
  displayName: string
  permissions: string[]
}

export interface EmployeeInfo {
  id: string
  employeeId: string
  firstName: string
  lastName: string
  fullName: string
  department?: string | null
  designation?: string | null
  avatarUrl?: string | null
  phone?: string | null
  workLocation?: string | null
  employmentStatus: string
}

export interface UserSessionState {
  id: string
  email: string
  isFirstLogin: boolean
  role: UserRole
  employee: EmployeeInfo | null
}

export const useAuth = () => {
  const user = useState<UserSessionState | null>('auth_user', () => null)
  const loading = useState<boolean>('auth_loading', () => false)

  const isAuthenticated = computed(() => !!user.value)
  const isSuperAdmin = computed(() => user.value?.role.name === 'SUPER_ADMIN')
  const isAdmin = computed(() => user.value?.role.name === 'ADMIN' || user.value?.role.name === 'SUPER_ADMIN')
  const isHR = computed(() => user.value?.role.name === 'HR_MANAGER' || user.value?.role.name === 'ADMIN' || user.value?.role.name === 'SUPER_ADMIN')
  const isManager = computed(() => user.value?.role.name === 'TEAM_MANAGER' || isHR.value)

  const hasPermission = (permissionCode: string): boolean => {
    if (!user.value) return false
    if (user.value.role.name === 'SUPER_ADMIN') return true
    return user.value.role.permissions.includes(permissionCode)
  }

  const fetchUser = async () => {
    try {
      loading.value = true
      const reqFetch = useRequestFetch()
      const headers = useRequestHeaders(['cookie'])
      const data = await reqFetch<{ user: UserSessionState }>('/api/auth/me', { headers })
      if (data && data.user) {
        user.value = data.user
      } else {
        user.value = null
      }
    } catch {
      user.value = null
    } finally {
      loading.value = false
    }
  }

  const login = async (email: string, password: string) => {
    loading.value = true
    try {
      const response = await $fetch<{ success: boolean; user: UserSessionState }>('/api/auth/login', {
        method: 'POST',
        body: { email, password }
      })
      user.value = response.user
      return response
    } finally {
      loading.value = false
    }
  }

  const signup = async (data: { firstName: string; lastName: string; email: string; password: string }) => {
    loading.value = true
    try {
      const response = await $fetch<{ success: boolean; user: UserSessionState }>('/api/auth/signup', {
        method: 'POST',
        body: data
      })
      user.value = response.user
      return response
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    loading.value = true
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
      user.value = null
      await navigateTo('/auth/login')
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    loading,
    isAuthenticated,
    isSuperAdmin,
    isAdmin,
    isHR,
    isManager,
    hasPermission,
    fetchUser,
    login,
    signup,
    logout
  }
}

