import type { Topic, TopicSummary } from '../../content/types.ts'

/** Small seeded RNG so a round is stable across re-renders (and testable) */
export function rng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const words = (s?: string) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0)

/** Reading time for the cards (about 200 words a minute), rounded up, at least 1 */
export function readingMinutes(topic: Pick<Topic, 'cards'> | Pick<TopicSummary, 'minutes'>) {
  if ('minutes' in topic) return topic.minutes
  const w = topic.cards.reduce((n, c) => n + words(c.title) + words(c.body) + words(c.note) + (c.steps ?? []).reduce((a, s) => a + words(s), 0), 0)
  return Math.max(1, Math.ceil(w / 200))
}

/** Longest run of consecutive trues */
export function bestRun(results: boolean[]) {
  let best = 0
  let run = 0
  for (const r of results) {
    run = r ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** The feedback already says whether the answer was correct. Show a run only when it adds information. */
export function byteReaction(combo: number) {
  return combo >= 3 ? `${combo} in a row!` : ''
}

/** Questions in a quick-play round */
export const ROUND_SIZE = 8

export type PlayItem = { topicId: number; topicSlug: string; topicTitle: string; question: TopicSummary['questions'][number] }

// One introductory question per course. Keep the rest of a mixed round varied.
const introductions = [1, 801, 224, 241, 261, 281, 301, 321]

export function warmupTopics(topics: TopicSummary[]) {
  return topics.filter(t => introductions.includes(t.id))
    .map(t => ({ ...t, questions: t.questions.filter(q => q.type === 'multiple_choice').slice(0, 1) }))
    .filter(t => t.questions.length)
}

/** One question per topic. Chapter recaps include every topic in the chapter. */
export function pickRound(topics: TopicSummary[], count: number, seed: string): PlayItem[] {
  const r = rng(seed)
  const pool = topics.filter((t) => t.kind !== 'boss' && t.questions.length > 0)
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  if (pool.length > count) {
    const first = warmupTopics(shuffled)[0]
    if (first) {
      shuffled.splice(shuffled.findIndex(t => t.id === first.id), 1)
      shuffled.unshift(first)
    }
  }
  return shuffled.slice(0, count).map((t) => ({
    topicId: t.id,
    topicSlug: t.slug,
    topicTitle: t.title,
    question: t.questions[Math.floor(r() * t.questions.length)]!,
  }))
}

/** Long cards read better as two short paragraphs; split at a sentence break near the middle (text unchanged) */
export function paragraphs(body: string): string[] {
  const words = body.trim().split(/\s+/).length
  // On a phone 40 words already occupy about ten lines. Keep the break
  // between complete sentences and avoid leaving a tiny fragment on its own.
  if (words < 40) return [body]
  const parts = body.split(/(?<=[.!?])\s+(?=[A-Z])/)
  // Re-join pieces that were split after an abbreviation
  const sentences: string[] = []
  for (const part of parts) {
    const prev = sentences[sentences.length - 1]
    if (prev && /\b(e\.g|i\.e|vs|etc|approx|Dr|Mr|Ms|St|No)\.$/i.test(prev)) sentences[sentences.length - 1] = `${prev} ${part}`
    else sentences.push(part)
  }
  if (sentences.length < 3) return [body]
  let best = 1
  let bestGap = Infinity
  let count = 0
  for (let i = 0; i < sentences.length - 1; i++) {
    count += sentences[i]!.split(/\s+/).length
    const gap = Math.abs(count - words / 2)
    if (gap < bestGap) { bestGap = gap; best = i + 1 }
  }
  if (bestGap > words / 2 - 9) return [body]
  return [sentences.slice(0, best).join(' '), sentences.slice(best).join(' ')]
}

