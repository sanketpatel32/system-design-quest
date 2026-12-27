import type { Topic, TopicSummary } from './types'

const loaded = new Map<number, Topic>()
const pending = new Map<number, Promise<Topic>>()

export function cachedLesson(id: number) {
  return loaded.get(id)
}

/** A failed request can be retried. A slow request cannot replace a different lesson. */
export function loadLesson(entry: TopicSummary): Promise<Topic> {
  const { id } = entry
  const current = loaded.get(id)
  if (current) return Promise.resolve(current)
  const existing = pending.get(id)
  if (existing) return existing
  const request = fetch(entry.file).then(async response => {
    if (!response.ok) throw new Error(`Lesson ${id} returned HTTP ${response.status}`)
    const topic: Topic = await response.json()
    if (topic?.id !== id || topic.slug !== entry.slug || topic.cards?.length !== entry.cardCount ||
        topic.questions?.length !== entry.questions.length ||
        topic.questions.some((q, i) => q.id !== entry.questions[i]?.id)) throw new Error('Mismatched lesson')
    loaded.set(id, topic)
    return topic
  }).finally(() => pending.delete(id))
  pending.set(id, request)
  return request
}
