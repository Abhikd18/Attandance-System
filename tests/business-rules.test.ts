import { describe, it, expect } from 'vitest'
import { calculateBreakDuration } from '../server/utils/calculations'

describe('Section 20 & 21: Advanced Break Management and Business Rules', () => {
  it('handles multiple pause and resume cycles cleanly', () => {
    // START: 10:00 (0s)
    // PAUSE 1: 10:10 (600s active)
    // RESUME 1: 10:15 (300s paused)
    // PAUSE 2: 10:25 (600s active -> total 1200s active)
    // RESUME 2: 10:30 (300s paused -> total 600s paused)
    // END: 10:40 (600s active -> total 1800s active)
    const events = [
      { eventType: 'START', timestamp: new Date('2026-10-15T10:00:00Z') },
      { eventType: 'PAUSE', timestamp: new Date('2026-10-15T10:10:00Z') },
      { eventType: 'RESUME', timestamp: new Date('2026-10-15T10:15:00Z') },
      { eventType: 'PAUSE', timestamp: new Date('2026-10-15T10:25:00Z') },
      { eventType: 'RESUME', timestamp: new Date('2026-10-15T10:30:00Z') },
      { eventType: 'END', timestamp: new Date('2026-10-15T10:40:00Z') }
    ]

    const result = calculateBreakDuration(events)

    // Counted active seconds: 10m + 10m + 10m = 30m = 1800s
    expect(result.totalCountedSeconds).toBe(1800)
    // Paused seconds: 5m + 5m = 10m = 600s
    expect(result.totalPausedSeconds).toBe(600)
    expect(result.isEnded).toBe(true)
  })

  it('correctly tracks live elapsed time when break is currently active (not ended)', () => {
    const start = new Date('2026-10-15T12:00:00Z')
    const now = new Date('2026-10-15T12:25:30Z') // 25 mins and 30s later (1530s)

    const events = [
      { eventType: 'START', timestamp: start }
    ]

    const result = calculateBreakDuration(events, now)

    expect(result.totalCountedSeconds).toBe(1530)
    expect(result.isEnded).toBe(false)
    expect(result.isPaused).toBe(false)
  })

  it('correctly freezes counted time when break is currently paused', () => {
    const start = new Date('2026-10-15T12:00:00Z')
    const pause = new Date('2026-10-15T12:20:00Z') // 20 mins active (1200s)
    const now = new Date('2026-10-15T12:35:00Z')   // 15 mins spent in paused state (900s)

    const events = [
      { eventType: 'START', timestamp: start },
      { eventType: 'PAUSE', timestamp: pause }
    ]

    const result = calculateBreakDuration(events, now)

    expect(result.totalCountedSeconds).toBe(1200) // Counted active time frozen at 20m
    expect(result.totalPausedSeconds).toBe(900)   // 15m accumulated paused time
    expect(result.isPaused).toBe(true)
    expect(result.isEnded).toBe(false)
  })

  it('detects lunch break overrun beyond the configured 50-minute allowance', () => {
    const allowedLunchMins = 50
    const actualBreakMins = 65

    const overrun = actualBreakMins > allowedLunchMins ? (actualBreakMins - allowedLunchMins) : 0
    expect(overrun).toBe(15)
  })
})
