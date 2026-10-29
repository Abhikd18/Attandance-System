import { defineEventHandler, createError } from 'h3'
import prisma from '../../../utils/db'
import { requireAuth } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const id = event.context.params?.id

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Attendance Day ID is required' })
  }

  const attendanceDay = await prisma.attendanceDay.findUnique({
    where: { id },
    include: {
      employee: {
        include: {
          department: true,
          designation: true,
          systemRole: true
        }
      },
      policyVersion: true,
      workSessions: {
        orderBy: { sessionNumber: 'asc' }
      },
      breakSessions: {
        include: {
          events: { orderBy: { timestamp: 'asc' } }
        },
        orderBy: { startTime: 'asc' }
      },
      corrections: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!attendanceDay) {
    throw createError({ statusCode: 404, statusMessage: 'Attendance record not found' })
  }

  // Permission check: if employee, can only see own attendance; managers can see team; HR/Admin see all
  const isSelf = authUser.employee?.id === attendanceDay.employeeId
  const canViewAll = authUser.role.permissions.includes('VIEW_ATTENDANCE') || authUser.role.permissions.includes('VIEW_MONTHLY_REPORTS') || authUser.role.name === 'SUPER_ADMIN'
  const isManagerOfEmployee = authUser.employee?.id === attendanceDay.employee.managerId

  if (!isSelf && !canViewAll && !isManagerOfEmployee) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden: You do not have permission to inspect this employee’s attendance details.'
    })
  }

  // Also fetch related audit logs for this attendance day
  const auditHistory = await prisma.auditLog.findMany({
    where: {
      entityType: { in: ['AttendanceDay', 'BreakSession', 'AttendanceCorrection'] },
      entityId: { in: [attendanceDay.id, ...attendanceDay.breakSessions.map(b => b.id)] }
    },
    orderBy: { timestamp: 'desc' }
  })

  return {
    attendanceDay,
    auditHistory
  }
})
