import { describe, expect, it } from 'vitest'
import { findTopics, type FinderMode } from './finder'
import { topicsById } from '../../content/catalog'
import { sets } from '../../content/sets'
import { sectionOfTopic } from '../../content/sections'
import { trialResult } from '../interactive/experiments'

const find = (query: string, mode: FinderMode = 'problems') => findTopics({ query, mode })

describe('problem finder and sets', () => {
  it('finds an author with either apostrophe and accepts words in another order', () => {
    for (const text of ["D'Souza", 'D’Souza', 'library author', 'author library']) {
      expect(find(text).map(t => t.id)).toContain(234)
    }
    expect(find('noSuchTopicAnywhere')).toEqual([])
    expect(find('the 9 am reminder arrives at ten')[0]?.id).toBe(711)
    expect(find('निशा').map(t => t.id)).toContain(712)
  })
  it('respects experiment and design filters without requiring the full lesson', () => {
    expect(find('', 'bosses')).toHaveLength(40)
    expect(find('', 'experiments').every(t => !!t.experiment)).toBe(true)
    const result = findTopics({ query: 'payment', course: 'backend', mode: 'experiments' })
    expect(result.length).toBeGreaterThan(0)
    expect(result.every(t => sectionOfTopic(t.id) === 'backend')).toBe(true)
    expect(result.some(t => t.id === 224 && t.experiment?.step === 1)).toBe(true)
  })
  it('finds a later experiment and includes the sliders in lessons with demos', () => {
    const lab = (query: string, id: number) => find(query, 'experiments').filter(t => t.id === id).map(t => t.experiment!.step)
    expect(lab('jitter', 544)).toEqual([3])
    expect(lab('', 544)).toEqual([2, 3])
    expect(lab('', 15)).toEqual([1, topicsById.get(15)!.cardCount + 1])
    expect(find('', 'experiments')).toHaveLength([...topicsById.values()].reduce((n, t) => n + t.experiments.length, 0))
  })
  it('uses addressable sets of three different solvable problems', () => {
    expect(new Set(sets.map(s => s.slug)).size).toBe(sets.length)
    for (const set of sets) {
      expect(set.slug).toMatch(/^[a-z-]+$/)
      expect(new Set(set.steps.map(([id]) => id)).size).toBe(3)
      for (const [id] of set.steps) {
        const problem = topicsById.get(id)!.problem
        const changes = problem.actions.map((_, action) => trialResult(problem, { action }))
        expect(changes.filter(c => c.choice?.solved)).toHaveLength(1)
      }
    }
  })
  it('lists runnable SQL only, including two distinct join exercises', () => {
    const labs = find('', 'sql')
    expect(labs[0]?.id).toBe(261)
    expect(labs.every(t => t.experiment?.sql)).toBe(true)
    expect(labs.map(t => t.experiment)).toEqual(find('', 'experiments').filter(t => t.experiment?.sql).map(t => t.experiment))
    expect(find('join', 'sql').filter(t => t.id === 262)).toHaveLength(2)
    expect(find('jitter', 'sql')).toEqual([])
  })
})
