import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'
import { AttendanceCorrectionSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee profile required' })
  }

  const body = await readBody(event)
  const validation = AttendanceCorrectionSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { date, requestedCheckIn, requestedCheckOut, reason } = validation.data

  // Find existing attendance day if any
  const existingDay = await prisma.attendanceDay.findUnique({
    where: {
      employeeId_date: {
        employeeId: authUser.employee.id,
        date
      }
    }
  })

  const reqCheckInDate = requestedCheckIn ? new Date(requestedCheckIn) : null
  const reqCheckOutDate = requestedCheckOut ? new Date(requestedCheckOut) : null

  const correctionRequest = await prisma.attendanceCorrectionRequest.create({
    data: {
      employeeId: authUser.employee.id,
      attendanceDayId: existingDay?.id || null,
      date,
      requestedCheckIn: reqCheckInDate,
      requestedCheckOut: reqCheckOutDate,
      originalCheckIn: existingDay?.firstCheckInTime || null,
      originalCheckOut: existingDay?.lastCheckOutTime || null,
      reason,
      status: 'PENDING'
    }
  })

  await logAudit({
    userId: authUser.id,
    action: 'ATTENDANCE_CORRECTION_REQUESTED',
    entityType: 'AttendanceCorrectionRequest',
    entityId: correctionRequest.id,
    details: { date, reason }
  })

  return {
    success: true,
    message: 'Correction request submitted for approval.',
    correctionRequest
  }
})
