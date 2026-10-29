import { defineEventHandler, getQuery } from 'h3'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'MANAGE_EMPLOYEES')

  const query = getQuery(event)
  const search = query.search ? String(query.search).trim() : ''
  const departmentId = query.departmentId ? String(query.departmentId) : undefined
  const systemRoleId = query.roleId ? String(query.roleId) : undefined
  const status = query.status ? String(query.status) : undefined

  const where: any = {}

  if (departmentId) where.departmentId = departmentId
  if (systemRoleId) where.systemRoleId = systemRoleId
  if (status) where.employmentStatus = status

  if (search) {
    where.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { email: { contains: search } },
      { employeeId: { contains: search } }
    ]
  }

  const employees = await prisma.employee.findMany({
    where,
    include: {
      department: true,
      team: true,
      designation: true,
      systemRole: true,
      manager: true,
      attendancePolicy: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return {
    employees: employees.map(e => ({
      id: e.id,
      employeeId: e.employeeId,
      firstName: e.firstName,
      lastName: e.lastName,
      fullName: `${e.firstName} ${e.lastName}`,
      email: e.email,
      phone: e.phone,
      avatarUrl: e.avatarUrl,
      department: e.department?.name || 'None',
      departmentId: e.departmentId,
      team: e.team?.name || 'None',
      designation: e.designation?.title || 'None',
      designationLevel: e.designation?.level || 1,
      designationId: e.designationId,
      role: e.systemRole.displayName,
      roleName: e.systemRole.name,
      systemRoleId: e.systemRoleId,
      manager: e.manager ? `${e.manager.firstName} ${e.manager.lastName}` : 'None',
      managerId: e.managerId,
      joiningDate: e.joiningDate,
      employmentStatus: e.employmentStatus,
      workLocation: e.workLocation,
      timezone: e.timezone,
      attendancePolicy: e.attendancePolicy?.name || 'Default'
    }))
  }
})
