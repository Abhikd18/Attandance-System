import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  const canApprove = authUser.role.permissions.includes('APPROVE_ATTENDANCE_CORRECTIONS') || authUser.role.name === 'SUPER_ADMIN'
  const isManager = authUser.role.name === 'TEAM_MANAGER'

  let where: any = {}

  if (canApprove && !isManager) {
    // HR/Admin: see all corrections
    where = {}
  } else if (isManager && authUser.employee?.id) {
    // Manager: see their team's corrections + their own
    where = {
      OR: [
        { employee: { managerId: authUser.employee.id } },
        { employeeId: authUser.employee.id }
      ]
    }
  } else if (authUser.employee?.id) {
    // Regular employee: see only own corrections
    where = { employeeId: authUser.employee.id }
  }

  const corrections = await prisma.attendanceCorrectionRequest.findMany({
    where,
    include: {
      employee: {
        include: { department: true, designation: true }
      },
      attendanceDay: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return {
    corrections
  }
})
