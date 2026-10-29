import { defineEventHandler, readBody, createError } from 'h3'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import prisma from '../../../utils/db'
import { requirePermission } from '../../../utils/auth'
import { logAudit, sendNotification } from '../../../services/audit.service'

dayjs.extend(utc)

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'MANAGE_HOLIDAYS_LEAVE')
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Leave ID required' })
  }

  const status = body?.status === 'APPROVED' ? 'APPROVED' : 'REJECTED'
  const reviewerComments = body?.reviewerComments || null

  const leave = await prisma.leaveRequest.findUnique({
    where: { id },
    include: {
      employee: true,
      leaveType: true
    }
  })

  if (!leave) {
    throw createError({ statusCode: 404, statusMessage: 'Leave request not found' })
  }

  const now = new Date()

  const updatedLeave = await prisma.leaveRequest.update({
    where: { id },
    data: {
      status,
      reviewerId: authUser.id,
      reviewedAt: now,
      reviewerComments
    }
  })

  // If approved, mark AttendanceDays as ON_LEAVE so they are never marked absent
  if (status === 'APPROVED') {
    let cur = dayjs.utc(leave.startDate)
    const end = dayjs.utc(leave.endDate)

    while (cur.isBefore(end) || cur.isSame(end, 'day')) {
      const dateStr = cur.format('YYYY-MM-DD')
      const dayOfWeek = cur.day()

      // Skip weekend days
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        await prisma.attendanceDay.upsert({
          where: {
            employeeId_date: {
              employeeId: leave.employeeId,
              date: dateStr
            }
          },
          update: {
            status: 'ON_LEAVE',
            notes: `Approved ${leave.leaveType.name}`
          },
          create: {
            employeeId: leave.employeeId,
            date: dateStr,
            status: 'ON_LEAVE',
            notes: `Approved ${leave.leaveType.name}`,
            scheduledMinutes: 480,
            netWorkMinutes: 0
          }
        })
      }
      cur = cur.add(1, 'day')
    }
  }

  await logAudit({
    userId: authUser.id,
    action: `LEAVE_${status}`,
    entityType: 'LeaveRequest',
    entityId: id,
    details: { employeeId: leave.employeeId, status, comments: reviewerComments }
  })

  await sendNotification(
    leave.employee.userId,
    `Leave Request ${status}`,
    `Your leave request for ${dayjs(leave.startDate).format('MMM DD, YYYY')} to ${dayjs(leave.endDate).format('MMM DD, YYYY')} was ${status.toLowerCase()}. ${reviewerComments ? 'Note: ' + reviewerComments : ''}`,
    status === 'APPROVED' ? 'SUCCESS' : 'ALERT'
  )

  return {
    success: true,
    message: `Leave request has been ${status.toLowerCase()}.`,
    leave: updatedLeave
  }
})
