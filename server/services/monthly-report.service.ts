import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import prisma from '../utils/db'

dayjs.extend(utc)

export interface MonthlyReportFilter {
  year: number
  month: number // 1 to 12
  departmentId?: string
  roleId?: string
  employeeId?: string
  search?: string
}

export interface DayAttendanceCell {
  date: string // YYYY-MM-DD
  dayNumber: number
  dayOfWeek: string // Mon, Tue...
  isWeekend: boolean
  isHoliday: boolean
  holidayName?: string
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LATE' | 'ON_LEAVE' | 'HOLIDAY' | 'WEEKLY_OFF' | 'INCOMPLETE' | 'NOT_RECORDED'
  netWorkMinutes: number
  displayHours: string // "8h 10m" or "Absent"
  firstCheckIn?: string | null
  lastCheckOut?: string | null
  totalBreakMinutes: number
  unpaidBreakMinutes: number
  overtimeMinutes: number
  lateMinutes: number
  hasMissingCheckout: boolean
  attendanceDayId?: string | null
}

export interface EmployeeMonthlySummary {
  employee: {
    id: string
    employeeId: string
    firstName: string
    lastName: string
    fullName: string
    email: string
    avatarUrl?: string | null
    departmentName: string
    designationTitle: string
    roleName: string
  }
  days: DayAttendanceCell[]
  summary: {
    presentDays: number
    absentDays: number
    leaveDays: number
    holidays: number
    weeklyOffs: number
    lateArrivals: number
    earlyDepartures: number
    halfDays: number
    missingEvents: number
    totalScheduledHours: string
    totalActualHours: string
    totalUnpaidBreakHours: string
    totalOvertimeHours: string
    avgDailyHours: string
    totalNetMinutes: number
  }
}

