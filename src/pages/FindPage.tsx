import { startTransition, useLayoutEffect, useOptimistic, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Mascot } from '../components/art/Mascot'
import { RegionMotif } from '../components/map/RegionMotif'
import { IconCheck } from '../components/icons/HudIcons'
import { isSectionId, SECTIONS, SECTION_BY_ID, sectionOfTopic, sectionPalette, shortName } from '../content/sections'
import { finderTitle } from '../lib/ui/pageTitle'
import { findTopics, type FinderMode } from '../lib/fun/finder'
import { useGameStore } from '../stores/gameStore'
import { allTopics } from '../content/catalog'

const batch = 12
const sqlCourses = new Set(allTopics.filter(t => t.experiments.some(lab => lab.sql)).map(t => sectionOfTopic(t.id)))
const choices = [
  ['problems', 'All problems'],
  ['experiments', 'Labs'],
  ['sql', 'Run SQL'],
  ['bosses', 'Boss fights'],
] as const

export function FindPage() {
  const [urlParams, setParams] = useSearchParams()
  // Show keystrokes immediately while following the URL on Labs and Back.
  const [params, setFilters] = useOptimistic(urlParams)
  const search = params.toString()
  const progress = useGameStore(s => s.topicProgress)
  const field = useRef<HTMLInputElement>(null)
  const rows = useRef<HTMLOListElement>(null)
  const focusNext = useRef<number>(null)
  const section = params.get('s') ?? undefined
  const course = isSectionId(section) ? section : undefined
  const query = (params.get('q') ?? '').slice(0, 100)
  const mode: FinderMode = choices.find(([id]) => id === params.get('mode'))?.[0] ?? 'problems'
  const filtered = findTopics({ mode, query, course })
  const pages = Math.max(1, Math.min(Math.ceil(filtered.length / batch), Math.floor(Number(params.get('pages'))) || 1))
  const shown = filtered.slice(0, batch * pages)
  const more = filtered.length - shown.length

  function apply(next: URLSearchParams) {
    startTransition(() => {
      setFilters(next)
      setParams(next, { replace: true })
    })
  }
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'pages') next.delete('pages')
    if (key === 'mode' && value === 'bosses') next.delete('s')
    if (key === 's' && mode === 'bosses' && value && value !== 'system-design') next.delete('mode')
    if (key === 'mode' && value === 'sql' && course && !sqlCourses.has(course)) next.delete('s')
    if (key === 's' && mode === 'sql' && isSectionId(value) && !sqlCourses.has(value)) next.set('mode', 'experiments')
    apply(next)
  }
  useLayoutEffect(() => {
    if (focusNext.current === null) return
    const row = rows.current?.children[focusNext.current]
    focusNext.current = null
    row?.querySelector('a')?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'start' })
  }, [pages])

  return (
    <div className="mx-auto max-w-[64rem] [overflow-wrap:anywhere]">
      <header className="mb-4">
        <div className="flex flex-wrap gap-x-3 items-center justify-between">
          <h1 className="text-2xl sm:text-4xl">{finderTitle(mode)}</h1>
          <Link to={course ? '/sets?s=' + course : '/sets'} className="btn-text text-teal text-sm !px-0">Sets of 3</Link>
        </div>
        <p className="text-dim mt-1 text-sm sm:text-base">
          {mode === 'experiments' ? 'Pick a lab, change one thing and see what happens.' :
            mode === 'sql' ? 'Edit a query and run it against sample data in your browser.' :
            mode === 'bosses' ? 'Choose a design challenge. Start with the problem, then sketch your solution.' :
            'Search by topic or describe a problem, like “lost receipt”.'}
        </p>
      </header>
      <search className="block" aria-label={finderTitle(mode)}>
        <form action="/find" method="get" onSubmit={e => {
          e.preventDefault()
          rows.current?.querySelector('a')?.focus()
        }}>
          <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(13rem,34%)]">
            <div className="min-w-0">
              <label className="block text-sm font-extrabold mb-1" htmlFor="find-phrase">Problem or topic</label>
              <div className="flex gap-2">
                <input id="find-phrase" ref={field} type="search" name="q" autoCapitalize="none" autoCorrect="off"
                  enterKeyHint="search" spellCheck={false} maxLength={100} value={query} placeholder="Try payment or CSS"
                  className="field min-h-12 min-w-0 flex-1 !bg-card" onChange={e => filter('q', e.currentTarget.value)} />
                <button type="submit" disabled={!filtered.length} className="btn-quiet shrink-0 !px-3" aria-label="Go to first result">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                    <path d="M4 12h15m-6-7 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="min-w-0">
              <label className="block text-sm font-extrabold mb-1" htmlFor="find-course">Course</label>
              <select id="find-course" name="s" className="field block w-full min-h-12 !bg-card" value={course ?? ''}
                onChange={e => filter('s', e.currentTarget.value)}>
                <option value="">All courses</option>
                {SECTIONS.map(s => <option value={s.id} key={s.id}>{shortName(s)}</option>)}
              </select>
            </div>
          </div>
          <fieldset className="lesson-track find-modes mt-2 sm:mt-4 !mb-0">
            <legend className="sr-only">Where to start</legend>
            {choices.map(([id, label]) =>
              <label className="find-mode" key={id}>
                <input type="radio" className="sr-only" name="mode" value={id} checked={id === mode}
                  onChange={() => filter('mode', id === 'problems' ? '' : id)} />
                {label}
              </label>)}
          </fieldset>
        </form>
      </search>
      <div className="flex items-center justify-between min-h-12 mb-2 gap-3">
        <p role="status" className="text-sm font-extrabold text-dim">{filtered.length === 0 ? 'No matches' :
          filtered.length + (filtered.length === 1 ? ' result' : ' results')}{mode === 'bosses' && ' · System Design'}</p>
        {(course || query || mode !== 'problems') &&
          <button type="button" className="btn-text text-teal text-sm" onClick={() => {
            apply(new URLSearchParams())
            field.current?.focus()
          }}>Clear filters</button>}
      </div>
      {shown.length === 0 ?
        <div className="panel p-6 text-center">
          <Mascot mood="think" size={88} className="mx-auto" />
          <h2 className="mt-2 text-xl">Try a shorter phrase</h2>
          <p className="mt-2 text-dim">Try a symptom like “timeout” or a topic like “database”.</p>
          <button type="button" className="btn-quiet mt-4" onClick={() => {
            apply(new URLSearchParams({ q: 'timeout' }))
            field.current?.focus()
          }}>Find timeout problems</button>
        </div> :
        <ol ref={rows} className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4" aria-label="Matching problems">
          {shown.map(t => {
            const courseId = sectionOfTopic(t.id)
            const palette = sectionPalette(courseId)
            const lab = t.experiment
            const step = lab?.step ?? 'fix'
            const title = lab ? lab.title.replace(/^(?:Worked example|Misconception|Trap)\s*[·:]\s*(.)/, (_, c: string) => c.toUpperCase()) : t.problem.title
            return (
              <li className="min-w-0 scroll-mt-20" key={t.id + '-' + step}>
                <Link className="find-result panel" data-finder-result={t.slug} data-step={step}
                  state={{ finderSearch: search, finderStep: step }} to={'/topic/' + t.slug + '?step=' + step}>
                  <span className="grid place-items-center size-10 rounded-xl" style={{ color: palette.deep, background: palette.soft }}>
                    <RegionMotif regionId={t.region} size={25} color="currentColor" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 text-xs sm:text-sm font-extrabold" style={{ color: palette.deep }}>
                      {shortName(SECTION_BY_ID.get(courseId)!)}
                      {lab?.sql && mode !== 'sql' && <span>· Run SQL</span>}
                      {lab?.kind === 'rehearsal' && <span>· Rehearsal</span>}
                      {lab?.kind === 'trace' && <span>· Trace a request</span>}
                      {!lab && t.kind === 'boss' && <span>· Boss fight</span>}
                      {progress[t.id]?.completed && <span className="inline-flex gap-1 items-center"><IconCheck size={16} color="currentColor" /> Complete</span>}
                    </span>
                    <span className="block font-display text-lg sm:text-xl leading-tight my-1">{title}</span>
                    <span className="block text-dim text-sm">{t.title}</span>
                  </span>
                  <svg width="16" height="16" viewBox="0 0 20 20" className="self-center text-teal" aria-hidden>
                    <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            )
          })}
        </ol>}
      {more > 0 &&
        <button type="button" className="btn-quiet w-full mt-6" onClick={() => {
          focusNext.current = shown.length
          filter('pages', String(pages + 1))
        }}>Show {Math.min(more, batch)} more</button>}
    </div>
  )
}
