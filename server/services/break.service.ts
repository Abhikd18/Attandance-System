import { createError } from 'h3'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import prisma from '../utils/db'
import { calculateBreakDuration, calculateAttendanceDayMetrics } from '../utils/calculations'
import { logAudit } from './audit.service'

dayjs.extend(utc)

export async function startBreak(
  employeeId: string,
  breakType: 'LUNCH' | 'TEA_COFFEE' | 'PERSONAL' | 'REST' | 'CUSTOM' = 'LUNCH',
  notes?: string
) {
  const todayStr = dayjs.utc().format('YYYY-MM-DD')
  const now = new Date()

  // 1. Fetch attendance day with active work session
  const attendanceDay = await prisma.attendanceDay.findUnique({
    where: { employeeId_date: { employeeId, date: todayStr } },
    include: {
      workSessions: { orderBy: { sessionNumber: 'desc' } },
      breakSessions: {
        include: { events: true }
      },
      policyVersion: true
    }
  })

  if (!attendanceDay) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Cannot Start Break: You must check in to work first.'
    })
  }

  const activeWorkSession = attendanceDay.workSessions.find(s => s.status === 'ACTIVE' && !s.checkOutTime)
  if (!activeWorkSession) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Cannot Start Break: You do not have an active work session in progress.'
    })
  }

  // 2. Prevent overlapping breaks
  const existingActiveBreak = attendanceDay.breakSessions.find(b => b.status === 'ACTIVE' || b.status === 'PAUSED')
  if (existingActiveBreak) {
    throw createError({
      statusCode: 400,
      statusMessage: `Overlapping Break Prevented: A ${existingActiveBreak.breakType} break is already in progress.`
    })
  }

  // 3. Determine if break is paid
  const isLunch = breakType === 'LUNCH'
  const isPaid = isLunch ? (attendanceDay.policyVersion?.isLunchPaid ?? false) : false

  // 4. Create BreakSession and initial START BreakEvent
  const breakSession = await prisma.breakSession.create({
    data: {
      attendanceDayId: attendanceDay.id,
      workSessionId: activeWorkSession.id,
      breakType,
      isPaid,
      startTime: now,
      status: 'ACTIVE',
      isPaused: false,
      notes: notes || null
    }
  })

  await prisma.breakEvent.create({
    data: {
      breakSessionId: breakSession.id,
      eventType: 'START',
      timestamp: now,
      notes: notes || null
    }
  })

  const emp = await prisma.employee.findUnique({ where: { id: employeeId } })
  await logAudit({
    userId: emp?.userId,
    action: 'BREAK_START',
    entityType: 'BreakSession',
    entityId: breakSession.id,
    details: {
      breakType,
      startTime: now.toISOString(),
      isPaid
    }
  })

  return { breakSession }
}

export async function pauseBreak(employeeId: string, breakSessionId: string, notes?: string) {
  const now = new Date()

  const breakSession = await prisma.breakSession.findUnique({
    where: { id: breakSessionId },
    include: {
      attendanceDay: {
        include: { policyVersion: true }
      },
      events: true
    }
  })

  if (!breakSession) {
    throw createError({ statusCode: 404, statusMessage: 'Break session not found' })
  }

  if (breakSession.attendanceDay.employeeId !== employeeId) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Break session belongs to another employee' })
  }

  if (breakSession.status !== 'ACTIVE' || breakSession.isPaused) {
    throw createError({ statusCode: 400, statusMessage: 'Break is already paused or has ended' })
  }

  // Check policy if pause is allowed
  const allowPause = breakSession.attendanceDay.policyVersion?.allowBreakPause ?? true
  if (!allowPause) {
    throw createError({ statusCode: 400, statusMessage: 'Company policy does not permit pausing breaks.' })
  }

  // Record PAUSE event
  await prisma.breakEvent.create({
    data: {
      breakSessionId: breakSession.id,
      eventType: 'PAUSE',
      timestamp: now,
      notes: notes || null
    }
  })

  const updatedSession = await prisma.breakSession.update({
    where: { id: breakSession.id },
    data: {
      isPaused: true,
      status: 'PAUSED'
    }
  })

  const emp = await prisma.employee.findUnique({ where: { id: employeeId } })
  await logAudit({
    userId: emp?.userId,
    action: 'BREAK_PAUSE',
    entityType: 'BreakSession',
    entityId: breakSession.id,
    details: { timestamp: now.toISOString() }
  })

  return { breakSession: updatedSession }
}