export function formatMinutesToHours(minutes: number): string {
  if (!minutes || minutes <= 0) return '0h 00m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

export async function generateMonthlyAttendanceSheet(filters: MonthlyReportFilter) {
  const { year, month, departmentId, roleId, employeeId, search } = filters

  // 1. Calculate number of days in the month
  const startDate = dayjs.utc(`${year}-${String(month).padStart(2, '0')}-01`)
  const daysInMonth = startDate.daysInMonth()
  const endDate = startDate.date(daysInMonth)

  const startDateStr = startDate.format('YYYY-MM-DD')
  const endDateStr = endDate.format('YYYY-MM-DD')

  // 2. Fetch holidays in this month
  const holidays = await prisma.holiday.findMany({
    where: {
      date: {
        gte: startDateStr,
        lte: endDateStr
      }
    }
  })
  const holidayMap = new Map<string, string>()
  for (const h of holidays) {
    holidayMap.set(h.date, h.name)
  }

  // 3. Build Employee Query
  const employeeWhere: any = {
    employmentStatus: 'ACTIVE'
  }

  if (departmentId) {
    employeeWhere.departmentId = departmentId
  }
  if (roleId) {
    employeeWhere.systemRoleId = roleId
  }
  if (employeeId) {
    employeeWhere.id = employeeId
  }
  if (search) {
    employeeWhere.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { employeeId: { contains: search } },
      { email: { contains: search } }
    ]
  }

  const employees = await prisma.employee.findMany({
    where: employeeWhere,
    include: {
      department: true,
      designation: true,
      systemRole: true,
      attendanceDays: {
        where: {
          date: {
            gte: startDateStr,
            lte: endDateStr
          }
        },
        include: {
          workSessions: { orderBy: { sessionNumber: 'asc' } },
          breakSessions: {
            include: { events: { orderBy: { timestamp: 'asc' } } }
          },
          corrections: true
        }
      }
    },
    orderBy: [
      { department: { name: 'asc' } },
      { firstName: 'asc' }
    ]
  })

  // 4. Construct response matrix
  const results: EmployeeMonthlySummary[] = []

  for (const emp of employees) {
    const dayMap = new Map<string, any>()
    for (const d of emp.attendanceDays) {
      dayMap.set(d.date, d)
    }

    const dayCells: DayAttendanceCell[] = []
    let presentDays = 0
    let absentDays = 0
    let leaveDays = 0
    let holidayCount = 0
    let weeklyOffCount = 0
    let lateArrivals = 0
    let earlyDepartures = 0
    let halfDays = 0
    let missingEvents = 0
    let totalScheduledMinutes = 0
    let totalActualMinutes = 0
    let totalUnpaidBreakMinutes = 0
    let totalOvertimeMinutes = 0

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const currentDay = startDate.date(dayNum)
      const dateStr = currentDay.format('YYYY-MM-DD')
      const dayOfWeekNum = currentDay.day() // 0 = Sun, 6 = Sat
      const isWeekend = (dayOfWeekNum === 0 || dayOfWeekNum === 6)
      const dayOfWeekName = currentDay.format('ddd')
      const isHoliday = holidayMap.has(dateStr)
      const holidayName = holidayMap.get(dateStr)

      const record = dayMap.get(dateStr)

      let cellStatus: DayAttendanceCell['status'] = 'NOT_RECORDED'
      let netWorkMins = 0
      let displayHours = '-'
      let firstIn: string | null = null
      let lastOut: string | null = null
      let totalBreakMins = 0
      let unpaidBreakMins = 0
      let overtimeMins = 0
      let lateMins = 0
      let hasMissing = false
      let attDayId: string | null = null

      if (isWeekend) {
        weeklyOffCount++
        cellStatus = 'WEEKLY_OFF'
        displayHours = 'Off'
      } else if (isHoliday) {
        holidayCount++
        cellStatus = 'HOLIDAY'
        displayHours = 'Holiday'
      } else {
        // Scheduled workday
        totalScheduledMinutes += 480
      }

      if (record) {
        attDayId = record.id
        netWorkMins = record.netWorkMinutes || 0
        totalBreakMins = record.totalBreakMinutes || 0
        unpaidBreakMins = record.unpaidBreakMinutes || 0
        overtimeMins = record.overtimeMinutes || 0
        lateMins = record.lateMinutes || 0
        hasMissing = record.hasMissingCheckout || false

        firstIn = record.firstCheckInTime ? dayjs.utc(record.firstCheckInTime).format('HH:mm') : null
        lastOut = record.lastCheckOutTime ? dayjs.utc(record.lastCheckOutTime).format('HH:mm') : null

        cellStatus = record.status as any

        if (cellStatus === 'PRESENT' || cellStatus === 'LATE') {
          presentDays++
          totalActualMinutes += netWorkMins
          totalUnpaidBreakMinutes += unpaidBreakMins
          totalOvertimeMinutes += overtimeMins
          displayHours = formatMinutesToHours(netWorkMins)
          if (lateMins > 0) lateArrivals++
          if (record.earlyDepartureMinutes > 0) earlyDepartures++
        } else if (cellStatus === 'HALF_DAY') {
          halfDays++
          presentDays += 0.5
          absentDays += 0.5
          totalActualMinutes += netWorkMins
          totalUnpaidBreakMinutes += unpaidBreakMins
          displayHours = formatMinutesToHours(netWorkMins)
        } else if (cellStatus === 'ON_LEAVE') {
          leaveDays++
          displayHours = 'Leave'
        } else if (cellStatus === 'ABSENT') {
          absentDays++
          displayHours = 'Absent'
        } else if (cellStatus === 'INCOMPLETE') {
          missingEvents++
          displayHours = 'Incomplete'
        }
      } else if (!isWeekend && !isHoliday) {
        // Working day with no record in past
        if (currentDay.isBefore(dayjs.utc(), 'day')) {
          absentDays++
          cellStatus = 'ABSENT'
          displayHours = 'Absent'
        }
      }

      dayCells.push({
        date: dateStr,
        dayNumber: dayNum,
        dayOfWeek: dayOfWeekName,
        isWeekend,
        isHoliday,
        holidayName,
        status: cellStatus,
        netWorkMinutes: netWorkMins,
        displayHours,
        firstCheckIn: firstIn,
        lastCheckOut: lastOut,
        totalBreakMinutes: totalBreakMins,
        unpaidBreakMinutes: unpaidBreakMins,
        overtimeMinutes: overtimeMins,
        lateMinutes: lateMins,
        hasMissingCheckout: hasMissing,
        attendanceDayId: attDayId
      })
    }

    const workingDaysCount = presentDays > 0 ? presentDays : 1
    const avgDailyMins = Math.round(totalActualMinutes / workingDaysCount)

    results.push({
      employee: {
        id: emp.id,
        employeeId: emp.employeeId,
        firstName: emp.firstName,
        lastName: emp.lastName,
        fullName: `${emp.firstName} ${emp.lastName}`,
        email: emp.email,
        avatarUrl: emp.avatarUrl,
        departmentName: emp.department?.name || 'Unassigned',
        designationTitle: emp.designation?.title || 'Staff',
        roleName: emp.systemRole.displayName
      },
      days: dayCells,
      summary: {
        presentDays: Math.round(presentDays * 10) / 10,
        absentDays: Math.round(absentDays * 10) / 10,
        leaveDays,
        holidays: holidayCount,
        weeklyOffs: weeklyOffCount,
        lateArrivals,
        earlyDepartures,
        halfDays,
        missingEvents,
        totalScheduledHours: formatMinutesToHours(totalScheduledMinutes),
        totalActualHours: formatMinutesToHours(totalActualMinutes),
        totalUnpaidBreakHours: formatMinutesToHours(totalUnpaidBreakMinutes),
        totalOvertimeHours: formatMinutesToHours(totalOvertimeMinutes),
        avgDailyHours: formatMinutesToHours(avgDailyMins),
        totalNetMinutes: totalActualMinutes
      }
    })
  }

  return {
    year,
    month,
    monthName: startDate.format('MMMM YYYY'),
    daysInMonth,
    daysHeader: Array.from({ length: daysInMonth }, (_, i) => {
      const d = startDate.date(i + 1)
      return {
        dayNumber: i + 1,
        dayOfWeek: d.format('ddd'),
        dateStr: d.format('YYYY-MM-DD'),
        isWeekend: d.day() === 0 || d.day() === 6
      }
    }),
    records: results
  }
}
