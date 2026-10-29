import { defineEventHandler, createError } from 'h3'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'CREATE_EDIT_EMPLOYEES')
  const id = event.context.params?.id

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee ID required' })
  }

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: { systemRole: true }
  })

  if (!employee) {
    throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  }

  // Prevent deactivation of the last Super Admin
  if (employee.systemRole.name === 'SUPER_ADMIN') {
    const activeSuperAdmins = await prisma.employee.count({
      where: { systemRole: { name: 'SUPER_ADMIN' }, employmentStatus: 'ACTIVE' }
    })
    if (activeSuperAdmins <= 1) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Integrity Guard: Cannot deactivate the last remaining active Super Admin.'
      })
    }
  }

  // Soft deactivate employee and user
  await prisma.$transaction([
    prisma.employee.update({
      where: { id },
      data: { employmentStatus: 'INACTIVE' }
    }),
    prisma.user.update({
      where: { id: employee.userId },
      data: { isActive: false }
    }),
    prisma.userSession.deleteMany({
      where: { userId: employee.userId }
    })
  ])

  await logAudit({
    userId: authUser.id,
    action: 'EMPLOYEE_DEACTIVATED',
    entityType: 'Employee',
    entityId: id,
    details: { employeeId: employee.employeeId, email: employee.email }
  })

  return {
    success: true,
    message: `Employee ${employee.employeeId} has been deactivated.`
  }
})
