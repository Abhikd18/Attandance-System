import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import timezone from 'dayjs/plugin/timezone.js'

dayjs.extend(utc)
dayjs.extend(timezone)

export interface PolicyRules {
  standardWorkingHours: number // e.g. 8.0
  expectedCheckIn: string // "09:30"
  expectedCheckOut: string // "18:30"
  lateArrivalGraceMinutes: number // 10
  earlyDepartureThresholdMinutes: number // 15
  requiredDailyWorkMinutes: number // 480
  lunchDurationMinutes: number // 50
  isLunchPaid: boolean // false
  allowBreakPause: boolean // true
  maxTotalBreakMinutes: number // 90
  overtimeThresholdMinutes: number // 480
  halfDayThresholdMinutes: number // 240
}

export interface WorkSessionInput {
  checkInTime: Date | string
  checkOutTime?: Date | string | null
}

export interface BreakSessionInput {
  breakType: string
  isPaid: boolean
  startTime: Date | string
  endTime?: Date | string | null
  totalCountedMinutes: number
  totalPausedMinutes: number
}

export interface CalculatedAttendance {
  firstCheckInTime: Date | null
  lastCheckOutTime: Date | null
  totalWorkMinutes: number
  totalBreakMinutes: number
  unpaidBreakMinutes: number
  paidBreakMinutes: number
  netWorkMinutes: number
  scheduledMinutes: number
  overtimeMinutes: number
  lateMinutes: number
  earlyDepartureMinutes: number
  hasMissingCheckout: boolean
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LATE' | 'ON_LEAVE' | 'HOLIDAY' | 'WEEKLY_OFF' | 'INCOMPLETE'
}

/**
 * Calculates official attendance metrics for an attendance day based on
 * server UTC timestamps and immutable policy rules.
 */
export function calculateAttendanceDayMetrics(
  dateStr: string, // YYYY-MM-DD
  workSessions: WorkSessionInput[],
  breakSessions: BreakSessionInput[],
  policy: PolicyRules,
  existingStatus?: string
): CalculatedAttendance {
  // If special status (ON_LEAVE, HOLIDAY, WEEKLY_OFF)
  if (existingStatus === 'ON_LEAVE' || existingStatus === 'HOLIDAY' || existingStatus === 'WEEKLY_OFF') {
    return {
      firstCheckInTime: null,
      lastCheckOutTime: null,
      totalWorkMinutes: 0,
      totalBreakMinutes: 0,
      unpaidBreakMinutes: 0,
      paidBreakMinutes: 0,
      netWorkMinutes: 0,
      scheduledMinutes: Math.round(policy.standardWorkingHours * 60),
      overtimeMinutes: 0,
      lateMinutes: 0,
      earlyDepartureMinutes: 0,
      hasMissingCheckout: false,
      status: existingStatus as any
    }
  }

  if (!workSessions || workSessions.length === 0) {
    return {
      firstCheckInTime: null,
      lastCheckOutTime: null,
      totalWorkMinutes: 0,
      totalBreakMinutes: 0,
      unpaidBreakMinutes: 0,
      paidBreakMinutes: 0,
      netWorkMinutes: 0,
      scheduledMinutes: Math.round(policy.standardWorkingHours * 60),
      overtimeMinutes: 0,
      lateMinutes: 0,
      earlyDepartureMinutes: 0,
      hasMissingCheckout: false,
      status: 'ABSENT'
    }
  }

  // Find first check-in and last check-out
  const sortedSessions = [...workSessions].sort(
    (a, b) => new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime()
  )

  const firstCheckIn = new Date(sortedSessions[0].checkInTime)
  let lastCheckOut: Date | null = null
  let totalWorkMinutes = 0
  let hasMissingCheckout = false

  const todayUtcStr = dayjs.utc().format('YYYY-MM-DD')
  const isCurrentDay = dateStr === todayUtcStr

  for (const session of sortedSessions) {
    if (session.checkOutTime) {
      const start = new Date(session.checkInTime)
      const end = new Date(session.checkOutTime)
      const diffMs = Math.max(0, end.getTime() - start.getTime())
      // Accurately capture minutes, rounding to nearest minute (min 1 min if >= 5s)
      const diffMins = diffMs >= 5000 ? Math.max(1, Math.round(diffMs / (1000 * 60))) : 0
      totalWorkMinutes += diffMins

      if (!lastCheckOut || end.getTime() > lastCheckOut.getTime()) {
        lastCheckOut = end
      }
    } else {
      // Only past days without checkout count as missing checkout.
      // An open session on the current day is an active ongoing session.
      if (!isCurrentDay) {
        hasMissingCheckout = true
      }
    }
  }

  // Break Calculations
  let totalBreakMinutes = 0
  let unpaidBreakMinutes = 0
  let paidBreakMinutes = 0

  for (const b of breakSessions) {
    // If break has ended or has counted minutes
    const countedMins = b.totalCountedMinutes || 0
    totalBreakMinutes += countedMins

    if (b.isPaid) {
      paidBreakMinutes += countedMins
    } else {
      unpaidBreakMinutes += countedMins
    }
  }

  // Net Working Time = Total Work Session Duration − Deductible (Unpaid) Break Duration
  const netWorkMinutes = Math.max(0, totalWorkMinutes - unpaidBreakMinutes)

  // Scheduled working hours
  const scheduledMinutes = Math.round(policy.standardWorkingHours * 60)

  // Overtime = net work minutes exceeding the overtime threshold
  const overtimeMinutes = netWorkMinutes > policy.overtimeThresholdMinutes
    ? (netWorkMinutes - policy.overtimeThresholdMinutes)
    : 0

  // Late arrival calculation based on first check in
  // Compare checkIn local time (or UTC time of dateStr) with policy.expectedCheckIn + gracePeriod
  let lateMinutes = 0
  if (firstCheckIn) {
    const [expHour, expMinute] = policy.expectedCheckIn.split(':').map(Number)
    // Construct expected check-in UTC time for that day
    const expectedTime = dayjs.utc(dateStr).hour(expHour).minute(expMinute).second(0)
    const graceCutoff = expectedTime.add(policy.lateArrivalGraceMinutes, 'minute')
    const actualIn = dayjs.utc(firstCheckIn)

    if (actualIn.isAfter(graceCutoff)) {
      lateMinutes = actualIn.diff(expectedTime, 'minute')
    }
  }

  // Early departure calculation based on last check out
  let earlyDepartureMinutes = 0
  if (lastCheckOut && !hasMissingCheckout) {
    const [expOutHour, expOutMinute] = policy.expectedCheckOut.split(':').map(Number)
    const expectedOutTime = dayjs.utc(dateStr).hour(expOutHour).minute(expOutMinute).second(0)
    const actualOut = dayjs.utc(lastCheckOut)

    if (expectedOutTime.isAfter(actualOut)) {
      const diff = expectedOutTime.diff(actualOut, 'minute')
      if (diff >= policy.earlyDepartureThresholdMinutes) {
        earlyDepartureMinutes = diff
      }
    }
  }

  // Determine attendance status
  let status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LATE' | 'ON_LEAVE' | 'HOLIDAY' | 'WEEKLY_OFF' | 'INCOMPLETE' = 'PRESENT'

  const hasActiveSession = sortedSessions.some(s => !s.checkOutTime)

  if (hasMissingCheckout) {
    status = 'INCOMPLETE'
  } else if (isCurrentDay && (hasActiveSession || totalWorkMinutes > 0)) {
    // Current active day with check-in recorded is PRESENT
    status = lateMinutes > 0 ? 'LATE' : 'PRESENT'
  } else if (netWorkMinutes < policy.halfDayThresholdMinutes) {
    status = 'ABSENT'
  } else if (lateMinutes > 0) {
    status = 'LATE'
  } else if (netWorkMinutes < policy.requiredDailyWorkMinutes) {
    status = 'HALF_DAY'
  } else {
    status = 'PRESENT'
  }

  return {
    firstCheckInTime: firstCheckIn,
    lastCheckOutTime: lastCheckOut,
    totalWorkMinutes,
    totalBreakMinutes,
    unpaidBreakMinutes,
    paidBreakMinutes,
    netWorkMinutes,
    scheduledMinutes,
    overtimeMinutes,
    lateMinutes,
    earlyDepartureMinutes,
    hasMissingCheckout,
    status
  }
}

