import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { PageHero } from '../components/ui/PageHero'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { SECTIONS, courseName, pageSection, sectionPalette, sectionTopics, type SectionId } from '../content/sections'
import { chapterForTopic, chapterPosition, chaptersFor } from '../content/chapters'
import { Choice, Range } from '../components/examples/LabControls'
import { fmt } from '../lib/interactive/models'
import type { TopicSummary } from '../content/types'
import { learningRegions, topicLabel } from '../content/numbering'
import { topicsById } from '../content/catalog'

const PATTERNS: [string, string, string, number][] = [
  ['Cache-aside', 'Fans keep asking for the same score.', 'How stale can the score get? What happens when the entry expires?', 16],
  ['CDN', 'The same banner travels to several cities.', 'Can visitors find the new file when the sale ends?', 19],
  ['Read replicas', 'One machine spends most of its time serving reads.', 'Can a customer see an old name just after saving a new one?', 28],
  ['Sharding', 'One writer cannot keep up with the sale.', 'Could one city or shop receive most of the writes?', 30],
  ['Queue and workers', 'An email delays order confirmation.', 'Can a worker deliver the same receipt twice?', 36],
  ['Idempotency key', 'Checkout may retry after a lost reply.', 'What if the same key arrives with a different basket?', 40],
  ['Rate limit', 'One caller could take the entire allowance.', 'Does adding another server create a second allowance?', 41],
  ['Circuit breaker', 'Repeated calls to a failing dependency fill the queue.', 'Which calls will test recovery? What will the customer see?', 53],
  ['Saga', 'The flight and hotel each confirm separately.', 'Which reservation would you release first after a decline?', 43],
  ['Transactional outbox', 'A paid order must reach the warehouse.', 'How will the warehouse recognise a repeated event?', 44],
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

function CourseSheet({ id }: { id: SectionId }) {
  const pal = sectionPalette(id)
  const search = useRef<HTMLInputElement>(null)
  const [initial, setParams] = useSearchParams()
  const [params, setFilters] = useState(initial)
  const query = (params.get('q') ?? '').slice(0, 100)
  const needle = query.toLowerCase().trim()
  const chapters = chaptersFor(id)
  const design = id === 'system-design'
  const modes = [
    ...(design ? [['numbers', 'Quick maths']] as const : []),
    ['points', 'Key points'], ['recall', 'Test yourself'],
  ] as const
  const mode = modes.find(([key]) => key === params.get('mode'))?.[0] ?? modes[0]![0]
  const groups = design ? learningRegions.map((r, i) => ({ id: r.id, title: r.name, number: i + 1 })) : chapters
  const group = groups.find(c => c.id === params.get('chapter'))
  const apply = (key: string, value: string, firstCard?: string) => {
    const next = new URLSearchParams(params)
    next.set('s', id)
    if (value) next.set(key, value)
    else next.delete(key)
    if (firstCard) next.set('card', firstCard)
    else if (key !== 'card') next.delete('card')
    setFilters(next)
    setParams(next, { replace: true })
  }
  const topics = sectionTopics(id).filter(t => t.takeaways?.length &&
    (!group || (design ? t.region : chapterForTopic(t.id)?.id) === group.id))
  const results = needle ? topics.filter(t => [t.title, t.problem.title, chapterForTopic(t.id)?.title ?? '', ...t.takeaways!]
    .some(text => text.toLowerCase().includes(needle))) : topics
  const back = { sheetSearch: '?' + (params.toString() || 's=' + id) }
  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero meta={design ? 'Size a service or check a design choice.' : 'Look up a rule or try it from memory.'}
        title={`${courseName(id)} cheat sheet`} icon="cheat" tone="purple" />
      <div role="group" aria-label="Use the cheat sheet" className="sheet-views">
        {modes.map(([key, title]) => (
          <button key={key} type="button" aria-pressed={mode === key} onClick={() => apply('mode', key)}>
            {title}
          </button>
        ))}
      </div>
      {mode === 'numbers' ? <DesignReference /> : <>
        <div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,34%)]">
            <input ref={search} type="search" className="field w-full min-w-0 !bg-card" maxLength={100}
              aria-label="Search lessons and takeaways" placeholder="Search lessons and takeaways" value={query}
              onChange={e => apply('q', e.currentTarget.value)} />
            <select className="field min-w-0 w-full !bg-card" value={group?.id ?? ''} aria-label={design ? 'Unit' : 'Chapter'}
              onChange={e => apply('chapter', e.target.value)}>
              <option value="">{design ? 'All units' : 'All chapters'}</option>
              {groups.map(c => <option key={c.id} value={c.id}>{c.number}. {c.title}</option>)}
            </select>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-2">
            <p role="status" className="text-sm font-bold text-dim">
              {results.length ? `${results.length} ${results.length === 1 ? 'lesson' : 'lessons'}` : 'No matches. Try a shorter phrase.'}
            </p>
            {query && <button type="button" className="btn-text shrink-0 text-teal text-sm" onClick={() => { apply('q', ''); search.current?.focus() }}>Clear search</button>}
          </div>
        </div>
        {mode === 'recall' ? <Recall topics={results} card={params.get('card')} update={card => apply('card', card)} back={back} /> :
          <div className="grid gap-4 md:grid-cols-2" data-testid={`cheat-${id}`}>
            {results.map(t => (
              <section key={t.id} className="panel min-w-0 p-4 sm:p-5" style={{ borderTop: `4px solid ${pal.bright}` }}>
                <h2 className="font-display text-xl leading-tight text-chalk mb-2">
                  <Link to={`/topic/${t.slug}`} data-sheet-topic={t.slug} state={back} className="block min-h-11 hover:underline">
                    <span className="block text-sm font-extrabold mb-1" style={{ color: pal.deep }}>{chapterPosition(t) ?? topicLabel(t.id)}</span>
                    {t.title}
                  </Link>
                </h2>
                <ul className="list-disc space-y-1 pl-5 text-[1rem] text-chalk">
                  {t.takeaways!.map(k => <li key={k}>{k}</li>)}
                </ul>
                <div className="mt-2 flex gap-x-5 flex-wrap text-sm text-teal">
                  <button type="button" className="btn-text" onClick={() => apply('mode', 'recall', t.flashcards[0]!.id)}>Test me</button>
                  <Link className="btn-text" to={`/topic/${t.slug}?step=fix`} state={back}>Try the problem →</Link>
                </div>
              </section>
            ))}
          </div>}
      </>}
    </div>
  )
}

