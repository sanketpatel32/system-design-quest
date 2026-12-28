import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { topicsById } from '../content/catalog'
import { sets, type ProblemSet } from '../content/sets'
import { isSectionId, sectionOfTopic, sectionPalette, SECTIONS, SECTION_BY_ID, shortName } from '../content/sections'
import type { Trial } from '../lib/interactive/experiments'
import { rememberVisit, restoreVisit, setEntries, visitProgress, type Visit } from '../lib/fun/setVisit'
import { ProblemLab } from '../components/ProblemLab'
import { IconCheck } from '../components/icons/HudIcons'
import { Mascot } from '../components/art/Mascot'
import { RegionMotif } from '../components/map/RegionMotif'

function SetList({ missing }: { missing: boolean }) {
  const [params, select] = useSearchParams()
  const id = params.get('s') ?? undefined
  const course = isSectionId(id) ? id : undefined
  const [saved] = useState(() => visitProgress(sets))
  const choices = saved.filter(({ set }) => !course || set.steps.some(([id]) => sectionOfTopic(id) === course))
  const filter = course ? '?s=' + course : ''
  return (
    <section className="mx-auto max-w-[64rem]">
      <div className="flex items-center justify-between flex-wrap gap-x-4">
        <h1 className="font-display text-2xl sm:text-4xl">Sets of 3</h1>
        <Link className="btn-text text-teal text-sm" to={'/find' + filter}>All problems</Link>
      </div>
      <p className="mt-1 text-dim">{missing ? 'That set couldn’t be found. Pick another one below.' :
        'Pick a set to solve three related problems. This tab keeps your place.'}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select className="field !bg-card min-w-0 max-w-full" aria-label="Sets including a course" value={course ?? ''}
          onChange={e => select(e.target.value ? { s: e.target.value } : {}, { replace: true })}>
          <option value="">All courses</option>
          {SECTIONS.map(s => <option value={s.id} key={s.id}>{shortName(s)}</option>)}
        </select>
        <span className="text-sm font-bold text-dim ms-auto" role="status">{choices.length} {choices.length === 1 ? 'set' : 'sets'}</span>
      </div>
      <ol className="mt-5 grid gap-4 sm:grid-cols-2" aria-label="Problem sets">
        {choices.map(({ set, started, solved }) => {
          const start = topicsById.get(set.steps[0][0])!
          const palette = sectionPalette(sectionOfTopic(start.id))
          const courses = [...new Set(set.steps.map(([id]) => shortName(SECTION_BY_ID.get(sectionOfTopic(id))!)))]
          return (
            <li key={set.slug} className="min-w-0 scroll-mt-20">
              <Link to={'/sets/' + set.slug + filter} className="find-result panel" data-set={set.slug}>
                <span className="grid size-10 place-items-center rounded-xl" style={{ background: palette.soft }}>
                  {solved === 3 ? <IconCheck size={24} color={palette.deep} /> : <RegionMotif regionId={start.region} color={palette.deep} size={26} />}
                </span>
                <span>
                  <span className="block mb-1 text-xs font-extrabold" style={{ color: palette.deep }}>
                    {courses.join(' + ')}{started && (solved === 3 ? ' · Complete' : ' · Continue · ' + solved + ' of 3 fixed')}
                  </span>
                  <span className="block font-display text-lg leading-tight sm:text-xl">{set.title}</span>
                  <span className="mt-1 block text-sm font-semibold text-dim">{set.goal}</span>
                </span>
                <svg width="18" height="18" viewBox="0 0 20 20" className="self-center text-teal" aria-hidden>
                  <path d="M6 3l10 7-10 7Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                </svg>
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Run({ set }: { set: ProblemSet }) {
  const navigate = useNavigate()
  const { pathname, search, state } = useLocation()
  const [saved] = useState(() => restoreVisit(set))
  const visit: Visit = state?.visit ?? saved
  const { step, attempts } = visit
  const entries = setEntries(set, visit)
  useEffect(() => { rememberVisit(set, visit) }, [set, visit])
  const current = entries[step]
  const retry = entries.findIndex(e => !e.result?.solved)
  const solved = entries.filter(e => e.result?.solved).length
  const heading = useRef<HTMLHeadingElement>(null)
  const previous = useRef(step)

  // One browser history entry per visit. Trying other fixes must not strand the Back button.
  function move(to: number, trials = attempts) {
    navigate(pathname + search, { replace: true, state: { visit: { step: to, attempts: trials } } })
  }

  useLayoutEffect(() => {
    if (step === previous.current) return
    previous.current = step
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])

  const lessonState = (trial?: Trial) => ({ trial, fromSet: { slug: set.slug, visit, search } })

  return (
    <section className="mx-auto max-w-[68rem]">
      <div className="flex flex-wrap gap-x-4 items-center justify-between">
        <Link to={'/sets' + search} className="btn-text text-teal text-sm !px-0">{search ? 'Back to sets' : 'All sets'}</Link>
        <span className="text-sm text-dim font-extrabold">Unscored · {solved} of 3 fixed</span>
      </div>
      <h1 tabIndex={-1} ref={heading} className="text-xl sm:text-3xl leading-tight">
        {current ? set.title : solved === entries.length ? 'All three fixes worked' : 'Your fixes'}
        {current && <span className="sr-only"> · Problem {step + 1} · {current.topic.problem.title}</span>}
      </h1>
      <div className="grid grid-cols-3 gap-1 mt-3 mb-4 sm:gap-3" role="group" aria-label="Problems in this set">
        {entries.map(({ label, result, topic }, i) => (
          <button key={topic.id} type="button" className="set-step" aria-current={i === step ? 'step' : undefined}
            onClick={() => move(i)} data-done={!!result?.solved}>
            <span className="set-index">{result?.solved ? <><IconCheck size={16} color="currentColor" /><span className="sr-only">Fixed</span></> : i + 1}</span>
            {label}
          </button>
        ))}
      </div>
      {current ? (
        <>
          <div className="panel p-4 sm:p-7">
            <ProblemLab key={current.topic.id} problem={current.topic.problem} initial={current.trial}
              onTry={trial => move(step, { ...attempts, [current.topic.id]: trial })}
              next={<>
                <button type="button" className={current.result?.solved ? 'btn-cta w-full' : 'btn-quiet w-full'} onClick={() => move(retry < 0 ? entries.length : step + 1)}>
                  {retry < 0 || step === entries.length - 1 ? 'Review my fixes' : 'Next problem'}
                </button>
                <Link to={'/topic/' + current.topic.slug + '?step=explain'} state={lessonState(current.trial)}
                  className="btn-text text-sm text-teal w-full justify-center mt-1">See how it works</Link>
              </>} />
          </div>
          <div className="flex flex-wrap justify-between mt-4 text-sm">
            <Link to={'/topic/' + current.topic.slug + '?step=fix'} className="btn-text text-teal" state={lessonState(current.trial)}>
              Open full lesson
            </Link>
            <button type="button" className="btn-text text-teal" onClick={() => move(entries.length)}>Review set</button>
          </div>
        </>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-3 mb-4">
            <Mascot size={68} mood={retry < 0 ? 'happy' : 'think'} />
            <p className="font-bold">{retry < 0 ? 'Here’s what changed. Open a lesson to try the idea in a different way.' :
              'You can come back to any of the three problems. Try a different change and compare the outcome.'}</p>
          </div>
          <ol className="space-y-4" aria-label="Your last attempt on each problem">
            {entries.map(({ topic, result, trial }, i) => (
              <li className="panel p-4 sm:px-6" key={topic.id}>
                <p className={'font-extrabold text-sm ' + (result?.solved ? 'text-right-ink' : 'text-flame-ink-2')}>
                  {result?.solved ? 'Fixed' : result ? 'Try again' : 'Unfinished'}
                </p>
                <h2 className="text-lg leading-tight my-1">{topic.problem.title}</h2>
                {result && <p className="text-sm font-bold text-dim">{result.label}</p>}
                {result && <p className="mt-2">{result.feedback}</p>}
                <div className="flex items-center gap-x-5 mt-1 flex-wrap">
                  <button type="button" className="btn-text text-teal !px-0 text-sm" onClick={() => move(i)}>Revisit problem {i + 1}</button>
                  <Link to={'/topic/' + topic.slug + '?step=explain'} state={lessonState(trial)}
                    className="btn-text text-sm text-teal !px-0">{topic.title}</Link>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3 mt-6 items-center">
            {retry >= 0 && <button type="button" className="btn-cta grow" onClick={() => move(retry)}>Return to problem {retry + 1}</button>}
            {retry < 0 && <button type="button" className="btn-quiet" onClick={() => move(0, {})}>Play this set again</button>}
            <Link className={retry < 0 ? 'btn-cta grow' : 'btn-quiet grow'} to={'/sets' + search}>Pick another set</Link>
            <Link className="btn-text text-teal" to="/">Finish for today</Link>
          </div>
        </div>
      )}
    </section>
  )
}

export function SetPage() {
  const { slug } = useParams()
  const set = sets.find(s => s.slug === slug)
  return set ? <Run key={set.slug} set={set} /> : <SetList missing={!!slug} />
}
