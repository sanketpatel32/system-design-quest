import { type ReactNode, useId, useRef, useState } from 'react'
import { PageHero } from '../components/ui/PageHero'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { SECTIONS, SECTION_BY_ID, questName, pageSection, sectionPalette, sectionTopics, type SectionId } from '../content/sections'
import { chapterForTopic, chapterPosition, chaptersFor } from '../content/chapters'
import { topicLabel } from '../content/numbering'
import { topicsById } from '../content/catalog'

const PATTERNS: [string, string, string, number][] = [
  ['Cache-aside', 'Read-heavy data that can be briefly stale', 'Stampedes on expiry, invalidation on writes', 16],
  ['CDN', 'Static and media content for users across India', 'Purging, cache keys, private content', 19],
  ['Read replicas', 'Reads outgrow one primary', 'Replication lag: read-your-writes', 28],
  ['Sharding', 'One node runs out of storage or write/read throughput', 'Hot keys, cross-shard queries, resharding', 30],
  ['Queue + workers', 'Spiky writes, slow side effects', 'Duplicates (at-least-once), retries, ordering, backlog growth', 36],
  ['Idempotency keys', 'Client retries on payments (UPI) or orders', 'Atomic key insert, key expiry', 40],
  ['Rate limiting', 'Protect APIs from abuse and overload', 'Per-user vs global limits, distributed counters', 41],
  ['Circuit breaker', 'A dependency is slow or failing', 'Fallback behaviour, tuning thresholds', 53],
  ['Saga', 'A workflow spans several services', 'Compensations, visibility of in-between states', 43],
  ['Outbox + CDC', 'Update a DB and publish an event reliably', 'Relay lag, duplicate events', 44],
]

const SOURCES: [string, string][] = [
  ['Google SRE Book: Availability table and error budgets', 'https://sre.google/sre-book/availability-table/'],
  ['Jeff Dean: Latency numbers every programmer should know', 'https://gist.github.com/jboner/2841832'],
  ['AWS Well-Architected: Reliability pillar', 'https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html'],
  ['Designing Data-Intensive Applications (Kleppmann), ch. 5–9', 'https://dataintensive.net/'],
]

