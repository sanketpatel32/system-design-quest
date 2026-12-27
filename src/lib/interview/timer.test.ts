import { describe, expect, it } from 'vitest'
import { overallDeadlineMs, remainingMs, stageAt, stageDeadlineMs } from './timer'

describe('interview timer', () => {
  it('keeps deadlines across reload math', () => {
    const started = 1_000_000
    const stageStart = started + 60_000
    const deadline = stageDeadlineMs(started, 0, stageStart)
    expect(remainingMs(deadline, stageStart + 4 * 60_000)).toBe(60_000)
    expect(overallDeadlineMs(started)).toBe(started + 45 * 60_000)
  })
  it('catches up after a backgrounded tab without granting extra minutes', () => {
    const start = 100
    const min = 60_000
    expect(stageAt(0, start, start + 16 * min)).toEqual({ stageIndex: 3, stageStartedAt: start + 15 * min })
    expect(stageAt(1, start, start + 4 * min).stageIndex).toBe(1)
    expect(stageAt(0, start, start + 45 * min)).toEqual({ stageIndex: 5, stageStartedAt: start + 40 * min })
  })
})