export async function resumeBreak(employeeId: string, breakSessionId: string, notes?: string) {
  const now = new Date()

  const breakSession = await prisma.breakSession.findUnique({
    where: { id: breakSessionId },
    include: {
      attendanceDay: true,
      events: true
    }
  })

  if (!breakSession) {
    throw createError({ statusCode: 404, statusMessage: 'Break session not found' })
  }

  if (breakSession.attendanceDay.employeeId !== employeeId) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Break session belongs to another employee' })
  }

  if (breakSession.status === 'COMPLETED') {
    throw createError({ statusCode: 400, statusMessage: 'Cannot resume a break that has already ended.' })
  }

  if (!breakSession.isPaused) {
    throw createError({ statusCode: 400, statusMessage: 'Break is not currently paused.' })
  }

  // Record RESUME event
  await prisma.breakEvent.create({
    data: {
      breakSessionId: breakSession.id,
      eventType: 'RESUME',
      timestamp: now,
      notes: notes || null
    }
  })

  const updatedSession = await prisma.breakSession.update({
    where: { id: breakSession.id },
    data: {
      isPaused: false,
      status: 'ACTIVE'
    }
  })

  const emp = await prisma.employee.findUnique({ where: { id: employeeId } })
  await logAudit({
    userId: emp?.userId,
    action: 'BREAK_RESUME',
    entityType: 'BreakSession',
    entityId: breakSession.id,
    details: { timestamp: now.toISOString() }
  })

  return { breakSession: updatedSession }
}

export async function endBreak(employeeId: string, breakSessionId: string, notes?: string) {
  const now = new Date()

  const breakSession = await prisma.breakSession.findUnique({
    where: { id: breakSessionId },
    include: {
      attendanceDay: {
        include: {
          policyVersion: true,
          workSessions: true,
          breakSessions: true
        }
      },
      events: { orderBy: { timestamp: 'asc' } }
    }
  })

  if (!breakSession) {
    throw createError({ statusCode: 404, statusMessage: 'Break session not found' })
  }

  if (breakSession.attendanceDay.employeeId !== employeeId) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Break session belongs to another employee' })
  }

  if (breakSession.status === 'COMPLETED') {
    throw createError({ statusCode: 400, statusMessage: 'Break has already ended.' })
  }

  // Record END event
  const endEvent = await prisma.breakEvent.create({
    data: {
      breakSessionId: breakSession.id,
      eventType: 'END',
      timestamp: now,
      notes: notes || null
    }
  })

  const allEvents = [...breakSession.events, endEvent]
  const { totalCountedSeconds, totalPausedSeconds } = calculateBreakDuration(allEvents, now)

  const totalCountedMinutes = Math.floor(totalCountedSeconds / 60)
  const totalPausedMinutes = Math.floor(totalPausedSeconds / 60)

  // Policy overrun check (e.g. 50 minute lunch default)
  const allowedMinutes = breakSession.breakType === 'LUNCH'
    ? (breakSession.attendanceDay.policyVersion?.lunchDurationMinutes ?? 50)
    : (breakSession.attendanceDay.policyVersion?.maxTotalBreakMinutes ?? 90)

  const overrunMinutes = totalCountedMinutes > allowedMinutes ? (totalCountedMinutes - allowedMinutes) : 0

  // Update break session
  const completedBreak = await prisma.breakSession.update({
    where: { id: breakSession.id },
    data: {
      endTime: now,
      totalCountedMinutes,
      totalPausedMinutes,
      overrunMinutes,
      isPaused: false,
      status: 'COMPLETED'
    }
  })

  // Recalculate attendance day metrics with the newly completed break
  const attDay = breakSession.attendanceDay
  const updatedBreaks = attDay.breakSessions.map(b => b.id === completedBreak.id ? completedBreak : b)

  const policyRules = attDay.policyVersion || {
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

  const metrics = calculateAttendanceDayMetrics(attDay.date, attDay.workSessions, updatedBreaks, policyRules)

  await prisma.attendanceDay.update({
    where: { id: attDay.id },
    data: {
      totalBreakMinutes: metrics.totalBreakMinutes,
      unpaidBreakMinutes: metrics.unpaidBreakMinutes,
      paidBreakMinutes: metrics.paidBreakMinutes,
      netWorkMinutes: metrics.netWorkMinutes,
      overtimeMinutes: metrics.overtimeMinutes
    }
  })

  const emp = await prisma.employee.findUnique({ where: { id: employeeId } })
  await logAudit({
    userId: emp?.userId,
    action: 'BREAK_END',
    entityType: 'BreakSession',
    entityId: breakSession.id,
    details: {
      totalCountedMinutes,
      totalPausedMinutes,
      overrunMinutes,
      endTime: now.toISOString()
    }
  })

  return { completedBreak, metrics }
}
