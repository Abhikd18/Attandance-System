import { createRequire } from 'node:module'
import { generateMonthlyAttendanceSheet, type MonthlyReportFilter } from './monthly-report.service'

const require = createRequire(import.meta.url)
const XLSX = require('xlsx')

export async function exportMonthlyAttendanceToExcel(filters: MonthlyReportFilter): Promise<Buffer> {
  const reportData = await generateMonthlyAttendanceSheet(filters)

  // 1. Sheet 1: Employee Summary
  const summaryRows = reportData.records.map((r) => ({
    'Employee ID': r.employee.employeeId,
    'Full Name': r.employee.fullName,
    'Department': r.employee.departmentName,
    'Designation': r.employee.designationTitle,
    'Present Days': r.summary.presentDays,
    'Absent Days': r.summary.absentDays,
    'Leave Days': r.summary.leaveDays,
    'Late Arrivals': r.summary.lateArrivals,
    'Half Days': r.summary.halfDays,
    'Missing Checkouts': r.summary.missingEvents,
    'Scheduled Hours': r.summary.totalScheduledHours,
    'Actual Working Hours': r.summary.totalActualHours,
    'Unpaid Break Hours': r.summary.totalUnpaidBreakHours,
    'Overtime': r.summary.totalOvertimeHours,
    'Avg Daily Hours': r.summary.avgDailyHours
  }))

  const summaryWorksheet = XLSX.utils.json_to_sheet(summaryRows)

  // 2. Sheet 2: Daily Attendance Grid
  const gridRows: any[] = []
  for (const r of reportData.records) {
    const rowObj: any = {
      'Emp ID': r.employee.employeeId,
      'Name': r.employee.fullName,
      'Department': r.employee.departmentName
    }
    for (const d of r.days) {
      rowObj[`Day ${d.dayNumber}`] = d.displayHours
    }
    gridRows.push(rowObj)
  }

  const gridWorksheet = XLSX.utils.json_to_sheet(gridRows)

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary Metrics')
  XLSX.utils.book_append_sheet(workbook, gridWorksheet, 'Daily Hours Grid')

  const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
  return excelBuffer
}

export async function exportMonthlyAttendanceToCSV(filters: MonthlyReportFilter): Promise<string> {
  const reportData = await generateMonthlyAttendanceSheet(filters)

  const rows = reportData.records.map((r) => ({
    EmployeeID: r.employee.employeeId,
    Name: r.employee.fullName,
    Department: r.employee.departmentName,
    Designation: r.employee.designationTitle,
    PresentDays: r.summary.presentDays,
    AbsentDays: r.summary.absentDays,
    LeaveDays: r.summary.leaveDays,
    LateArrivals: r.summary.lateArrivals,
    ScheduledHours: r.summary.totalScheduledHours,
    ActualHours: r.summary.totalActualHours,
    Overtime: r.summary.totalOvertimeHours
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  const csv = XLSX.utils.sheet_to_csv(worksheet)
  return csv
}
