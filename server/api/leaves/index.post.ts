import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'
import { LeaveRequestSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  if (!authUser.employee?.id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee profile required' })
  }

  const body = await readBody(event)
  const validation = LeaveRequestSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const data = validation.data

  const leaveRequest = await prisma.leaveRequest.create({
    data: {
      employeeId: authUser.employee.id,
      leaveTypeId: data.leaveTypeId,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      totalDays: data.totalDays,
      isHalfDay: data.isHalfDay,
      halfDayType: data.halfDayType || null,
      reason: data.reason,
      status: 'PENDING'
    },
    include: { leaveType: true }
  })

  await logAudit({
    userId: authUser.id,
    action: 'LEAVE_REQUESTED',
    entityType: 'LeaveRequest',
    entityId: leaveRequest.id,
    details: {
      leaveType: leaveRequest.leaveType.name,
      totalDays: data.totalDays,
      reason: data.reason
    }
  })

  return {
    success: true,
    message: 'Leave request submitted successfully.',
    leaveRequest
  }
})
