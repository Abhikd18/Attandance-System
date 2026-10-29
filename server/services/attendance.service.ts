import { createError } from 'h3'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import prisma from '../utils/db'
import { calculateAttendanceDayMetrics } from '../utils/calculations'
import { logAudit } from './audit.service'

dayjs.extend(utc)

export async function getTodayState(employeeId: string) {
  const todayStr = dayjs.utc().format('YYYY-MM-DD')

  // Find or create attendance day for today
  let attendanceDay = await prisma.attendanceDay.findUnique({
    where: {
      employeeId_date: {
        employeeId,
        date: todayStr
      }
    },
    include: {
      policyVersion: true,
      workSessions: {
        orderBy: { sessionNumber: 'asc' }
      },
      breakSessions: {
        include: { events: { orderBy: { timestamp: 'asc' } } },
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  // Check for active work session
  const activeWorkSession = attendanceDay?.workSessions.find(s => s.status === 'ACTIVE' && !s.checkOutTime) || null

  // Check for active or paused break session
  const activeBreakSession = attendanceDay?.breakSessions.find(b => b.status === 'ACTIVE' || b.status === 'PAUSED') || null

  // Calculate completed sessions elapsed seconds and count
  const completedSessions = attendanceDay?.workSessions.filter(s => s.status === 'COMPLETED' && s.checkOutTime) || []
  let completedWorkSeconds = 0
  for (const s of completedSessions) {
    if (s.checkInTime && s.checkOutTime) {
      const ms = Math.max(0, new Date(s.checkOutTime).getTime() - new Date(s.checkInTime).getTime())
      completedWorkSeconds += Math.floor(ms / 1000)
    }
  }
  const completedWorkMinutes = attendanceDay?.totalWorkMinutes || Math.floor(completedWorkSeconds / 60)
  const totalSessionsCount = attendanceDay?.workSessions.length || 0
  const completedSessionsCount = completedSessions.length

  // Policy rules default
  const policy = attendanceDay?.policyVersion || {
    standardWorkingHours: 8.0,
    expectedCheckIn: '09:30',
    expectedCheckOut: '18:30',
    lateArrivalGraceMinutes: 10,
    earlyDepartureThresholdMinutes: 15,
    requiredDailyWorkMinutes: 480,
    lunchDurationMinutes: 50,
    isLunchPaid: false,
    allowBreakPause: true,
    maxTotalBreakMinutes: 90,
    overtimeThresholdMinutes: 480,
    halfDayThresholdMinutes: 240
  }

  return {
    todayStr,
    attendanceDay,
    activeWorkSession,
    activeBreakSession,
    policy,
    totalSessionsCount,
    completedSessionsCount,
    completedWorkMinutes,
    completedWorkSeconds,
    serverTimestamp: new Date().toISOString()
  }
}

export async function processCheckIn(employeeId: string, ipAddress?: string, notes?: string) {
  const todayStr = dayjs.utc().format('YYYY-MM-DD')
  const now = new Date()

  // 1. Fetch employee with policy
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: {
      attendancePolicy: {
        include: {
          versions: {
            orderBy: { version: 'desc' },
            take: 1
          }
        }
      }
    }
  })

  if (!employee) {
    throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  }

  if (employee.employmentStatus !== 'ACTIVE') {
    throw createError({ statusCode: 403, statusMessage: `Cannot check in: Employee account is ${employee.employmentStatus}` })
  }

  // 2. Fetch or create AttendanceDay for today
  let attendanceDay = await prisma.attendanceDay.findUnique({
    where: { employeeId_date: { employeeId, date: todayStr } },
    include: {
      workSessions: true,
      breakSessions: true,
      policyVersion: true
    }
  })

  // Prevent duplicate check-in if there's already an ACTIVE session
  if (attendanceDay) {
    const activeSession = attendanceDay.workSessions.find(s => s.status === 'ACTIVE' && !s.checkOutTime)
    if (activeSession) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Duplicate Check-In Prevented: You already have an active work session in progress.'
      })
    }
  }

  // Resolve policy version snapshot
  const latestPolicyVersion = employee.attendancePolicy?.versions[0]
  const policyVersionId = attendanceDay?.policyVersionId || latestPolicyVersion?.id

  // Create attendance day if not exists
  if (!attendanceDay) {
    attendanceDay = await prisma.attendanceDay.create({
      data: {
        employeeId,
        date: todayStr,
        policyVersionId,
        firstCheckInTime: now,
        status: 'PRESENT'
      },
      include: {
        workSessions: true,
        breakSessions: true,
        policyVersion: true
      }
    })
  } else if (!attendanceDay.firstCheckInTime) {
    await prisma.attendanceDay.update({
      where: { id: attendanceDay.id },
      data: { firstCheckInTime: now }
    })
  }

  const nextSessionNumber = attendanceDay.workSessions.length + 1

  // Create work session
  const newSession = await prisma.workSession.create({
    data: {
      attendanceDayId: attendanceDay.id,
      sessionNumber: nextSessionNumber,
      checkInTime: now,
      status: 'ACTIVE',
      ipAddress: ipAddress || null,
      deviceInfo: notes || null
    }
  })

  // Recalculate status and late arrival
  const policyRules = attendanceDay.policyVersion || latestPolicyVersion || {
    standardWorkingHours: 8.0,
    expectedCheckIn: '09:30',
    expectedCheckOut: '18:30',
    lateArrivalGraceMinutes: 10,
    earlyDepartureThresholdMinutes: 15,
    requiredDailyWorkMinutes: 480,
    lunchDurationMinutes: 50,
    isLunchPaid: false,
    allowBreakPause: true,
    maxTotalBreakMinutes: 90,
    overtimeThresholdMinutes: 480,
    halfDayThresholdMinutes: 240
  }

  const allSessions = [...attendanceDay.workSessions, newSession]
  const metrics = calculateAttendanceDayMetrics(todayStr, allSessions, attendanceDay.breakSessions, policyRules)

  await prisma.attendanceDay.update({
    where: { id: attendanceDay.id },
    data: {
      lateMinutes: metrics.lateMinutes,
      hasMissingCheckout: false,
      status: metrics.status === 'ABSENT' ? 'PRESENT' : metrics.status
    }
  })

  await logAudit({
    userId: employee.userId,
    action: 'ATTENDANCE_CHECK_IN',
    entityType: 'AttendanceDay',
    entityId: attendanceDay.id,
    details: {
      sessionNumber: nextSessionNumber,
      checkInTime: now.toISOString(),
      date: todayStr
    },
    ipAddress
  })

  return { attendanceDay, newSession, metrics }
}

