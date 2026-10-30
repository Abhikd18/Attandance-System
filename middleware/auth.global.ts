export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()

  // If user state is empty, attempt to hydrate from session
  if (!user.value) {
    await fetchUser()
  }

  // If already logged in and visiting login or signup page, redirect to home
  if (to.path === '/auth/login' || to.path === '/auth/signup') {
    if (user.value) {
      if (user.value.isFirstLogin) {
        return navigateTo('/auth/change-password')
      }
      return navigateTo('/')
    }
    return
  }

  // If still unauthenticated, redirect to login
  if (!user.value) {
    return navigateTo('/auth/login')
  }

  // Enforce first login password change
  if (user.value.isFirstLogin && to.path !== '/auth/change-password') {
    return navigateTo('/auth/change-password')
  }

  // Protect Super Admin routes
  if (to.path.startsWith('/superadmin') && user.value.role.name !== 'SUPER_ADMIN') {
    return navigateTo('/')
  }
})
