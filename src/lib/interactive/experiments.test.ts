import { describe, expect, it } from 'vitest'
import { topicsById } from '../../content/catalog'
import { dispatch, emptySeat, fetchSegment, lookup, makeIndex, packedMB, retryPayment, seatStep, stepBucket, switchCondition, trialResult } from './experiments'

describe('hands-on problems', () => {
  it('requires both runtime files within the station download budget and agrees with the presets', () => {
    const image = topicsById.get(321)!.problem
    expect(packedMB(image.before)).toBe(900)
    for (let mask = 0; mask < 16; mask++) {
      const fields = [0, 1, 2, 3].filter(i => mask & (1 << i))
      const { choice } = trialResult(image, { fields })
      expect(choice?.solved).toEqual(mask === 3)
      if (choice?.solved) expect(packedMB(choice.values)).toBe(60)
    }
    for (const action of image.actions) {
      const fields = action.values.flatMap((v, i) => v === 'Omitted' ? [] : [i])
      expect(trialResult(image, { fields }).choice?.solved).toEqual(!!action.solved)
    }
  })
  it('accepts a hand-picked gift export only when all and only the routing fields remain', () => {
    const base = topicsById.get(301)!.problem
    for (let mask = 0; mask < 16; mask++) {
      const fields = [0, 1, 2, 3].filter(i => mask & (1 << i))
      const { choice } = trialResult(base, { fields })
      expect(choice?.solved).toEqual(mask === 3)
      expect(choice?.values.filter(v => v !== 'Omitted')).toEqual(fields.map(i => base.before[i]))
    }
  })
  it('replays three crowd sizes and accepts either cache that can handle a small burst', () => {
    const base = topicsById.get(15)!.problem
    for (const [shot, reads] of [10000, 20000, 30000].entries()) {
      const { problem } = trialResult(base, { shot })
      expect(problem.before).toEqual([reads.toLocaleString('en-US'), '3,000', reads.toLocaleString('en-US')])
      for (const [action, miss] of [100, 20, 10].entries()) {
        const { choice } = trialResult(base, { shot, action })
        expect(choice?.values.at(-1)).toEqual((reads * miss / 100).toLocaleString('en-US'))
        expect(!!choice?.solved).toBe(reads * miss / 100 <= 3000)
      }
    }
  })
  it('a stale payment cannot take a seat from a newer buyer at or after the original deadline', () => {
    const held = seatStep(emptySeat, { type: 'hold', buyer: 'Meera' })
    expect(seatStep(held, { type: 'hold', buyer: 'Jay' }).hold?.buyer).toBe('Meera')
    const nine = seatStep(held, { type: 'wait', minutes: 9 })
    expect(seatStep(nine, { type: 'paid', buyer: 'Meera' }).booked).toBe('Meera')
    const ten = seatStep(nine, { type: 'wait', minutes: 1 })
    expect(ten.hold).toBeUndefined()
    expect(seatStep(ten, { type: 'paid', buyer: 'Meera' }).booked).toBeUndefined()
    const next = seatStep(ten, { type: 'hold', buyer: 'Jay' })
    const booked = seatStep(next, { type: 'paid', buyer: 'Jay' })
    const late = seatStep(booked, { type: 'paid', buyer: 'Meera' })
    expect(late.booked).toBe('Jay')
    expect(late.message).toContain('refund')
    expect(seatStep(late, { type: 'paid', buyer: 'Meera' })).toBe(late)
  })
  it('uses buffered seconds before counting a stall and resumes with one complete segment', () => {
    expect(fetchSegment(4, 6, 2, 4)).toEqual({ download: 12, stall: 8, buffer: 4 })
    expect(fetchSegment(4, 2, 2, 4)).toEqual({ download: 4, stall: 0, buffer: 4 })
    expect(fetchSegment(4, 1, 2, 4)).toEqual({ download: 2, stall: 0, buffer: 6 })
  })
  it('looks up whole terms and combines postings, including missing and repeated terms', () => {
    const index = makeIndex(['Mango, mango!', 'Fresh mango', 'Fresh पनीर'])
    expect(index.get('mango')).toEqual([1, 2])
    expect(lookup(index, 'Mango FRESH', true).matches).toEqual(new Set([2]))
    expect(lookup(index, 'mango fresh', false).matches).toEqual(new Set([1, 2, 3]))
    expect(lookup(index, 'FRESH fresh पनीर!', true).matches).toEqual(new Set([3]))
    expect(lookup(index, 'fresh other', true).matches.size).toBe(0)
    expect(lookup(index, 'man', false).matches.size).toBe(0)
    expect(lookup(index, '', true).matches.size).toBe(0)
  })
  it('can change the requirement while keeping the learner’s proposed action', () => {
    const receipt = topicsById.get(24)!.problem
    const profile = switchCondition(receipt, true)
    expect(profile.actions.map(a => a.label)).toEqual(receipt.actions.map(a => a.label))
    expect(receipt.actions[0]!.solved).toBe(true)
    expect(profile.actions[0]!.solved).toBeFalsy()
    expect(profile.actions[1]!.solved).toBe(true)
  })
  it('spends tokens, refills in simulated time and discards overflow', () => {
    const initial = { tokens: 20, seconds: 0, served: 0, message: '' }
    const first = stepBucket(initial, 20, 5, 20, 0)
    expect(first).toMatchObject({ tokens: 0, served: 20 })
    const waited = stepBucket(first, 20, 5, 20, 1)
    const second = stepBucket(waited, 20, 5, 20, 0)
    expect(second).toMatchObject({ tokens: 0, served: 25, seconds: 1 })
    expect(stepBucket(second, 20, 5, 20, 10).tokens).toBe(20)
  })
  it('shows one charge for any number of retries under the same purchase ID', () => {
    const lab = topicsById.get(224)!.problem
    const replay = lab.actions.find(a => a.retry === 'replay')!
    const extra = lab.actions.find(a => a.retry === 'charge')!
    for (const n of [1, 2, 5, 10]) {
      expect(retryPayment(replay, 500, n).values[2]).toEqual('₹500')
      expect(retryPayment(extra, 500, n).values[2]).toEqual('₹' + (500 * (n + 1)).toLocaleString('en-US'))
    }
    expect(lab.before[2]).toBe('₹500')
  })

  it('accepts multiple valid allocations and explains both incomplete and overloaded attempts', () => {
    const lab = topicsById.get(11)!.problem
    expect(dispatch(lab, [])).toBeUndefined()
    expect(dispatch(lab, [1, 1, 1])?.feedback).toContain('3 jobs left')
    expect(dispatch(lab, [1, 1, 1, 1, 1, 1])?.solved).toBe(true)
    expect(dispatch(lab, [2, 1, 2, 1, 2, 1])?.solved).toBe(true)
    const turns = dispatch(lab, [0, 1, 2, 0, 1, 2])!
    expect(turns.values).toEqual(['10', '4', '7'])
    expect(turns.solved).toBe(false)
    expect(turns.feedback).toContain('2 jobs have to wait')
  })
})
