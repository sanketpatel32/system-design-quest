import type { Topic, TopicSummary } from './types.ts'
import { readingMinutes } from '../lib/fun/fun.ts'

/** The picker, lesson shortcuts and problem finder point at the same steps. */
export function experimentsFor(t: Topic): TopicSummary['experiments'] {
  const experiments: TopicSummary['experiments'] = []
  t.cards.forEach((card, i) => {
    const kind = card.rehearsal ? 'rehearsal' : i === 2 && t.boss ? 'trace' : undefined
    if (card.demo || kind) experiments.push({
      step: i + 1, title: card.title, concepts: card.teaches, sql: card.demo === 'sql' || undefined, kind,
    })
  })
  if (t.interactive?.kind === 'slider') experiments.push({ step: t.cards.length + 1, title: t.interactive.title })
  return experiments
}

export function summarise(t: Topic, file: string): TopicSummary {
  return {
    id: t.id, title: t.title, slug: t.slug, kind: t.kind, region: t.region, file,
    problem: t.problem, flashcards: t.flashcards, experiments: experimentsFor(t),
    questions: t.questions.map(({ id, type }) => ({ id, type })),
    prereqIds: t.boss?.prerequisiteTopicIds ?? t.prereqIds,
    cardCount: t.cards.length, hasPractice: !!t.interactive, minutes: readingMinutes(t),
    seeAlso: t.seeAlso?.map(({ topicId }) => ({ topicId })),
    takeaways: t.deep?.takeaways,
  }
}
