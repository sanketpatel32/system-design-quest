import { describe, expect, it } from 'vitest'
import { fullCatalog } from '../test/topics'
import { allTopics } from './catalog'
import { readingMinutes } from '../lib/fun/fun'

describe('course index', () => {
  it('preserves every route, question, experiment, review card and prerequisite in order', () => {
    expect(allTopics).toHaveLength(fullCatalog.length)
    for (const [i, t] of fullCatalog.entries()) {
      const entry = allTopics[i]!
      expect([entry.id, entry.slug, entry.title, entry.kind, entry.region]).toEqual([t.id, t.slug, t.title, t.kind, t.region])
      expect(entry.questions.map(q => [q.id, q.type])).toEqual(t.questions.map(q => [q.id, q.type]))
      expect(entry.problem).toEqual(t.problem)
      expect(entry.cardCount).toBe(t.cards.length)
      expect(entry.hasPractice).toBe(!!t.interactive)
      expect(entry.experiments.length, t.slug).toBeGreaterThan(0)
      expect(entry.experiments).toHaveLength(t.cards.filter((c, i) => c.demo || c.rehearsal || (i === 2 && t.boss)).length + Number(t.interactive?.kind === 'slider'))
      for (const experiment of entry.experiments) {
        const i = experiment.step - 1
        const card = t.cards[i]
        expect(card ? !!(card.demo || card.rehearsal || (t.boss && i === 2)) : i === t.cards.length && t.interactive?.kind === 'slider').toBe(true)
        expect(experiment.kind === 'rehearsal').toBe(!!card?.rehearsal)
        expect(experiment.kind === 'trace').toBe(!!t.boss && i === 2)
        expect(experiment.title).toBe(card?.title ?? t.interactive?.title)
        expect(experiment.concepts).toEqual(card?.teaches)
      }
      expect(entry.minutes).toBe(readingMinutes(t))
      expect(entry.prereqIds).toEqual(t.boss?.prerequisiteTopicIds ?? t.prereqIds)
      expect(entry.flashcards).toEqual(t.flashcards)
      expect(entry.takeaways).toEqual(t.deep?.takeaways)
      expect(entry.seeAlso?.map(x => x.topicId)).toEqual(t.seeAlso?.map(x => x.topicId))
    }
  })
  it('keeps detailed lessons off the initial request', () => {
    expect(JSON.stringify(allTopics).length).toBeLessThan(JSON.stringify(fullCatalog).length / 4)
    expect(allTopics.some(t => 'cards' in t || 'deep' in t || 'bossStages' in t)).toBe(false)
  })
})
