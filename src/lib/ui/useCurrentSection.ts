import { useLocation } from 'react-router-dom'
import { sectionOfTopic, isSectionId, pageSection, type SectionId } from '../../content/sections'
import { allTopics } from '../../content/catalog'

/** Which section the current page belongs to, if any */
export function useCurrentSection(): SectionId | null {
  const { pathname, search } = useLocation()
  if (pathname === '/play') {
    const id = new URLSearchParams(search).get('s') ?? undefined
    return isSectionId(id) ? id : null
  }
  if (pathname === '/cheat-sheet') return pageSection(search)
  if (pathname === '/revision') return new URLSearchParams(search).get('s') === 'all' ? null : pageSection(search)
  const m = /^\/(s|topic|quiz|boss)\/([^/]+)/.exec(pathname)
  if (!m) return null
  if (m[1] === 's') return isSectionId(m[2]) ? m[2] : null
  const slug = m[2]!
  const t = allTopics.find((x) => x.slug === slug)
  return t ? sectionOfTopic(t.id) : null
}
