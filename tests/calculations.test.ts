import { describe, it, expect } from 'vitest'
import {
  calculateAttendanceDayMetrics,
  calculateBreakDuration,
  type PolicyRules
} from '../server/utils/calculations'

describe('Attendance Calculation Engine', () => {
  const standardPolicy: PolicyRules = {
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

  it('1. Calculates net working time correctly for a standard day with 50m unpaid lunch', () => {
    // 09:25 to 18:35 = 550 minutes total work
    // 50m unpaid lunch
    // Net = 550 - 50 = 500 minutes (8h 20m)
    // Overtime = 500 - 480 = 20 minutes
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:25:00Z'),
        checkOutTime: new Date('2026-10-15T18:35:00Z')
      }
    ]
    const breakSessions = [
      {
        breakType: 'LUNCH',
        isPaid: false,
        startTime: new Date('2026-10-15T13:00:00Z'),
        endTime: new Date('2026-10-15T13:50:00Z'),
        totalCountedMinutes: 50,
        totalPausedMinutes: 0
      }
    ]

    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, breakSessions, standardPolicy)

    expect(result.totalWorkMinutes).toBe(550)
    expect(result.unpaidBreakMinutes).toBe(50)
    expect(result.netWorkMinutes).toBe(500)
    expect(result.overtimeMinutes).toBe(20)
    expect(result.lateMinutes).toBe(0)
    expect(result.status).toBe('PRESENT')
  })

  it('2. Flags late arrival past 10-minute grace period (09:48 AM check-in)', () => {
    // Expected 09:30 + 10m grace = 09:40 cutoff
    // Checked in at 09:48 -> 18 minutes late
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:48:00Z'),
        checkOutTime: new Date('2026-10-15T18:30:00Z')
      }
    ]
    const breakSessions = [
      {
        breakType: 'LUNCH',
        isPaid: false,
        startTime: new Date('2026-10-15T13:00:00Z'),
        endTime: new Date('2026-10-15T13:50:00Z'),
        totalCountedMinutes: 50,
        totalPausedMinutes: 0
      }
    ]

    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, breakSessions, standardPolicy)

    expect(result.lateMinutes).toBe(18)
    expect(result.status).toBe('LATE')
  })

  it('3. Does NOT flag late arrival within 10-minute grace window (09:38 AM check-in)', () => {
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:38:00Z'),
        checkOutTime: new Date('2026-10-15T18:30:00Z')
      }
    ]
    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, [], standardPolicy)

    expect(result.lateMinutes).toBe(0)
    expect(result.status).toBe('PRESENT')
  })

  it('4. Handles multiple work sessions in a single day accurately', () => {
    // Session 1: 09:00 to 13:00 (240m)
    // Session 2: 14:00 to 18:00 (240m)
    // Total Work = 480m, Net = 480m
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:00:00Z'),
        checkOutTime: new Date('2026-10-15T13:00:00Z')
      },
      {
        checkInTime: new Date('2026-10-15T14:00:00Z'),
        checkOutTime: new Date('2026-10-15T18:00:00Z')
      }
    ]

    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, [], standardPolicy)

    expect(result.totalWorkMinutes).toBe(480)
    expect(result.netWorkMinutes).toBe(480)
    expect(result.status).toBe('PRESENT')
  })

  it('5. Distinguishes Paid versus Unpaid breaks (Paid breaks are not deducted from net time)', () => {
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:30:00Z'),
        checkOutTime: new Date('2026-10-15T18:30:00Z') // 540m
      }
    ]
    const breakSessions = [
      {
        breakType: 'TEA_COFFEE',
        isPaid: true, // PAID
        startTime: new Date('2026-10-15T11:00:00Z'),
        endTime: new Date('2026-10-15T11:15:00Z'),
        totalCountedMinutes: 15,
        totalPausedMinutes: 0
      },
      {
        breakType: 'LUNCH',
        isPaid: false, // UNPAID
        startTime: new Date('2026-10-15T13:00:00Z'),
        endTime: new Date('2026-10-15T13:50:00Z'),
        totalCountedMinutes: 50,
        totalPausedMinutes: 0
      }
    ]

    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, breakSessions, standardPolicy)

    expect(result.paidBreakMinutes).toBe(15)
    expect(result.unpaidBreakMinutes).toBe(50)
    // Net should deduct only the 50m unpaid lunch: 540 - 50 = 490m
    expect(result.netWorkMinutes).toBe(490)
  })

  it('6. Accurately evaluates Half-Day status when work is between 240m and 480m', () => {
    // 09:30 to 14:00 = 270 minutes (4h 30m)
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:30:00Z'),
        checkOutTime: new Date('2026-10-15T14:00:00Z')
      }
    ]
    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, [], standardPolicy)

    expect(result.netWorkMinutes).toBe(270)
    expect(result.status).toBe('HALF_DAY')
  })

  it('7. Flags missing check-outs as INCOMPLETE', () => {
    const workSessions = [
      {
        checkInTime: new Date('2026-10-15T09:30:00Z'),
        checkOutTime: null // Missing checkout!
      }
    ]
    const result = calculateAttendanceDayMetrics('2026-10-15', workSessions, [], standardPolicy)

    expect(result.hasMissingCheckout).toBe(true)
    expect(result.status).toBe('INCOMPLETE')
  })

  it('8. Verifies complex Break Pause/Resume workflow (Section 20 Example)', () => {
    // 01:00 PM - Start lunch
    // 01:20 PM - Pause lunch (20m counted)
    // 01:25 PM - Resume lunch (5m paused)
    // 01:55 PM - End lunch (30m counted)
    // Expected: counted = 50m (3000s), paused = 5m (300s)
    const events = [
      { eventType: 'START', timestamp: new Date('2026-10-15T13:00:00Z') },
      { eventType: 'PAUSE', timestamp: new Date('2026-10-15T13:20:00Z') },
      { eventType: 'RESUME', timestamp: new Date('2026-10-15T13:25:00Z') },
      { eventType: 'END', timestamp: new Date('2026-10-15T13:55:00Z') }
    ]

    const breakResult = calculateBreakDuration(events)

    expect(breakResult.totalCountedSeconds).toBe(3000) // 50 minutes exactly
    expect(breakResult.totalPausedSeconds).toBe(300)   // 5 minutes paused
    expect(breakResult.isPaused).toBe(false)
    expect(breakResult.isEnded).toBe(true)
  })

  it('9. Never marks employee absent on approved leave or holiday', () => {
    const leaveResult = calculateAttendanceDayMetrics('2026-10-15', [], [], standardPolicy, 'ON_LEAVE')
    expect(leaveResult.status).toBe('ON_LEAVE')

    const holidayResult = calculateAttendanceDayMetrics('2026-10-15', [], [], standardPolicy, 'HOLIDAY')
    expect(holidayResult.status).toBe('HOLIDAY')

    const offResult = calculateAttendanceDayMetrics('2026-10-15', [], [], standardPolicy, 'WEEKLY_OFF')
    expect(offResult.status).toBe('WEEKLY_OFF')
  })
})
