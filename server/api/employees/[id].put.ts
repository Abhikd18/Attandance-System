import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'
import { UpdateEmployeeSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'CREATE_EDIT_EMPLOYEES')
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Employee ID required' })
  }

  const validation = UpdateEmployeeSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const existing = await prisma.employee.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  }

  const data = validation.data
  const updateData: any = {}

  if (data.firstName !== undefined) updateData.firstName = data.firstName
  if (data.lastName !== undefined) updateData.lastName = data.lastName
  if (data.phone !== undefined) updateData.phone = data.phone
  if (data.workLocation !== undefined) updateData.workLocation = data.workLocation
  if (data.departmentId !== undefined) updateData.departmentId = data.departmentId
  if (data.teamId !== undefined) updateData.teamId = data.teamId
  if (data.managerId !== undefined) updateData.managerId = data.managerId
  if (data.workScheduleId !== undefined) updateData.workScheduleId = data.workScheduleId
  if (data.attendancePolicyId !== undefined) updateData.attendancePolicyId = data.attendancePolicyId
  if (data.employmentStatus !== undefined) updateData.employmentStatus = data.employmentStatus

  const updated = await prisma.employee.update({
    where: { id },
    data: updateData,
    include: {
      department: true,
      designation: true,
      systemRole: true
    }
  })

  // If status changed, sync to user active flag
  if (data.employmentStatus) {
    const isActive = data.employmentStatus === 'ACTIVE'
    await prisma.user.update({
      where: { id: existing.userId },
      data: { isActive }
    })
  }

  await logAudit({
    userId: authUser.id,
    action: 'EMPLOYEE_UPDATED',
    entityType: 'Employee',
    entityId: id,
    details: updateData
  })

  return {
    success: true,
    message: 'Employee updated successfully.',
    employee: updated
  }
})
