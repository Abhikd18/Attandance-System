import { defineEventHandler, getQuery } from 'h3'
import { requireAnyPermission } from '../../utils/auth'
import { generateMonthlyAttendanceSheet } from '../../services/monthly-report.service'

export default defineEventHandler(async (event) => {
  await requireAnyPermission(event, ['VIEW_MONTHLY_REPORTS', 'VIEW_ATTENDANCE', 'VIEW_TEAM_ATTENDANCE'])

  const query = getQuery(event)
  const now = new Date()

  const year = query.year ? parseInt(String(query.year), 10) : now.getUTCFullYear()
  const month = query.month ? parseInt(String(query.month), 10) : (now.getUTCMonth() + 1)
  const departmentId = query.departmentId ? String(query.departmentId) : undefined
  const roleId = query.roleId ? String(query.roleId) : undefined
  const employeeId = query.employeeId ? String(query.employeeId) : undefined
  const search = query.search ? String(query.search) : undefined

  const report = await generateMonthlyAttendanceSheet({
    year,
    month,
    departmentId,
    roleId,
    employeeId,
    search
  })

  return report
})
