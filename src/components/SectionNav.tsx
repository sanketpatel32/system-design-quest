import { Link, useLocation } from 'react-router-dom'

/** Keep lesson progress, the last attempted fix and the return route when jumping into the brief. */
export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const { pathname, search, state } = useLocation()
  return (
    <nav aria-label="On this page" className="section-nav">
      {sections.map((s) => (
        <Link
          key={s.id}
          to={{ pathname, search, hash: s.id }}
          replace
          state={state}
          className="section-chip"
        >
          {s.label}
        </Link>
      ))}
    </nav>
  )
}
