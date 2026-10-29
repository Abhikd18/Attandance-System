import { defineEventHandler, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const id = event.context.params?.id

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee ID required' })
  }

  // Permission check: employee can view themselves; otherwise require MANAGE_EMPLOYEES or manager relationship
  const isSelf = authUser.employee?.id === id
  const hasManagePermission = authUser.role.permissions.includes('MANAGE_EMPLOYEES') || authUser.role.name === 'SUPER_ADMIN'

  if (!isSelf && !hasManagePermission) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Insufficient permissions to view this employee.' })
  }

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      department: true,
      team: true,
      designation: true,
      systemRole: true,
      manager: true,
      directReports: true,
      workSchedule: true,
      attendancePolicy: {
        include: { versions: { orderBy: { version: 'desc' } } }
      },
      promotionHistory: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!employee) {
    throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  }

  return {
    employee
  }
})
