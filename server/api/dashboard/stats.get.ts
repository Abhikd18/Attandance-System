import { defineEventHandler } from 'h3'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

dayjs.extend(utc)

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const todayStr = dayjs.utc().format('YYYY-MM-DD')
  const currentMonthStr = dayjs.utc().format('YYYY-MM')

  // Common: Employee counts
  const totalEmployees = await prisma.employee.count()
  const activeEmployees = await prisma.employee.count({ where: { employmentStatus: 'ACTIVE' } })

  // Today's attendance records
  const todayRecords = await prisma.attendanceDay.findMany({
    where: { date: todayStr },
    include: {
      workSessions: true,
      breakSessions: true,
      employee: {
        include: { department: true }
      }
    }
  })

  let checkedInToday = 0
  let currentlyOnBreak = 0
  let checkedOutToday = 0
  let lateArrivalsToday = 0
  let missingCheckoutsToday = 0

  for (const r of todayRecords) {
    const activeSession = r.workSessions.find(s => s.status === 'ACTIVE' && !s.checkOutTime)
    const activeBreak = r.breakSessions.find(b => b.status === 'ACTIVE' || b.status === 'PAUSED')

    if (r.firstCheckInTime) {
      checkedInToday++
    }
    if (activeBreak) {
      currentlyOnBreak++
    }
    if (r.lastCheckOutTime && !activeSession) {
      checkedOutToday++
    }
    if (r.lateMinutes > 0) {
      lateArrivalsToday++
    }
    if (r.hasMissingCheckout) {
      missingCheckoutsToday++
    }
  }

  const notYetCheckedIn = Math.max(0, activeEmployees - checkedInToday)

  // Pending items
  const pendingCorrectionsCount = await prisma.attendanceCorrectionRequest.count({
    where: { status: 'PENDING' }
  })
  const pendingLeavesCount = await prisma.leaveRequest.count({
    where: { status: 'PENDING' }
  })

  // Department Distribution
  const departments = await prisma.department.findMany({
    include: {
      _count: { select: { employees: true } }
    }
  })

  // Department attendance today
  const departmentStats = departments.map(d => {
    const deptToday = todayRecords.filter(r => r.employee.departmentId === d.id && r.firstCheckInTime)
    return {
      id: d.id,
      name: d.name,
      code: d.code,
      totalEmployees: d._count.employees,
      presentToday: deptToday.length
    }
  })

  // Monthly trends (aggregate days for this month)
  const monthRecords = await prisma.attendanceDay.findMany({
    where: {
      date: { startsWith: currentMonthStr }
    },
    select: {
      status: true,
      netWorkMinutes: true,
      overtimeMinutes: true
    }
  })

  let totalMonthNetMinutes = 0
  let totalMonthOvertimeMinutes = 0
  let monthPresentCount = 0
  let monthLateCount = 0
  let monthLeaveCount = 0

  for (const m of monthRecords) {
    totalMonthNetMinutes += (m.netWorkMinutes || 0)
    totalMonthOvertimeMinutes += (m.overtimeMinutes || 0)
    if (m.status === 'PRESENT' || m.status === 'LATE') monthPresentCount++
    if (m.status === 'LATE') monthLateCount++
    if (m.status === 'ON_LEAVE') monthLeaveCount++
  }

  // Recent Audit Logs
  const recentAuditLogs = await prisma.auditLog.findMany({
    take: 8,
    orderBy: { timestamp: 'desc' },
    include: {
      user: {
        include: { employee: true }
      }
    }
  })

  // Role-specific additions:
  // If Team Manager: fetch their direct reports' attendance
  let teamStats = null
  if (authUser.employee?.id) {
    const directReports = await prisma.employee.findMany({
      where: { managerId: authUser.employee.id },
      include: {
        department: true,
        designation: true,
        attendanceDays: {
          where: { date: todayStr },
          include: { workSessions: true, breakSessions: true }
        }
      }
    })

    if (directReports.length > 0) {
      let teamPresent = 0
      let teamOnBreak = 0
      for (const dr of directReports) {
        const att = dr.attendanceDays[0]
        if (att?.firstCheckInTime) teamPresent++
        const b = att?.breakSessions.find(s => s.status === 'ACTIVE' || s.status === 'PAUSED')
        if (b) teamOnBreak++
      }
      teamStats = {
        totalReports: directReports.length,
        teamPresent,
        teamAbsent: Math.max(0, directReports.length - teamPresent),
        teamOnBreak,
        reports: directReports.map(dr => {
          const att = dr.attendanceDays[0]
          return {
            id: dr.id,
            employeeId: dr.employeeId,
            fullName: `${dr.firstName} ${dr.lastName}`,
            avatarUrl: dr.avatarUrl,
            status: att?.status || 'ABSENT',
            firstCheckIn: att?.firstCheckInTime,
            lastCheckOut: att?.lastCheckOutTime,
            onBreak: Boolean(att?.breakSessions.find(s => s.status === 'ACTIVE' || s.status === 'PAUSED'))
          }
        })
      }
    }
  }

  // If Employee: personal monthly summary
  let personalStats = null
  if (authUser.employee?.id) {
    const myMonthDays = await prisma.attendanceDay.findMany({
      where: {
        employeeId: authUser.employee.id,
        date: { startsWith: currentMonthStr }
      }
    })

    let myPresent = 0
    let myLate = 0
    let myLeave = 0
    let myTotalMinutes = 0

    for (const d of myMonthDays) {
      if (d.status === 'PRESENT' || d.status === 'LATE') myPresent++
      if (d.status === 'LATE') myLate++
      if (d.status === 'ON_LEAVE') myLeave++
      myTotalMinutes += d.netWorkMinutes
    }

    personalStats = {
      presentDays: myPresent,
      lateDays: myLate,
      leaveDays: myLeave,
      totalWorkingHours: `${Math.floor(myTotalMinutes / 60)}h ${myTotalMinutes % 60}m`
    }
  }

  return {
    overview: {
      totalEmployees,
      activeEmployees,
      checkedInToday,
      notYetCheckedIn,
      currentlyOnBreak,
      checkedOutToday,
      lateArrivalsToday,
      missingCheckoutsToday,
      pendingCorrectionsCount,
      pendingLeavesCount
    },
    departmentStats,
    monthlyTrends: {
      totalWorkingHours: Math.round(totalMonthNetMinutes / 60),
      totalOvertimeHours: Math.round(totalMonthOvertimeMinutes / 60),
      presentCount: monthPresentCount,
      lateCount: monthLateCount,
      leaveCount: monthLeaveCount
    },
    recentAuditLogs: recentAuditLogs.map(l => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      timestamp: l.timestamp,
      userName: l.user?.employee ? `${l.user.employee.firstName} ${l.user.employee.lastName}` : (l.user?.email || 'System')
    })),
    teamStats,
    personalStats
  }
})
