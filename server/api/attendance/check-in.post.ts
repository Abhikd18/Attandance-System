import { defineEventHandler, readBody, createError } from 'h3'
import { requireAuth } from '../../utils/auth'
import { processCheckIn } from '../../services/attendance.service'
import { AttendanceCheckInSchema } from '../../utils/validators'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Authenticated user is not linked to an employee profile.'
    })
  }

  const body = await readBody(event).catch(() => ({}))
  const validation = AttendanceCheckInSchema.safeParse(body)

  const ipAddress = event.node.req.socket.remoteAddress || undefined
  const result = await processCheckIn(
    authUser.employee.id,
    ipAddress,
    validation.success ? validation.data.notes : undefined
  )

  return {
    success: true,
    message: 'Check-in recorded successfully.',
    ...result
  }
})
