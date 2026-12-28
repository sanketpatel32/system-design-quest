import { allTopics } from '../../content/catalog'
import { sets } from '../../content/sets'
import { courseName, type SectionId } from '../../content/sections'

/** Tab titles: "Where to cache · System Design · Learning Quest", "Quiz: TLS handshake · Networking · Learning Quest", "Page not found · …" */
export function pageTitle(pathname: string, section: SectionId | null | undefined, mode?: string | null): string {
  const quest = section ? courseName(section) + ' · Learning Quest' : 'Learning Quest'
  const [, kind, slug] = pathname.split('/')
  let decoded = slug
  try { if (slug) decoded = decodeURIComponent(slug) } catch { /* A partial URL is a missing page. */ }
  const topic = decoded ? allTopics.find((t) => t.slug === decoded) : undefined
  const fixed: Record<string, string> = { play: 'Quick play', revision: 'Review', 'cheat-sheet': 'Cheat sheet', interview: 'Interview practice', settings: 'Settings' }
  let page: string | null
  if (pathname === '/') return 'All sections · Learning Quest'
  if (pathname === '/find') return finderTitle(mode) + ' · Learning Quest'
  if (kind === 'sets') return (sets.find(s => s.slug === slug)?.title ?? 'Sets of 3') + ' · Learning Quest'
  if (kind === 's') page = null
  else if (kind && fixed[kind] && !slug) page = fixed[kind]!
  else if (kind === 'topic' && topic) page = topic.title
  else if (kind === 'quiz' && topic) page = `Quiz: ${topic.title}`
  else if (kind === 'boss' && topic) page = `Boss fight: ${topic.title}`
  else page = 'Page not found'
  return page ? `${page} · ${quest}` : quest
}

export function finderTitle(mode?: string | null) {
  switch (mode) {
    case 'experiments': return 'Labs'
    case 'sql': return 'SQL practice'
    case 'bosses': return 'Boss fights'
    default: return 'Find a problem'
  }
}
