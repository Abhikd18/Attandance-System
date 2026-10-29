import { createError } from 'h3'
import prisma from '../utils/db'
import { logAudit, sendNotification } from './audit.service'

export interface PromoteDemoteInput {
  actingAdminId: string
  actingAdminUserId: string
  employeeId: string
  changeType: 'PROMOTION' | 'DEMOTION' | 'LATERAL_TRANSFER' | 'ROLE_CHANGE' | 'STATUS_CHANGE'
  newDesignationId?: string | null
  newDepartmentId?: string | null
  newTeamId?: string | null
  newManagerId?: string | null
  newSystemRoleId?: string | null
  newStatus?: string
  reason: string
  effectiveDate: Date | string
}

export async function executePromotionDemotion(input: PromoteDemoteInput) {
  // 1. Fetch target employee with current hierarchy
  const employee = await prisma.employee.findUnique({
    where: { id: input.employeeId },
    include: {
      designation: true,
      department: true,
      manager: true,
      systemRole: true,
      user: true
    }
  })

  if (!employee) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Employee not found'
    })
  }

  // 2. Prevent self-promotion or self-role change
  if (employee.userId === input.actingAdminUserId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Security Policy Violation: You cannot alter your own organizational rank, designation, or system role.'
    })
  }

  // 3. Prevent removal or deactivation of the last active Super Admin
  if (employee.systemRole.name === 'SUPER_ADMIN') {
    if (
      (input.newSystemRoleId && input.newSystemRoleId !== employee.systemRoleId) ||
      (input.newStatus && input.newStatus !== 'ACTIVE')
    ) {
      const activeSuperAdminCount = await prisma.employee.count({
        where: {
          systemRole: { name: 'SUPER_ADMIN' },
          employmentStatus: 'ACTIVE'
        }
      })
      if (activeSuperAdminCount <= 1) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Integrity Guard: Cannot demote, reassign role, or deactivate the last remaining active Super Admin.'
        })
      }
    }
  }

  // 4. Resolve new entities
  let newDesignation = employee.designation
  let newDepartment = employee.department
  let newManager = employee.manager
  let newRole = employee.systemRole

  if (input.newDesignationId !== undefined) {
    newDesignation = input.newDesignationId
      ? await prisma.designation.findUnique({ where: { id: input.newDesignationId } })
      : null
  }

  if (input.newDepartmentId !== undefined) {
    newDepartment = input.newDepartmentId
      ? await prisma.department.findUnique({ where: { id: input.newDepartmentId } })
      : null
  }

  if (input.newManagerId !== undefined) {
    newManager = input.newManagerId
      ? await prisma.employee.findUnique({ where: { id: input.newManagerId } })
      : null
  }

  if (input.newSystemRoleId !== undefined && input.newSystemRoleId !== null) {
    const roleRecord = await prisma.role.findUnique({ where: { id: input.newSystemRoleId } })
    if (roleRecord) {
      newRole = roleRecord
    }
  }

  const effectiveDate = new Date(input.effectiveDate || new Date())

  // 5. Database transaction to update employee, user status, and create immutable history record
  const result = await prisma.$transaction(async (tx) => {
    // Record immutable promotion/demotion history
    const history = await tx.employeePromotionHistory.create({
      data: {
        employeeId: employee.id,
        actingAdminId: input.actingAdminId,
        changeType: input.changeType,
        previousDesignation: employee.designation?.title || 'None',
        newDesignation: newDesignation?.title || 'None',
        previousLevel: employee.designation?.level || 1,
        newLevel: newDesignation?.level || 1,
        previousDepartment: employee.department?.name || 'None',
        newDepartment: newDepartment?.name || 'None',
        previousManager: employee.manager ? `${employee.manager.firstName} ${employee.manager.lastName}` : 'None',
        newManager: newManager ? `${newManager.firstName} ${newManager.lastName}` : 'None',
        previousRole: employee.systemRole.displayName,
        newRole: newRole.displayName,
        reason: input.reason,
        effectiveDate
      }
    })

    // Update Employee record
    const updatedEmployee = await tx.employee.update({
      where: { id: employee.id },
      data: {
        designationId: newDesignation ? newDesignation.id : null,
        departmentId: newDepartment ? newDepartment.id : null,
        teamId: input.newTeamId !== undefined ? input.newTeamId : employee.teamId,
        managerId: newManager ? newManager.id : null,
        systemRoleId: newRole.id,
        employmentStatus: input.newStatus || employee.employmentStatus
      },
      include: {
        designation: true,
        department: true,
        manager: true,
        systemRole: true
      }
    })

    // If employmentStatus changed, sync to user active state
    if (input.newStatus) {
      const isUserActive = input.newStatus === 'ACTIVE'
      await tx.user.update({
        where: { id: employee.userId },
        data: { isActive: isUserActive }
      })

      // If user suspended or deactivated, revoke all active sessions
      if (!isUserActive) {
        await tx.userSession.deleteMany({
          where: { userId: employee.userId }
        })
      }
    }

    return { updatedEmployee, history }
  })

  // 6. Audit Log
  await logAudit({
    userId: input.actingAdminUserId,
    action: `EMPLOYEE_${input.changeType}`,
    entityType: 'Employee',
    entityId: employee.id,
    details: {
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeId: employee.employeeId,
      changeType: input.changeType,
      previousDesignation: employee.designation?.title,
      newDesignation: newDesignation?.title,
      previousRole: employee.systemRole.name,
      newRole: newRole.name,
      reason: input.reason,
      effectiveDate: effectiveDate.toISOString()
    }
  })

  // 7. Notify the affected employee
  await sendNotification(
    employee.userId,
    `Organizational Update: ${input.changeType.replace(/_/g, ' ')}`,
    `Your position has been updated: Designation: ${newDesignation?.title || 'N/A'}, Department: ${newDepartment?.name || 'N/A'}, System Role: ${newRole.displayName}. Reason: ${input.reason}`,
    input.changeType === 'DEMOTION' ? 'WARNING' : 'SUCCESS'
  )

  return result
}
