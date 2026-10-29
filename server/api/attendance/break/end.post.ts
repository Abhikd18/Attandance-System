import { defineEventHandler, readBody, createError } from 'h3'
import { requireAuth } from '../../../utils/auth'
import { endBreak } from '../../../services/break.service'
import { BreakActionSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Authenticated user is not linked to an employee profile.'
    })
  }

  const body = await readBody(event)
  const validation = BreakActionSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const result = await endBreak(
    authUser.employee.id,
    validation.data.breakSessionId,
    validation.data.notes
  )

  return {
    success: true,
    message: 'Break ended and duration calculated.',
    ...result
  }
})
