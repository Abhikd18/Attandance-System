import { defineEventHandler, readBody, createError } from 'h3'
import { requireAuth } from '../../../utils/auth'
import { startBreak } from '../../../services/break.service'
import { StartBreakSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Authenticated user is not linked to an employee profile.'
    })
  }

  const body = await readBody(event).catch(() => ({}))
  const validation = StartBreakSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const result = await startBreak(
    authUser.employee.id,
    validation.data.breakType,
    validation.data.notes
  )

  return {
    success: true,
    message: `${validation.data.breakType} break started.`,
    ...result
  }
})
