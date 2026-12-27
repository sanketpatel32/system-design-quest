import { topicsById } from './catalog'
import { chapterPlan } from './chapterPlan'
import { SECTIONS, type SectionId } from './sections'
import type { TopicSummary } from './types'

export type Chapter = { id: string; title: string; goal: string; number: number; topics: TopicSummary[] }

const bySection = new Map<SectionId, Chapter[]>()
const byTopic = new Map<number, Chapter>()
for (const section of SECTIONS) {
  const plans = section.regionIds.flatMap((region) => chapterPlan[region] ?? [])
  const chapters = plans.map(({ ids, title, goal }, i) => {
    const topics = ids.map((id) => topicsById.get(id)).filter((t): t is TopicSummary => Boolean(t))
    const chapter = { id: `${section.id}-${i + 1}`, number: i + 1, title, goal, topics }
    for (const topic of topics) byTopic.set(topic.id, chapter)
    return chapter
  })
  bySection.set(section.id, chapters)
}

export const chaptersFor = (section: SectionId) => bySection.get(section) ?? []
export const chapterForTopic = (id: number) => byTopic.get(id)

export function chapterPosition(topic: Pick<TopicSummary, 'id'>) {
  const chapter = chapterForTopic(topic.id)
  if (!chapter) return null
  const index = chapter.topics.findIndex(t => t.id === topic.id)
  return `Chapter ${chapter.number} · Lesson ${index + 1} of ${chapter.topics.length}`
}

// Finish a chapter started out of order, then move forward and finally wrap to earlier gaps.
export function nextInCourse(section: SectionId, last: number | undefined, cleared: (id: number) => boolean) {
  const chapters = chaptersFor(section)
  const start = last ? chapters.findIndex((chapter) => chapter === chapterForTopic(last)) : 0
  const offset = Math.max(0, start)
  for (let i = 0; i < chapters.length; i++) {
    const next = chapters[(offset + i) % chapters.length]!.topics.find((t) => !cleared(t.id))
    if (next) return next
  }
}