function Sheet({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  const heading = useId()
  return (
    <section className={`panel min-w-0 p-5 ${className}`} aria-labelledby={heading}>
      <h2 id={heading} className="font-display text-xl text-chalk mb-3">{title}</h2>
      {children}
    </section>
  )
}

function Row({ k, v, approx }: { k: ReactNode; v: ReactNode; approx?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b-2 border-paper-3 py-2 last:border-0 text-[0.9375rem]">
      <dt className="min-w-0 text-dim font-bold">{k}</dt>
      <dd className={`ml-auto tabular-nums text-right ${approx ? 'text-lilac-ink font-extrabold' : 'text-chalk font-semibold'}`}>{v}</dd>
    </div>
  )
}

/** Non-System-Design sections: one card per topic, built from each lesson's takeaways */
function SectionSheet({ id }: { id: SectionId }) {
  const s = SECTION_BY_ID.get(id)!
  const pal = sectionPalette(id)
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const chapters = chaptersFor(id)
  const [params, setParams] = useSearchParams()
  const chapter = chapters.find((c) => c.id === params.get('chapter'))?.id
  const setChapter = (value: string) => {
    const next = new URLSearchParams(params)
    next.set('s', id)
    if (value) next.set('chapter', value)
    else next.delete('chapter')
    setParams(next, { replace: true })
  }
  const topics = sectionTopics(id).filter((t) => t.deep?.takeaways?.length && (!chapter || chapterForTopic(t.id)?.id === chapter))
  const results = needle ? topics.filter((t) => [t.title, chapterForTopic(t.id)?.title ?? '', ...t.deep!.takeaways].some((text) => text.toLowerCase().includes(needle))) : topics
  return (
    <div className="space-y-5">
      <PageHero meta="Reference card" title={`${questName(id)} cheat sheet`} icon="cheat" tone="purple">
        The key takeaways from every {s.name} lesson on one page. Open a lesson for the reasoning and sources.
      </PageHero>
      <div>
        {chapters.length > 0 && (
          <select className="field mb-3 w-full" value={chapter ?? ''} aria-label="Chapter" onChange={(e) => setChapter(e.target.value)}>
            <option value="">All chapters</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.number}. {c.title}</option>)}
          </select>
        )}
        <input ref={search} type="search" className="field w-full" aria-label="Search lessons and takeaways" placeholder="Search lessons and takeaways" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mt-1 flex min-h-11 items-center justify-between gap-2">
          <p role="status" className="text-sm font-bold text-dim">
            {results.length ? `${results.length} ${results.length === 1 ? 'lesson' : 'lessons'}` : 'No matches. Try a shorter phrase.'}
          </p>
          {query && <button type="button" className="btn-text shrink-0" onClick={() => { setQuery(''); search.current?.focus() }}>Clear search</button>}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2" data-testid={`cheat-${id}`}>
        {results.map((t) => (
          <section key={t.id} className="panel min-w-0 p-5" style={{ borderTop: `4px solid ${pal.bright}` }}>
            <h2 className="font-display text-lg text-chalk mb-2">
              <Link to={`/topic/${t.slug}`} className="-my-2.5 block py-2.5 hover:underline"><span style={{ color: pal.deep }}>{chapterPosition(t) ?? topicLabel(t.id)}</span> {t.title}</Link>
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-[0.9375rem] text-chalk">
              {t.deep!.takeaways.map((k) => <li key={k}>{k}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

export function CheatSheetPage() {
  // The logo switcher picks the section (?s=…); without one, the sheet follows the last section visited
  const id = pageSection(useLocation().search)
  if (!id) return (
    <div className="space-y-5">
      <PageHero meta="All sections" title="Choose a cheat sheet" icon="cheat" tone="purple">Pick a course to review its key ideas.</PageHero>
      <div className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((s) => <Link key={s.id} to={`/cheat-sheet?s=${s.id}`} className="panel p-5 font-display text-lg text-chalk hover:underline">{s.name}</Link>)}
      </div>
    </div>
  )
  if (id !== 'system-design') return <SectionSheet key={id} id={id} />
  return (
    <div className="space-y-5">
      <PageHero meta="Reference card · numbers and patterns" title="System Design Quest cheat sheet" icon="cheat" tone="purple">
        Exact values in plain text, interview shortcuts highlighted. Say which one you are using out loud.
      </PageHero>

      <div className="grid gap-4 md:grid-cols-2">
        <Sheet title="Time and throughput">
          <dl>
            <Row k="1 day" v="86,400 s" />
            <Row k="1M requests/day ÷ 86,400" v="≈ 11.6/s (call it 12)" />
            <Row k="Rougher shortcut: 1 day ≈ 10⁵ s" v="1M/day ≈ 10/s" approx />
            <Row k="100M requests/day" v="≈ 1,160/s average" />
            <Row k="Peak" v="average × peak factor" />
          </dl>
          <p className="text-xs text-dim mt-2">
            The 10⁵ shortcut undercounts by about 14%; fine for orders of magnitude, say so out loud. Peak factors are a workload
            assumption you state, not a constant: a steady B2B API may peak at 2×, an IPL final or a flash sale far higher.
          </p>
        </Sheet>

        <Sheet title="Worked storage and bandwidth">
          <dl>
            <Row k="10M new posts/day × 1 KB" v="10 GB/day ≈ 3.65 TB/year" />
            <Row k="× 3 replicas" v="≈ 11 TB/year raw" />
            <Row k="1M image views/day × 200 KB" v="200 GB/day egress" />
            <Row k="200 GB ÷ 86,400 s" v="≈ 2.3 MB/s ≈ 19 Mbit/s average" />
          </dl>
          <p className="text-xs text-dim mt-2">Decimal units: KB = 10³, MB = 10⁶, GB = 10⁹, TB = 10¹². Binary KiB = 2¹⁰ etc.; 1 byte = 8 bits.</p>
        </Sheet>

        <Sheet title="Availability math">
          <dl>
            <Row k="99.9% per year" v="≈ 8.76 h downtime" />
            <Row k="99.99% per year" v="≈ 52.6 min downtime" />
            <Row k="Serial A then B" v="A × B (e.g. 0.999 × 0.999 ≈ 0.998)" />
            <Row k="Parallel, either works" v="1 − (1 − A)(1 − B)" />
          </dl>
          <p className="text-xs text-dim mt-2">Both formulas assume failures are independent. Shared power, deploys or a region outage break that assumption.</p>
        </Sheet>

        <Sheet title="Illustrative latencies">
          <dl>
            <Row k="L1 cache reference" v="~1 ns" />
            <Row k="Main memory reference" v="~100 ns" />
            <Row k="Redis GET in the same zone" v="~0.5–1 ms" />
            <Row k="SSD random read" v="~100 µs" />
            <Row k="Round trip within a region" v="~1 ms" />
            <Row k="Mumbai ↔ Singapore round trip" v="~60 ms" />
            <Row k="Mumbai ↔ US East round trip" v="~200 ms" />
          </dl>
          <p className="text-xs text-dim mt-2">Orders of magnitude for reasoning, not SLAs; measure your own system.</p>
        </Sheet>

        <Sheet title="Pattern → use case" className="md:col-span-2">
          <table className="block w-full text-[0.9375rem] text-left md:table">
            <thead className="hidden md:table-header-group">
              <tr className="text-dim border-b border-[var(--color-rail)]">
                <th scope="col" className="py-2 pr-4 font-normal">Pattern</th>
                <th scope="col" className="py-2 pr-4 font-normal">Reach for it when</th>
                <th scope="col" className="py-2 pr-4 font-normal">Watch out for</th>
                <th scope="col" className="py-2 font-normal">Lesson</th>
              </tr>
            </thead>
            <tbody className="block text-chalk align-top md:table-row-group">
              {PATTERNS.map(([p, u, w, id]) => {
                const topic = topicsById.get(id)
                return (
                  <tr key={p} className="block border-b-2 border-paper-3 py-2 last:border-0 md:table-row md:py-0">
                    <th scope="row" className="block py-0.5 pr-4 font-display md:table-cell md:py-2">{p}</th>
                    <td className="block py-0.5 pr-4 font-bold text-chalk md:table-cell md:py-2">{u}</td>
                    <td className="block py-0.5 pr-4 text-dim md:table-cell md:py-2">{w}</td>
                    <td className="block py-0.5 md:table-cell md:py-2">
                      {topic && (
                        <Link className="inline-flex min-h-[44px] items-center font-bold text-teal underline-offset-2 hover:underline md:min-h-0" to={`/topic/${topic.slug}`}>
                          {topic.title}
                        </Link>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Sheet>

        <Sheet title="Sources" className="md:col-span-2">
          <ul className="text-sm sm:space-y-1.5">
            {SOURCES.map(([title, url]) => (
              <li key={url}>
                <a className="inline-flex min-h-[44px] items-center text-chalk underline underline-offset-2 hover:text-teal font-bold sm:min-h-0" href={url} target="_blank" rel="noreferrer">{title}</a>
              </li>
            ))}
          </ul>
        </Sheet>
      </div>
    </div>
  )
}
