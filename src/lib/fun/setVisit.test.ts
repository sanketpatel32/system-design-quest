import { afterEach, describe, expect, it } from 'vitest'
import { sets } from '../../content/sets'
import { clearVisits, rememberVisit, restoreVisit, visitProgress } from './setVisit'
import { resetPractice } from './practice'

describe('unscored set visits', () => {
  afterEach(clearVisits)
  const checkout = sets.find(s => s.slug === 'checkout')!
  const privacy = sets.find(s => s.slug === 'privacy')!
  const empty = { step: 0, attempts: {} }

  it('keeps independent runs in this tab and clears them on reset', () => {
    rememberVisit(checkout, { step: 1, attempts: { 224: { action: 1, retries: 5 } } })
    rememberVisit(privacy, { step: 0, attempts: { 301: { fields: [0, 1] } } })
    expect(visitProgress([checkout])[0]).toMatchObject({ solved: 1, started: true, visit: { step: 1 } })
    expect(restoreVisit(privacy).attempts[301]?.fields).toEqual([0, 1])
    rememberVisit(privacy, empty)
    expect(restoreVisit(privacy)).toEqual(empty)
    expect(restoreVisit(checkout).attempts[224]?.retries).toBe(5)
    resetPractice()
    expect(restoreVisit(checkout)).toEqual(empty)
  })

  it('ignores stale topic IDs, step numbers and controls after the sets change', () => {
    expect(restoreVisit(checkout, { checkout: { step: 1, attempts: { 301: { action: 1 }, 224: { action: 100 } } } })).toEqual(empty)
    expect(restoreVisit(checkout, { checkout: { step: -1, attempts: { 224: { action: 1 } } } })).toEqual(empty)
    expect(restoreVisit(privacy, { privacy: { step: 1, attempts: { 301: { fields: [-1, 1, 1, 5000] } } } })
      .attempts[301]?.fields).toEqual([1])
  })
})
