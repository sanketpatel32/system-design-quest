import { describe, expect, it } from 'vitest'
import { allTopics, topicsById } from './catalog'
import { chapterPlan } from './chapterPlan'
import { chapterForTopic, chaptersFor, nextInCourse } from './chapters'
import { SECTIONS, sectionTopics } from './sections'
import { continueTarget } from '../lib/fun/today'
import { defaultPersistedState } from '../lib/storage/schema'

describe('course chapters', () => {
  for (const s of SECTIONS.filter((s) => s.regionIds.some((r) => chapterPlan[r]))) {
    it(`${s.name} covers every published lesson once and respects prerequisites`, () => {
      const chapters = chaptersFor(s.id)
      const ids = chapters.flatMap((c) => c.topics.map((t) => t.id))
      expect(ids).toEqual(sectionTopics(s.id).map((t) => t.id))
      expect(ids).toEqual(s.regionIds.flatMap((r) => chapterPlan[r]!.flatMap((c) => c.ids)))
      expect([...ids].sort()).toEqual(allTopics.filter((t) => s.regionIds.includes(t.region)).map((t) => t.id).sort())
      for (const c of chapters) {
        expect(c.topics.length).toBeGreaterThanOrEqual(2)
        expect(c.topics.length).toBeLessThanOrEqual(5)
        for (const t of c.topics) {
          expect(chapterForTopic(t.id)).toBe(c)
          for (const p of t.prereqIds) {
            if (topicsById.get(p)?.region === t.region) expect(ids.indexOf(p), `${p} before ${t.id}`).toBeLessThan(ids.indexOf(t.id))
          }
        }
      }
    })
  }

  it('finishes the chosen chapter, moves forward and wraps to earlier gaps', () => {
    const [first, second, third] = chaptersFor('frontend')
    const last = second!.topics.at(-1)!.id
    expect(nextInCourse('frontend', last, (id) => id === last)).toBe(second!.topics[0])
    expect(nextInCourse('frontend', last, (id) => chapterForTopic(id) === second)).toBe(third!.topics[0])
    expect(nextInCourse('frontend', last, (id) => chapterForTopic(id) !== first)).toBe(first!.topics[0])
  })

  it('never sends a learner to another course, even after finishing everything', () => {
    const s = defaultPersistedState()
    const last = { id: 1, where: 'lesson' as const, at: '' }
    const course = sectionTopics('frontend')
    expect(continueTarget(s, last, 'frontend')?.topic).toBe(course[0])
    for (const t of course) s.topicProgress[t.id] = { completed: true, attempts: 1, bestScorePercent: 100, firstClearXpAwarded: true }
    expect(continueTarget(s, last, 'frontend')).toBeNull()
  })
})