export async function processCheckOut(employeeId: string, ipAddress?: string, notes?: string) {
  const todayStr = dayjs.utc().format('YYYY-MM-DD')
  const now = new Date()

  const attendanceDay = await prisma.attendanceDay.findUnique({
    where: { employeeId_date: { employeeId, date: todayStr } },
    include: {
      workSessions: { orderBy: { sessionNumber: 'asc' } },
      breakSessions: {
        include: { events: true }
      },
      policyVersion: true
    }
  })

  if (!attendanceDay) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Cannot Check Out: No attendance day record found for today.'
    })
  }

  const activeSession = attendanceDay.workSessions.find(s => s.status === 'ACTIVE' && !s.checkOutTime)
  if (!activeSession) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Cannot Check Out: You do not have an active work session in progress.'
    })
  }

  // Check if there is an active break session
  const activeBreak = attendanceDay.breakSessions.find(b => b.status === 'ACTIVE' || b.status === 'PAUSED')
  if (activeBreak) {
    // End active break cleanly upon check-out
    await prisma.breakEvent.create({
      data: {
        breakSessionId: activeBreak.id,
        eventType: 'END',
        timestamp: now,
        notes: 'Auto-ended upon workday checkout'
      }
    })
    const startMs = new Date(activeBreak.startTime).getTime()
    const diffMs = Math.max(0, now.getTime() - startMs)
    const diffMins = diffMs >= 20000 ? Math.max(1, Math.round(diffMs / (1000 * 60))) : 0
    await prisma.breakSession.update({
      where: { id: activeBreak.id },
      data: {
        endTime: now,
        status: 'COMPLETED',
        isPaused: false,
        totalCountedMinutes: diffMins
      }
    })
    activeBreak.totalCountedMinutes = diffMins
  }

  // Calculate session duration in minutes accurately
  const startMs = new Date(activeSession.checkInTime).getTime()
  const diffMs = Math.max(0, now.getTime() - startMs)
  // Round to nearest minute; for >= 5 seconds of work (e.g. manual testing), credit at least 1 min
  const durationMinutes = diffMs >= 5000 ? Math.max(1, Math.round(diffMs / (1000 * 60))) : 0

  // Close work session
  const closedSession = await prisma.workSession.update({
    where: { id: activeSession.id },
    data: {
      checkOutTime: now,
      durationMinutes,
      status: 'COMPLETED'
    }
  })

  // Recalculate metrics for the entire day
  const updatedSessions = attendanceDay.workSessions.map(s => s.id === closedSession.id ? closedSession : s)
  const policyRules = attendanceDay.policyVersion || {
    standardWorkingHours: 8.0,
    expectedCheckIn: '09:30',
    expectedCheckOut: '18:30',
    lateArrivalGraceMinutes: 10,
    earlyDepartureThresholdMinutes: 15,
    requiredDailyWorkMinutes: 480,
    lunchDurationMinutes: 50,
    isLunchPaid: false,
    allowBreakPause: true,
    maxTotalBreakMinutes: 90,
    overtimeThresholdMinutes: 480,
    halfDayThresholdMinutes: 240
  }

  const metrics = calculateAttendanceDayMetrics(todayStr, updatedSessions, attendanceDay.breakSessions, policyRules)

  const updatedDay = await prisma.attendanceDay.update({
    where: { id: attendanceDay.id },
    data: {
      lastCheckOutTime: now,
      totalWorkMinutes: metrics.totalWorkMinutes,
      totalBreakMinutes: metrics.totalBreakMinutes,
      unpaidBreakMinutes: metrics.unpaidBreakMinutes,
      paidBreakMinutes: metrics.paidBreakMinutes,
      netWorkMinutes: metrics.netWorkMinutes,
      overtimeMinutes: metrics.overtimeMinutes,
      lateMinutes: metrics.lateMinutes,
      earlyDepartureMinutes: metrics.earlyDepartureMinutes,
      hasMissingCheckout: metrics.hasMissingCheckout,
      status: metrics.status
    }
  })

  const emp = await prisma.employee.findUnique({ where: { id: employeeId } })
  await logAudit({
    userId: emp?.userId,
    action: 'ATTENDANCE_CHECK_OUT',
    entityType: 'AttendanceDay',
    entityId: attendanceDay.id,
    details: {
      sessionNumber: activeSession.sessionNumber,
      checkOutTime: now.toISOString(),
      netWorkMinutes: metrics.netWorkMinutes,
      totalBreakMinutes: metrics.totalBreakMinutes,
      status: metrics.status
    },
    ipAddress
  })

  return { updatedDay, closedSession, metrics }
}
