import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'
import { z } from 'zod'

const UpdateProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').trim(),
  lastName: z.string().min(1, 'Last name is required').trim(),
  phone: z.string().optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
  workLocation: z.string().optional()
})

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const body = await readBody(event)

  const validation = UpdateProfileSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { firstName, lastName, phone, avatarUrl, workLocation } = validation.data

  let employee = await prisma.employee.findUnique({
    where: { userId: authUser.id }
  })

  if (!employee) {
    // If user doesn't have employee record yet, find role and create
    let role = await prisma.role.findFirst({
      where: { name: authUser.role?.name || 'EMPLOYEE' }
    })
    if (!role) {
      role = await prisma.role.findFirst()
    }
    const dept = await prisma.department.findFirst()
    const desig = await prisma.designation.findFirst()

    employee = await prisma.employee.create({
      data: {
        userId: authUser.id,
        employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName,
        lastName,
        email: authUser.email,
        phone: phone || null,
        avatarUrl: avatarUrl || null,
        workLocation: workLocation || 'HQ Office',
        departmentId: dept?.id || null,
        designationId: desig?.id || null,
        systemRoleId: role?.id || '',
        employmentStatus: 'ACTIVE',
        joiningDate: new Date()
      }
    })
  } else {
    employee = await prisma.employee.update({
      where: { id: employee.id },
      data: {
        firstName,
        lastName,
        phone: phone || null,
        avatarUrl: avatarUrl || null,
        workLocation: workLocation || employee.workLocation
      }
    })
  }

  await logAudit({
    userId: authUser.id,
    action: 'USER_PROFILE_UPDATED',
    entityType: 'User',
    entityId: authUser.id,
    details: { firstName, lastName, phone, avatarUrl }
  })

  return {
    success: true,
    message: 'Profile updated successfully.',
    profile: {
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      fullName: `${employee.firstName} ${employee.lastName}`,
      phone: employee.phone,
      avatarUrl: employee.avatarUrl,
      workLocation: employee.workLocation
    }
  }
})