/**
 * Calculates counted break duration taking into account multiple pause/resume intervals.
 * Server timestamps in UTC are used.
 */
export function calculateBreakDuration(
  events: Array<{ eventType: string; timestamp: Date | string }>,
  currentTimestamp: Date = new Date()
): { totalCountedSeconds: number; totalPausedSeconds: number; isPaused: boolean; isEnded: boolean } {
  if (!events || events.length === 0) {
    return { totalCountedSeconds: 0, totalPausedSeconds: 0, isPaused: false, isEnded: false }
  }

  const sorted = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  let totalCountedSeconds = 0
  let totalPausedSeconds = 0
  let isPaused = false
  let isEnded = false
  let lastActiveTimestamp: number = new Date(sorted[0].timestamp).getTime()
  let lastPauseTimestamp: number | null = null

  for (const ev of sorted) {
    const t = new Date(ev.timestamp).getTime()

    if (ev.eventType === 'START') {
      lastActiveTimestamp = t
      isPaused = false
    } else if (ev.eventType === 'PAUSE') {
      if (!isPaused) {
        // Accumulate active seconds up to pause
        totalCountedSeconds += Math.max(0, Math.floor((t - lastActiveTimestamp) / 1000))
        lastPauseTimestamp = t
        isPaused = true
      }
    } else if (ev.eventType === 'RESUME') {
      if (isPaused && lastPauseTimestamp !== null) {
        // Accumulate paused seconds
        totalPausedSeconds += Math.max(0, Math.floor((t - lastPauseTimestamp) / 1000))
        lastActiveTimestamp = t
        lastPauseTimestamp = null
        isPaused = false
      }
    } else if (ev.eventType === 'END') {
      if (!isPaused) {
        totalCountedSeconds += Math.max(0, Math.floor((t - lastActiveTimestamp) / 1000))
      } else if (lastPauseTimestamp !== null) {
        totalPausedSeconds += Math.max(0, Math.floor((t - lastPauseTimestamp) / 1000))
      }
      isEnded = true
      break
    }
  }

  // If ongoing break (neither paused nor ended), include time up to currentTimestamp
  if (!isEnded) {
    const nowMs = currentTimestamp.getTime()
    if (!isPaused) {
      totalCountedSeconds += Math.max(0, Math.floor((nowMs - lastActiveTimestamp) / 1000))
    } else if (lastPauseTimestamp !== null) {
      totalPausedSeconds += Math.max(0, Math.floor((nowMs - lastPauseTimestamp) / 1000))
    }
  }

  return {
    totalCountedSeconds,
    totalPausedSeconds,
    isPaused,
    isEnded
  }
}
