import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requirePermission, hashPassword } from '../../utils/auth'
import { CreateEmployeeSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'CREATE_EDIT_EMPLOYEES')
  const body = await readBody(event)

  const validation = CreateEmployeeSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const data = validation.data

  // Check email uniqueness
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase().trim() }
  })
  if (existingUser) {
    throw createError({
      statusCode: 400,
      statusMessage: 'An employee account with this email address already exists.'
    })
  }

  // Auto-generate next Employee ID (EMP-XXXX)
  const lastEmployee = await prisma.employee.findFirst({
    orderBy: { createdAt: 'desc' }
  })
  let nextNumber = 1001
  if (lastEmployee && lastEmployee.employeeId.startsWith('EMP-')) {
    const parsed = parseInt(lastEmployee.employeeId.replace('EMP-', ''), 10)
    if (!isNaN(parsed)) {
      nextNumber = parsed + 1
    }
  }
  const employeeId = `EMP-${nextNumber}`

  // Default temporary password if none provided
  const tempPassword = data.temporaryPassword || 'Welcome@2026'
  const passwordHash = await hashPassword(tempPassword)

  // Default schedule and policy if not provided
  let defaultPolicyId = data.attendancePolicyId
  if (!defaultPolicyId) {
    const defPolicy = await prisma.attendancePolicy.findFirst({ where: { isDefault: true } })
    defaultPolicyId = defPolicy?.id || null
  }

  let defaultScheduleId = data.workScheduleId
  if (!defaultScheduleId) {
    const defSchedule = await prisma.workSchedule.findFirst({ where: { isDefault: true } })
    defaultScheduleId = defSchedule?.id || null
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create User
    const user = await tx.user.create({
      data: {
        email: data.email.toLowerCase().trim(),
        passwordHash,
        isFirstLogin: true,
        isActive: true
      }
    })

    // 2. Create Employee
    const employee = await tx.employee.create({
      data: {
        employeeId,
        userId: user.id,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.toLowerCase().trim(),
        phone: data.phone || null,
        departmentId: data.departmentId || null,
        teamId: data.teamId || null,
        designationId: data.designationId || null,
        systemRoleId: data.systemRoleId,
        managerId: data.managerId || null,
        joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
        workLocation: data.workLocation || 'HQ Office',
        workScheduleId: defaultScheduleId,
        attendancePolicyId: defaultPolicyId,
        employmentStatus: 'ACTIVE'
      },
      include: {
        department: true,
        designation: true,
        systemRole: true
      }
    })

    return { user, employee }
  })

  await logAudit({
    userId: authUser.id,
    action: 'EMPLOYEE_CREATED',
    entityType: 'Employee',
    entityId: result.employee.id,
    details: {
      employeeId,
      name: `${result.employee.firstName} ${result.employee.lastName}`,
      email: result.employee.email,
      role: result.employee.systemRole.displayName
    }
  })

  return {
    success: true,
    message: `Employee account created with ID ${employeeId}. Temporary password: ${tempPassword}`,
    employee: result.employee
  }
})
