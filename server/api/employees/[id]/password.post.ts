import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../../utils/db'
import { requireAnyPermission, hashPassword } from '../../../utils/auth'
import { logAudit } from '../../../services/audit.service'
import { z } from 'zod'

const AdminResetPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  requireFirstLoginChange: z.boolean().default(false)
})

export default defineEventHandler(async (event) => {
  // Allow Super Admin or anyone with MANAGE_EMPLOYEES permission
  const authUser = await requireAnyPermission(event, ['MANAGE_EMPLOYEES', 'SUPERADMIN_PROMOTION_DEMOTION'])
  const employeeId = event.context.params?.id
  const body = await readBody(event)

  if (!employeeId) {
    throw createError({ statusCode: 400, statusMessage: 'Employee ID is required.' })
  }

  const validation = AdminResetPasswordSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { password, requireFirstLoginChange } = validation.data

  // Find the target employee and their user account
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: {
      user: true,
      systemRole: true
    }
  })

  if (!employee || !employee.user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Employee or associated user account not found.'
    })
  }

  // Prevent non-super-admins from changing another Super Admin's password
  if (employee.systemRole?.name === 'SUPER_ADMIN' && authUser.role.name !== 'SUPER_ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Only a Super Admin can reset the password of another Super Admin account.'
    })
  }

  const newHash = await hashPassword(password)

  await prisma.user.update({
    where: { id: employee.user.id },
    data: {
      passwordHash: newHash,
      isFirstLogin: requireFirstLoginChange
    }
  })

  await logAudit({
    userId: authUser.id,
    action: 'ADMIN_RESET_USER_PASSWORD',
    entityType: 'User',
    entityId: employee.user.id,
    details: {
      targetEmployeeId: employee.id,
      targetEmail: employee.email,
      targetEmployeeName: `${employee.firstName} ${employee.lastName}`,
      requireFirstLoginChange
    }
  })

  return {
    success: true,
    message: `Password for ${employee.firstName} ${employee.lastName} has been updated successfully.`
  }
})
