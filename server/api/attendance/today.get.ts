import { defineEventHandler, createError } from 'h3'
import { requireAuth } from '../../utils/auth'
import { getTodayState } from '../../services/attendance.service'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Authenticated user is not linked to an employee profile.'
    })
  }

  const todayState = await getTodayState(authUser.employee.id)
  return todayState
})
