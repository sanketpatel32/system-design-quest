import { allTopics } from '../../content/catalog'
import { chapterForTopic } from '../../content/chapters'
import { SECTION_BY_ID, sectionOfTopic, type SectionId } from '../../content/sections'
import type { TopicSummary } from '../../content/types'

export type FinderMode = 'problems' | 'experiments' | 'sql' | 'bosses'
export type FinderFilter = { query: string; course?: SectionId; mode: FinderMode }

type Experiment = TopicSummary['experiments'][number]
type Result = TopicSummary & { experiment?: Experiment }
const introduction = [224, 801, 15, 243, 261, 281, 301, 321, 711, 11, 216, 540, 31, 234, 86, 94]

function words(text: string) {
  return text.toLowerCase().normalize('NFC').replace(/[’']/g, '').replace(/[^\p{L}\p{N}\p{M}₹]+/gu, ' ').trim()
}

function entry(topic: TopicSummary) {
  const section = sectionOfTopic(topic.id)
  const label = SECTION_BY_ID.get(section)!.name
  const title = words(topic.title)
  const problem = words(topic.problem.title)
  const labs = topic.experiments.map(experiment => ({
    experiment, text: words([experiment.title, experiment.sql && 'SQL SQLite', experiment.kind,
      ...(experiment.concepts ?? [])].filter(Boolean).join(' ')),
  }))
  const preview = words([topic.problem.prompt, topic.problem.caption, ...topic.problem.before,
    ...labs.map(l => l.text), label, chapterForTopic(topic.id)?.title].join(' '))
  const extra = words([topic.slug, ...topic.flashcards.map(f => f.front)].join(' '))
  const pin = introduction.indexOf(topic.id)
  return { topic, section, title, problem, preview, extra, labs, pin: pin < 0 ? introduction.length : pin }
}

// Build the small text index only on a visit to /find. Detailed lessons stay off the network.
let index: ReturnType<typeof entry>[] | undefined

export function findTopics({ course, mode, query }: FinderFilter): Result[] {
  index ??= allTopics.map(entry)
  const phrase = words(query.slice(0, 100))
  const terms = phrase ? [...new Set(phrase.split(' '))] : []
  const results: { topic: Result; pin: number; score: number }[] = []
  for (const item of index) {
    const { section, topic, title, problem, preview, extra, pin } = item
    if (course && course !== section) continue
    if (mode === 'bosses' && topic.kind !== 'boss') continue
    const activities = mode === 'sql' ? item.labs.filter(l => l.experiment.sql) : item.labs
    const showActivities = mode === 'experiments' || mode === 'sql'
    if (showActivities && !activities.length) continue
    let score = 0
    for (const term of terms) {
      if (title.includes(term) || problem.includes(term)) score += 4
      else if (preview.includes(term)) score += 2
      else if (extra.includes(term)) score++
      else { score = -1; break }
    }
    if (score < 0) continue
    if (phrase && (title === phrase || problem === phrase)) score += 20
    else if (phrase && (title.includes(phrase) || problem.includes(phrase))) score += 8
    if (showActivities) {
      // A broad query can match the whole lesson. A specific one should take
      // the learner straight to the relevant control, even on a later card.
      const labs = activities.map(lab => ({ ...lab, hits: terms.filter(t => lab.text.includes(t)).length }))
      const best = Math.max(...labs.map(lab => lab.hits))
      for (const { experiment, hits } of labs) {
        if (hits === best) results.push({ topic: { ...topic, experiment }, pin, score: score + 6 * hits })
      }
    } else results.push({ topic, pin, score })
  }
  return results.sort((a, b) => b.score - a.score || a.pin - b.pin).map(r => r.topic)
}