/** A practice view for any lesson. It never rates a scheduled card. */
function Recall({ topics, card, update, back }: {
  topics: TopicSummary[]; card: string | null; update: (id: string) => void; back: { sheetSearch: string }
}) {
  const cards = topics.flatMap(topic => topic.flashcards.map(prompt => ({ topic, prompt })))
  const index = Math.max(0, cards.findIndex(c => c.prompt.id === card))
  const current = cards[index]
  const [revealed, reveal] = useState<string>()
  const title = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (!card || document.activeElement?.hasAttribute('data-sheet-topic')) return
    title.current?.focus({ preventScroll: true })
    title.current?.closest('section')?.scrollIntoView({ block: 'nearest' })
  }, [card])
  useLayoutEffect(() => {
    if (revealed) title.current?.closest('section')?.scrollIntoView({ block: 'nearest' })
  }, [revealed])
  if (!current) return null
  const { topic, prompt } = current
  const flipped = prompt.id === revealed
  function go(next: number) {
    reveal(undefined)
    update(cards[next]!.prompt.id)
  }
  return (
    <section className="panel scroll-mt-20 scroll-mb-24 p-4 sm:p-7 mx-auto max-w-2xl" aria-label="Self-test">
      <p className="flex justify-between flex-wrap gap-x-3 text-sm font-extrabold text-lilac-shadow">
        <span>{topic.title}</span><span className="whitespace-nowrap tabular-nums">{index + 1} of {cards.length}</span>
      </p>
      <h2 className="text-xl sm:text-2xl my-4 scroll-mt-20 leading-tight" tabIndex={-1} ref={title}>{prompt.front}</h2>
      <div role="status" aria-atomic>{flipped && <p className="my-4 text-lg rounded-xl bg-sky-wash p-4 text-chalk"><strong className="block text-sm text-teal-shadow">Answer</strong>{prompt.back}</p>}</div>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-quiet !px-4" aria-label="Previous card" disabled={!index} onClick={() => go(index - 1)}>←</button>
        <button type="button" className={`flex-1 !px-2 ${flipped ? 'btn-quiet' : 'btn-cta'}`} aria-expanded={flipped}
          onClick={() => reveal(flipped ? undefined : prompt.id)}>{flipped ? 'Hide answer' : 'Show answer'}</button>
        <button type="button" className={`!px-4 ${flipped && index + 1 < cards.length ? 'btn-cta' : 'btn-quiet'}`}
          aria-label="Next card" disabled={index + 1 >= cards.length} onClick={() => go(index + 1)}>→</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-teal">
        <Link to={`/topic/${topic.slug}?step=fix`} state={back} data-sheet-topic={topic.slug} className="btn-text">Try the problem →</Link>
        {index === cards.length - 1 && <button className="btn-text" type="button" onClick={() => go(0)}>Back to the first card</button>}
      </div>
      <p className="text-sm text-dim">Practice only. This won’t change your review dates.</p>
    </section>
  )
}

