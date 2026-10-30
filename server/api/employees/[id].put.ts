import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAnyPermission, hashPassword } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'
import { z } from 'zod'

const UpdateEmployeeExtendedSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
  workLocation: z.string().optional(),
  departmentId: z.string().optional().nullable(),
  teamId: z.string().optional().nullable(),
  designationId: z.string().optional().nullable(),
  systemRoleId: z.string().optional().nullable(),
  managerId: z.string().optional().nullable(),
  workScheduleId: z.string().optional().nullable(),
  attendancePolicyId: z.string().optional().nullable(),
  employmentStatus: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'RESIGNED', 'SUSPENDED']).optional(),
  password: z.string().min(6).optional()
})

export default defineEventHandler(async (event) => {
  const authUser = await requireAnyPermission(event, ['CREATE_EDIT_EMPLOYEES', 'MANAGE_EMPLOYEES'])
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee ID is required.' })
  }

  const validation = UpdateEmployeeExtendedSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const existing = await prisma.employee.findUnique({
    where: { id },
    include: { user: true, systemRole: true }
  })

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Employee not found.' })
  }

  const data = validation.data
  const updateData: any = {}

  if (data.firstName !== undefined) updateData.firstName = data.firstName.trim()
  if (data.lastName !== undefined) updateData.lastName = data.lastName.trim()
  if (data.phone !== undefined) updateData.phone = data.phone?.trim() || null
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl?.trim() || null
  if (data.workLocation !== undefined) updateData.workLocation = data.workLocation.trim()
  if (data.departmentId !== undefined) updateData.departmentId = data.departmentId || null
  if (data.teamId !== undefined) updateData.teamId = data.teamId || null
  if (data.designationId !== undefined) updateData.designationId = data.designationId || null
  if (data.managerId !== undefined) updateData.managerId = data.managerId || null
  if (data.workScheduleId !== undefined) updateData.workScheduleId = data.workScheduleId || null
  if (data.attendancePolicyId !== undefined) updateData.attendancePolicyId = data.attendancePolicyId || null
  if (data.employmentStatus !== undefined) updateData.employmentStatus = data.employmentStatus

  // System role change check
  if (data.systemRoleId && data.systemRoleId !== existing.systemRoleId) {
    // Only Super Admin or users with MANAGE_ROLES can change system roles
    const canChangeRole = authUser.role.name === 'SUPER_ADMIN' || authUser.role.permissions.includes('MANAGE_ROLES')
    if (!canChangeRole) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Permission denied: Only Super Admin can change employee system roles.'
      })
    }
    updateData.systemRoleId = data.systemRoleId
  }

  // Email update check (sync with User and check duplicate)
  if (data.email && data.email.toLowerCase().trim() !== existing.email.toLowerCase()) {
    const newEmail = data.email.toLowerCase().trim()
    const duplicate = await prisma.user.findFirst({
      where: {
        email: { equals: newEmail, mode: 'insensitive' },
        NOT: { id: existing.userId }
      }
    })
    if (duplicate) {
      throw createError({
        statusCode: 409,
        statusMessage: `The email address "${newEmail}" is already used by another account.`
      })
    }
    updateData.email = newEmail
  }

  // Update employee record
  const updated = await prisma.employee.update({
    where: { id },
    data: updateData,
    include: {
      department: true,
      designation: true,
      systemRole: true
    }
  })

  // Synchronize User table updates (Email, Status, and optional Password)
  const userUpdates: any = {}
  if (updateData.email) {
    userUpdates.email = updateData.email
  }
  if (data.employmentStatus) {
    userUpdates.isActive = data.employmentStatus === 'ACTIVE'
  }
  if (data.password) {
    userUpdates.passwordHash = await hashPassword(data.password)
    userUpdates.isFirstLogin = false
  }

  if (Object.keys(userUpdates).length > 0) {
    await prisma.user.update({
      where: { id: existing.userId },
      data: userUpdates
    })
  }

  await logAudit({
    userId: authUser.id,
    action: 'EMPLOYEE_UPDATED',
    entityType: 'Employee',
    entityId: id,
    details: {
      ...updateData,
      passwordReset: !!data.password
    }
  })

  return {
    success: true,
    message: 'Employee details updated successfully.',
    employee: updated
  }
})
