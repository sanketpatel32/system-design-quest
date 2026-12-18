import { allTopics, topicsById } from '../../content/catalog'
import { chapterPosition, nextInCourse } from '../../content/chapters'
import { LESSON_N } from '../../content/numbering'
import { sectionOfTopic, sectionTopics, type SectionId } from '../../content/sections'
import type { Topic } from '../../content/types'
import type { PersistedState } from '../storage/schema'
import { isDue } from '../srs/scheduler'
import type { LastTopic } from './practice'

type Progress = Pick<PersistedState, 'topicProgress' | 'lessonProgress' | 'quizAttempts'>

const answered = (s: Progress, id: number) => Object.keys(s.quizAttempts[`topic-${id}`]?.results ?? {}).length

/** Home and Review both count cards only after reading a lesson or trying its quiz. */
export function studiedTopics(s: Progress): Topic[] {
  return allTopics.filter((t) => s.topicProgress[t.id]?.completed || s.lessonProgress[t.id]?.viewed || answered(s, t.id) > 0)
}

export function dueCardCount(s: Progress & Pick<PersistedState, 'srs'>, now = new Date()): number {
  let n = 0
  for (const t of studiedTopics(s)) {
    for (const f of t.flashcards) {
      const st = s.srs.find((x) => x.topicId === t.id && x.flashcardId === f.id)
      if (!st || isDue(st.dueAt, now)) n++
    }
  }
  return n
}

/** Suggested order: the numbered System Design lessons, otherwise the section's own order */
export function suggestedOrder(section: SectionId): Topic[] {
  if (section !== 'system-design') return sectionTopics(section)
  return [...LESSON_N.keys()].map((id) => topicsById.get(id)).filter((t): t is Topic => Boolean(t))
}

export type ContinueTarget = { topic: Topic; to: string; cta: string; detail: string; resumed: boolean }

/**
 * What Continue on home should open: the topic the learner was last in (if not cleared yet),
 * else the next suggested lesson in the section they used last.
 */
export function continueTarget(s: Progress, last: LastTopic | null, section: SectionId): ContinueTarget | null {
  const lastTopic = last && sectionOfTopic(last.id) === section ? topicsById.get(last.id) : undefined
  const topic = lastTopic && !s.topicProgress[lastTopic.id]?.completed
    ? lastTopic
    : nextInCourse(section, lastTopic?.id, (id) => Boolean(s.topicProgress[id]?.completed))
      ?? suggestedOrder(section).find((t) => !s.topicProgress[t.id]?.completed)
  if (!topic) return null
  return lessonTarget(s, topic)
}

/** Keep the resume destination, next question and card count identical on Home and the map. */
export function lessonTarget(s: Progress, topic: Topic): ContinueTarget {
  const results = s.quizAttempts[`topic-${topic.id}`]?.results ?? {}
  const next = topic.questions.findIndex((q) => !(q.id in results))
  const lp = s.lessonProgress[topic.id]
  const cardCount = topic.cards.length + (topic.interactive ? 1 : 0)
  if (topic.kind === 'boss') {
    if (lp?.viewed) return { topic, to: `/boss/${topic.slug}`, cta: 'Enter boss fight', detail: 'Lesson read · the boss fight is next', resumed: true }
  } else {
    const to = `/quiz/${topic.slug}`
    if (next < 0) return { topic, to, cta: 'See results', detail: 'Quiz finished · review your answers or try again', resumed: true }
    if (answered(s, topic.id)) return { topic, to, cta: 'Continue quiz', detail: `Quiz in progress · question ${next + 1} of ${topic.questions.length} is next`, resumed: true }
    if (lp?.viewed) return { topic, to, cta: 'Take the quiz', detail: 'Lesson read · the quiz is next', resumed: true }
  }
  const to = `/topic/${topic.slug}`
  if (lp && lp.card > 0) return { topic, to, cta: 'Continue lesson', detail: `Lesson in progress · card ${lp.card + 1} of ${cardCount}`, resumed: true }
  const position = chapterPosition(topic)
  if (position) return { topic, to, cta: 'Start lesson', detail: `${position} · ${cardCount} cards, then ${topic.questions.length} questions`, resumed: false }
  const sec = sectionOfTopic(topic.id)
  const pos = suggestedOrder(sec).findIndex((t) => t.id === topic.id)
  const activity = topic.kind === 'boss' ? 'a boss fight' : `${topic.questions.length} questions`
  return { topic, to, cta: 'Start lesson', detail: `${cardCount} cards, then ${activity}${pos >= 0 ? ` · lesson ${pos + 1}` : ''}`, resumed: false }
}
