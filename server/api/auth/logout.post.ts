import { defineEventHandler } from 'h3'
import { clearAuthCookie, getAuthenticatedUser } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const user = await getAuthenticatedUser(event)

  if (user) {
    await logAudit({
      userId: user.id,
      action: 'AUTH_LOGOUT',
      entityType: 'User',
      entityId: user.id
    })
  }

  clearAuthCookie(event)

  return {
    success: true,
    message: 'Logged out successfully'
  }
})
