import { describe, expect, it } from 'vitest'
import { allTopics } from '../../content/catalog'
import { bestRun, byteReaction, pickRound, readingMinutes, warmupTopics } from './fun'

describe('fun helpers', () => {
  it('reading time is at least a minute and grows with words', () => {
    expect(readingMinutes({ cards: [] })).toBe(1)
    const long = { cards: [{ id: 'a', kind: 'text' as const, title: 'T', body: 'word '.repeat(450) }] }
    expect(readingMinutes(long)).toBe(3)
    for (const t of allTopics) expect(readingMinutes(t)).toBeGreaterThanOrEqual(1)
  })
  it('best run counts the longest streak of correct answers', () => {
    expect(bestRun([])).toBe(0)
    expect(bestRun([true, true, false, true, true, true, false])).toBe(3)
  })
  it('Byte marks a run without duplicating ordinary answer feedback', () => {
    expect(byteReaction(3)).toBe('3 in a row!')
    expect(byteReaction(6)).toBe('6 in a row!')
    expect(byteReaction(0)).toBe('')
    expect(byteReaction(1)).toBe('')
  })
  it('opens a mixed round with a short multiple-choice question from the warm-up', () => {
    const openers = warmupTopics(allTopics).map(t => t.questions[0]!.id)
    expect(openers).toHaveLength(8)
    for (let i = 0; i < 30; i++) {
      expect(openers).toContain(pickRound(allTopics, 8, String(i))[0]!.question.id)
    }
  })
  it('a round mixes distinct non-boss topics and is stable for a seed', () => {
    const a = pickRound(allTopics, 8, 's1')
    expect(a).toHaveLength(8)
    expect(new Set(a.map((x) => x.topicId)).size).toBe(8)
    expect(a.every((x) => allTopics.find((t) => t.id === x.topicId)!.kind !== 'boss')).toBe(true)
    expect(pickRound(allTopics, 8, 's1').map((x) => x.question.id)).toEqual(a.map((x) => x.question.id))
  })
})