function TrafficEstimate() {
  const [daily, volume] = useState('1000000')
  const [factor, peak] = useState(3)
  const [size, payload] = useState(10)
  const requests = Number(daily)
  const valid = Number.isSafeInteger(requests) && requests > 0 && requests <= 1e12
  const average = requests / 86400
  const rate = average * factor
  const output = rate * size * 8 / 1000
  const precision = (n: number) => n < 0.1 ? 6 : n < 10 ? 3 : 1
  return (
    <Sheet title="Will the launch fit?" className="md:col-span-2">
      <p className="mb-3">Your service handles 1,000 requests per second and can send 1 Gbit/s. Change the traffic and response size to find the first limit.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <label className="block text-sm font-bold">Daily requests
            <input type="number" min={1} max={1e12} step={1} inputMode="numeric" value={daily} aria-invalid={!valid}
              className="field mt-1 w-full text-base !bg-card" onChange={e => volume(e.currentTarget.value)} />
          </label>
          <Range label="Peak compared with average" value={factor} min={1} max={20} unit="×" change={peak} />
          <Choice label="Response size" labels={['10 KB', '200 KB', '1 MB']} index={[10, 200, 1000].indexOf(size)}
            choose={i => payload([10, 200, 1000][i]!)} />
        </div>
        <div className="rounded-xl p-4 bg-sky-wash text-sm [overflow-wrap:anywhere]" role="status" aria-atomic>
          {valid ? <>
            <p className="text-lg font-display">{rate > 1000 && output > 1000 ? 'Both limits exceeded' :
              rate > 1000 ? 'Too many requests' : output > 1000 ? 'Too much data' : 'Within both limits'}</p>
            <p className="mt-1">Daily average · {fmt(average, precision(average))} requests/s</p>
            {[rate, output].map((n, i) => (
              <div key={i} className="mt-3">
                <p className="font-bold tabular-nums">{i ? 'Peak traffic' : 'Peak requests'} · {fmt(n, precision(n))} {i ? 'Mbit/s' : 'requests/s'}</p>
                <div aria-hidden className="h-3 mt-1 bg-card overflow-hidden rounded">
                  <div className={n > 1000 ? 'h-full bg-flame-deep' : 'h-full bg-teal-shadow'} style={{ width: Math.min(100, n / 10) + '%' }} />
                </div>
                <p className="mt-1 text-dim">{fmt(n / 10, 1)}% of capacity</p>
              </div>
            ))}
          </> : <p>Enter a whole number from 1 to 1 trillion requests a day.</p>}
        </div>
      </div>
      <details>
        <summary className="cursor-pointer font-extrabold text-teal text-sm min-h-11 content-center">Check the calculation</summary>
        <p>Divide daily requests by 86,400 seconds. Multiply by the peak factor. Multiply the peak rate by the response size in kilobytes and by 8 bits per byte, then divide by 1,000 for Mbit/s.</p>
        <p className="mt-2 text-sm text-dim">This estimate uses decimal units, one reply per request and no overhead for headers or retries.</p>
      </details>
    </Sheet>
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
  return <CourseSheet key={id} id={id} />
}

function DesignReference() {
  return (
      <div className="grid gap-4 md:grid-cols-2">
        <TrafficEstimate />
        <Sheet title="Time and throughput">
          <dl>
            <Row k="1 day" v="86,400 s" />
            <Row k="1M requests/day ÷ 86,400" v="≈ 11.6/s (call it 12)" />
            <Row k="Shortcut · 1 day ≈ 10⁵ s" v="1M/day ≈ 10/s" approx />
            <Row k="100M requests/day" v="≈ 1,160/s average" />
            <Row k="Peak" v="average × peak factor" />
          </dl>
          <p className="text-sm text-dim mt-2">
            Using 10⁵ seconds puts the average about 14% too low. Use 86,400 near a capacity limit. Choose the peak factor from real traffic when you can.
          </p>
        </Sheet>

        <Sheet title="Worked storage and bandwidth">
          <dl>
            <Row k="10M new posts/day × 1 KB" v="10 GB/day ≈ 3.65 TB/year" />
            <Row k="× 3 replicas" v="≈ 11 TB/year raw" />
            <Row k="1M image views/day × 200 KB" v="200 GB/day egress" />
            <Row k="200 GB ÷ 86,400 s" v="≈ 2.3 MB/s ≈ 19 Mbit/s average" />
          </dl>
          <p className="text-sm text-dim mt-2">In decimal units, 1 KB is 1,000 bytes. A binary KiB is 1,024 bytes. Multiply bytes by eight to get bits.</p>
        </Sheet>

        <Sheet title="Availability and downtime">
          <dl>
            <Row k="99.9% per year" v="≈ 8.76 h downtime" />
            <Row k="99.99% per year" v="≈ 52.6 min downtime" />
            <Row k="Both A and B must work" v="A × B (e.g. 0.999 × 0.999 ≈ 0.998)" />
            <Row k="Either A or B can work" v="1 − (1 − A)(1 − B)" />
          </dl>
          <p className="text-sm text-dim mt-2">Both formulas assume failures are independent. Shared power, deploys or a region outage break that assumption.</p>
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
          <p className="text-sm text-dim mt-2">Use these as rough examples. Measure the actual route, hardware and workload before setting a target.</p>
        </Sheet>

        <Sheet title="Which pattern fits?" className="md:col-span-2">
          <table className="block w-full text-[0.9375rem] text-left md:table">
            <thead className="hidden md:table-header-group">
              <tr className="text-dim border-b border-[var(--color-rail)]">
                <th scope="col" className="py-2 pr-4 font-normal">Pattern</th>
                <th scope="col" className="py-2 pr-4 font-normal">Problem</th>
                <th scope="col" className="py-2 pr-4 font-normal">Question to ask</th>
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
                        <Link className="inline-flex min-h-[44px] items-center font-bold text-teal underline-offset-2 hover:underline md:min-h-0" state={{ sheetSearch: '?s=system-design' }} data-sheet-topic={topic.slug} to={`/topic/${topic.slug}?step=fix`}>
                          Try it →<span className="sr-only"> {topic.title}</span>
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
  )
}
