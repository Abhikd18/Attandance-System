import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  const leaveTypes = await prisma.leaveType.findMany({
    where: { isActive: true }
  })

  const canManageLeaves = authUser.role.permissions.includes('MANAGE_HOLIDAYS_LEAVE') || authUser.role.name === 'SUPER_ADMIN'

  let where: any = {}
  if (!canManageLeaves && authUser.employee?.id) {
    where = { employeeId: authUser.employee.id }
  }

  const leaveRequests = await prisma.leaveRequest.findMany({
    where,
    include: {
      leaveType: true,
      employee: {
        include: { department: true, designation: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return {
    leaveTypes,
    leaveRequests
  }
})
