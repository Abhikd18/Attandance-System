import { defineEventHandler, getQuery, setHeader } from 'h3'
import { requirePermission } from '../../utils/auth'
import { exportMonthlyAttendanceToExcel, exportMonthlyAttendanceToCSV } from '../../services/export.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'EXPORT_REPORTS')

  const query = getQuery(event)
  const now = new Date()

  const year = query.year ? parseInt(String(query.year), 10) : now.getUTCFullYear()
  const month = query.month ? parseInt(String(query.month), 10) : (now.getUTCMonth() + 1)
  const format = (query.format ? String(query.format).toLowerCase() : 'xlsx')
  const departmentId = query.departmentId ? String(query.departmentId) : undefined
  const employeeId = query.employeeId ? String(query.employeeId) : undefined

  const filters = { year, month, departmentId, employeeId }

  if (format === 'csv') {
    const csvContent = await exportMonthlyAttendanceToCSV(filters)
    setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
    setHeader(event, 'Content-Disposition', `attachment; filename="Monthly_Attendance_${year}_${month}.csv"`)
    return csvContent
  }

  // Default: XLSX
  const buffer = await exportMonthlyAttendanceToExcel(filters)
  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="Monthly_Attendance_${year}_${month}.xlsx"`)
  return buffer
})
