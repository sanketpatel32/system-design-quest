import { describe, expect, it } from 'vitest'
import { defaultPersistedState } from '../storage/schema'
import { bosses } from '../../content/numbering'
import { continueTarget, dueCardCount, suggestedOrder } from './today'

describe('home continue target', () => {
  it('starts at lesson 1 for a new learner', () => {
    const s = defaultPersistedState()
    const t = continueTarget(s, null, 'system-design')!
    expect(t.topic.id).toBe(suggestedOrder('system-design')[0]!.id)
    expect(t.cta).toBe('Start lesson')
    expect(t.resumed).toBe(false)
  })
  it('resumes the topic touched last, mid quiz', () => {
    const s = defaultPersistedState()
    const topic = suggestedOrder('system-design')[5]!
    s.quizAttempts[`topic-${topic.id}`] = { hearts: 3, answers: {}, completed: false, results: { [topic.questions[0]!.id]: true } }
    const t = continueTarget(s, { id: topic.id, where: 'quiz', at: '' }, 'system-design')!
    expect(t.topic.id).toBe(topic.id)
    expect(t.cta).toBe('Continue quiz')
    expect(t.detail).toContain('question 2 of')
    expect(t.to).toBe(`/quiz/${topic.slug}`)
  })
  it('includes the interactive card and sends a finished quiz to its result', () => {
    const s = defaultPersistedState()
    const topic = suggestedOrder('system-design').find((t) => t.hasPractice)!
    const last = { id: topic.id, where: 'lesson' as const, at: '' }
    s.lessonProgress[topic.id] = { card: 0, viewed: false, updatedAt: '' }
    expect(continueTarget(s, last, 'system-design')!.detail).toContain('card 1 of')
    s.lessonProgress[topic.id] = { card: 1, viewed: false, updatedAt: '' }
    expect(continueTarget(s, last, 'system-design')!.detail).toContain(`card 2 of ${topic.cardCount + 1}`)
    const results = Object.fromEntries(topic.questions.map((q) => [q.id, false]))
    s.quizAttempts[`topic-${topic.id}`] = { hearts: 0, answers: {}, completed: false, results }
    expect(continueTarget(s, last, 'system-design')!.cta).toBe('See results')
  })
  it('opens a boss fight after its brief', () => {
    const s = defaultPersistedState()
    const boss = bosses[0]!
    s.lessonProgress[boss.id] = { card: boss.cardCount - 1, viewed: true, updatedAt: '' }
    expect(continueTarget(s, { id: boss.id, where: 'lesson', at: '' }, 'system-design')!.to).toBe(`/boss/${boss.slug}`)
  })
  it('skips a cleared last topic and suggests the next lesson', () => {
    const s = defaultPersistedState()
    const [a, b] = suggestedOrder('system-design')
    s.topicProgress[a!.id] = { completed: true, bestScorePercent: 100, attempts: 1, firstClearXpAwarded: true }
    expect(continueTarget(s, { id: a!.id, where: 'quiz', at: '' }, 'system-design')!.topic.id).toBe(b!.id)
  })
  it('counts due flashcards only for studied topics', () => {
    const s = defaultPersistedState()
    expect(dueCardCount(s)).toBe(0)
    const t = suggestedOrder('frontend')[0]!
    s.lessonProgress[t.id] = { card: 1, viewed: true, updatedAt: '' }
    expect(dueCardCount(s)).toBe(t.flashcards.length)
  })
})
