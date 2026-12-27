import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { allTopics, regions, topicsById } from '../../content/catalog'
import { chapterForTopic, chaptersFor } from '../../content/chapters'
import { learningRegions, unitOf } from '../../content/numbering'
import { SECTIONS, SECTION_BY_ID, sectionOfTopic, sectionPalette, sectionPath, shortName, visitedSection, type Section } from '../../content/sections'
import { useGameStore, useStreak } from '../../stores/gameStore'
import { readingMinutes, rng } from '../../lib/fun/fun'
import { courseBookmark, GOALS, dismissWelcome, dueMistakes, setGoal, todayCount, usePractice } from '../../lib/fun/practice'
import { continueTarget, dueCardCount } from '../../lib/fun/today'
import { Mascot } from '../art/Mascot'
import { IconCheck } from '../icons/HudIcons'
import { RegionMotif } from '../map/RegionMotif'
import { ProblemLab } from '../ProblemLab'
import { trialResult, type Trial } from '../../lib/interactive/experiments'
import { sets } from '../../content/sets'

const starters = [224, 801, 15, 243, 261, 281, 301, 321]
type Picker = { id: number; filter: string; attempts: Record<number, Trial>; freshMix: boolean }

function FirstProblem({ returning = false }: { returning?: boolean }) {
  const location = useLocation()
  const navigate = useNavigate()
  const saved = location.state?.picker as Picker | undefined
  const freshMix = saved?.freshMix ?? !returning
  const [sample] = useState(() => {
    const random = rng(new Date().toDateString())
    const others = allTopics.filter(t => !freshMix || !starters.includes(t.id))
      .map(t => ({ id: t.id, sort: random() })).sort((a, b) => a.sort - b.sort)
      .map(t => t.id)
    return freshMix ? [...starters, ...others] : others
  })
  const filter = saved?.filter && sample.some(id => sectionOfTopic(id) === saved.filter) ? saved.filter : ''
  const attempts = saved?.attempts ?? {}
  const lineup = filter ? sample.filter(id => sectionOfTopic(id) === filter) : sample
  const index = Math.max(0, saved ? lineup.indexOf(saved.id) : 0)
  const topic = topicsById.get(lineup[index]!)!
  const section = SECTION_BY_ID.get(sectionOfTopic(topic.id))!
  const series = sets.find(s => s.steps[0][0] === topic.id)
  const experiment = topic.experiments.find(lab => lab.sql) ?? topic.experiments[0]
  const trial = attempts[topic.id]
  const fixed = trialResult(topic.problem, trial).choice?.solved
  const title = useRef<HTMLDivElement>(null)
  // Keep the daily deck in this history entry. Back restores the same problem
  // and choices without writing experiments to progress or adding extra stops.
  const remember = (id: number, course: string, trials = attempts) => {
    const picker: Picker = { id, filter: course, attempts: trials, freshMix }
    navigate(location.pathname + location.search + location.hash, { replace: true, state: { ...location.state, picker } })
  }
  const show = (i: number) => {
    remember(lineup[i]!, filter)
    requestAnimationFrame(() => {
      const heading = title.current?.querySelector('h1, h2')
      if (heading instanceof HTMLElement) {
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
        if (heading.getBoundingClientRect().top < 70) title.current?.scrollIntoView({ block: 'start' })
      }
    })
  }
  return (
    <div className="panel starter mb-7 scroll-mt-20 px-4 pb-5 sm:px-7 sm:pb-8" ref={title} data-testid="starter">
      <div className="starter-menu">
        <label className="case-subject" style={{ color: sectionPalette(section.id).deep }}>
          <RegionMotif regionId={section.regionIds[0]!} color="currentColor" size={22} />
          <span>{shortName(section)}</span>
          <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden><path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <select value={filter} aria-label="Choose a course for these problems" onChange={event => {
            const course = event.target.value
            remember(sample.find(id => !course || sectionOfTopic(id) === course)!, course)
          }}>
            <option value="">Mix all courses</option>
            {SECTIONS.filter(s => sample.some(id => sectionOfTopic(id) === s.id)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <div className="flex items-center">
          {index > 0 && (
            <button type="button" className="btn-text size-11 justify-center !p-0 text-teal" aria-label="Previous problem" onClick={() => show(index - 1)}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <button type="button" className="btn-text gap-2 !px-1 text-sm text-teal" disabled={lineup.length < 2}
            aria-label="Another problem" onClick={() => show((index + 1) % lineup.length)}>
            <span>Another<span> problem</span></span>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 7a7 7 0 0 1 12-2l2 3m0-5v5h-5m5 5a7 7 0 0 1-12 2l-2-3m0 5v-5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </div>
      <ProblemLab key={topic.id} heading={returning ? 'h2' : 'h1'} problem={topic.problem}
        initial={attempts[topic.id]} onTry={trial => remember(topic.id, filter, { ...attempts, [topic.id]: trial })}
        next={<>
          <Link to={`/topic/${topic.slug}?step=explain`} state={{ trial }} className="btn-cta w-full">
            {topic.kind === 'boss' ? 'Explore the brief' : 'See how it works'}
          </Link>
          {experiment && experiment.step > 1 && (
            <Link to={`/topic/${topic.slug}?step=${experiment.step}`} state={{ trial }}
              className="btn-text w-full justify-center text-sm text-teal">{experiment.sql ? 'Try it in SQL' :
                experiment.kind === 'trace' ? 'Trace a request' : experiment.kind === 'rehearsal' ? 'Rehearse an answer' : 'Jump to the experiment'}</Link>
          )}
          {series && fixed && (
            <Link to={'/sets/' + series.slug} state={{ visit: { step: 1, attempts: { [topic.id]: trial } } }}
              className="btn-text mt-1 w-full justify-center text-sm text-teal">
              {series.title} · 2 more fixes
            </Link>
          )}
          {!series && fixed && (
            <button type="button" className="btn-text w-full justify-center text-sm text-teal"
              onClick={() => show((index + 1) % lineup.length)}>Next problem →</button>
          )}
        </>} />
    </div>
  )
}

export function GoalRing({ count, goal, size = 50 }: { count: number; goal: number; size?: number }) {
  const r = 30, c = 2 * Math.PI * r, f = goal ? Math.min(1, count / goal) : 0
  const met = goal > 0 && count >= goal
  return (
    <svg width={size} height={size} viewBox="0 0 76 76" className="shrink-0" aria-hidden>
      <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-paper-3)" strokeWidth="9" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={met ? 'var(--color-hero)' : 'var(--color-flame)'} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 38 38)" className="goal-arc" />
      {met
        ? <path d="M26 39l8 8 16-17" fill="none" stroke="var(--color-hero-deep)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M28 53V23c7-6 14 6 23 0v17c-9 6-16-6-23 0" fill="none" stroke="var(--color-flame-ink)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />}
    </svg>
  )
}

export function GoalPicker({ goal, onPick, compact = false }: { goal: number; onPick: (n: number) => void; compact?: boolean }) {
  return (
    <div className={compact ? 'grid grid-cols-[repeat(3,1fr)_1.5fr] gap-1.5' : 'flex flex-wrap gap-2'} role="group" aria-label="Daily goal">
      {GOALS.map((g) => (
        <button key={g.n} type="button" className={`play-pill inline-flex items-center justify-center gap-1 ${compact ? '!px-1' : ''} ${goal === g.n ? 'play-pill-on' : ''}`} aria-pressed={goal === g.n} onClick={() => onPick(g.n)} data-testid={`goal-${g.n}`}>
          {goal === g.n && <IconCheck size={16} color="currentColor" />}
          {compact ? <>{g.n}<span className="sr-only"> questions a day</span></> : <>{g.label} · {g.n}/day</>}
        </button>
      ))}
      {compact && (
        <button type="button" aria-pressed={goal === 0} onClick={() => onPick(0)}
          className={`play-pill inline-flex items-center justify-center gap-0.5 !px-1 ${goal === 0 ? 'play-pill-on' : ''}`}>
          {goal === 0 && <IconCheck size={14} color="currentColor" />} No goal
        </button>
      )}
    </div>
  )
}

function Welcome({ onBrowse, planning }: { onBrowse: () => void; planning: boolean }) {
  const title = useRef<HTMLHeadingElement>(null)
  const focusOnChange = useRef(planning)
  const previousChoice = useRef<string | null>(null)
  const p = usePractice()
  const state = useGameStore()
  const [section, selectSection] = useState<Section | null>(null)
  const setSection = (value: Section | null) => {
    focusOnChange.current = true
    selectSection(value)
  }
  useLayoutEffect(() => {
    if (!focusOnChange.current) return
    if (!section && previousChoice.current) document.getElementById(previousChoice.current)?.focus()
    else title.current?.focus()
  }, [section])
  const [goal, pickGoal] = useState(p.goal)
  const target = section && continueTarget(state, courseBookmark(p, section.id), section.id)
  const chapter = target && chapterForTopic(target.topic.id)
  const unit = target && regions.find((r) => r.id === target.topic.region)
  const unitNumber = target && unitOf(target.topic.id)

  return (
    <section className="welcome-card mx-auto max-w-[68rem]" aria-labelledby="welcome-title" data-testid="welcome">
      {!section && !planning && <FirstProblem />}
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        {!section && !planning ? (
          <h2 ref={title} id="welcome-title" tabIndex={-1} className="font-display text-xl sm:text-2xl">Pick your course</h2>
        ) : (
          <h1 ref={title} id="welcome-title" tabIndex={-1} className="scroll-mt-24 font-display text-2xl leading-tight text-chalk sm:text-3xl">
            {section ? `Your ${shortName(section)} plan` : 'Pick your course'}
          </h1>
        )}
        <button type="button" className="btn-text text-teal" onClick={onBrowse} data-testid="welcome-dismiss">Browse all sections</button>
      </div>
      {!section ? (
        <>
          <ul aria-label="Sections" className="mt-2 grid grid-cols-2 gap-3 min-[352px]:auto-rows-fr sm:mt-3 sm:grid-cols-4">
            {SECTIONS.map((s) => {
              const count = chaptersFor(s.id).length
              const palette = sectionPalette(s.id)
              return (
                <li key={s.id}>
                  <button type="button" className="btn-quiet course-choice h-full w-full" id={`plan-${s.id}`}
                    onClick={(event) => { previousChoice.current = event.currentTarget.id; setSection(s) }}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl sm:size-11" style={{ background: palette.soft }}>
                      <RegionMotif regionId={s.regionIds[0]!} color={palette.deep} size={24} />
                    </span>
                    <span className="min-w-0">
                      {shortName(s)}
                      <span className="mt-0.5 block font-sans text-xs font-bold text-dim sm:text-sm">{count ? `${count} chapters` : `${learningRegions.length} units`}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="flex flex-wrap justify-center gap-x-5 mt-3 text-sm">
            <Link to="/sets" className="btn-text text-teal">Try a set of 3 problems</Link>
            <Link to="/find?mode=experiments" className="btn-text text-teal">Browse labs</Link>
            <Link to="/find?mode=sql" className="btn-text text-teal">Practise SQL</Link>
            <Link to="/play?warmup=1" className="btn-text text-teal" data-testid="welcome-try">Try 3 mixed questions</Link>
          </div>
        </>
      ) : (
        <>
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_16rem] [@media(max-height:600px)]:mt-2">
            <div className="rounded-2xl p-4 [@media(max-height:600px)]:py-2" style={{ background: sectionPalette(section.id).soft }}>
              <p className="text-sm font-extrabold" style={{ color: sectionPalette(section.id).deep }}>
                {chapter ? `Chapter ${chapter.number} · ${chapter.title}`
                  : unitNumber ? `Unit ${unitNumber} · ${unit?.name}` : unit?.name ?? 'Lessons complete'}
              </p>
              <p className="mt-1 font-display text-xl leading-tight text-chalk [overflow-wrap:anywhere] [@media(max-height:600px)]:text-lg" data-testid="welcome-lesson">
                {target?.topic.title ?? 'Revisit any lesson'}
              </p>
              <p className="mt-2 font-semibold">{target?.topic.problem.prompt ?? section.blurb}</p>
              {target && (
                <p className="mt-1 text-sm font-bold text-dim">
                  {target.resumed ? target.detail : `${readingMinutes(target.topic)} min read · ${target.topic.kind === 'boss' ? 'Boss fight' : `${target.topic.questions.length} questions`}`}
                </p>
              )}
              {chapter && (
                <details className="lesson-goals mt-2 -mb-2 border-t border-current/15 text-sm text-chalk">
                  <summary className="flex cursor-pointer items-center gap-2 py-3 font-extrabold"><span>Lessons in this chapter</span> ({chapter.topics.length})</summary>
                  <p className="mb-2">{chapter.goal}</p>
                  <ol className="list-decimal space-y-2 pb-3 pl-5">
                    {chapter.topics.map((t) => (
                      <li key={t.id} className="font-bold">
                        {t.title} <span className="whitespace-nowrap text-dim">· {state.topicProgress[t.id]?.completed ? 'Complete' : `${readingMinutes(t)} min read`}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-extrabold">Daily goal (optional)</p>
              <GoalPicker goal={goal} onPick={pickGoal} compact />
              <p className="mt-2 text-sm text-dim">Quiz answers and reviews count towards this goal.</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-5">
            <button type="button" className="btn-text text-teal" onClick={() => setSection(null)}>Back</button>
            <Link to={target?.to ?? sectionPath(section.id)} className="btn-cta max-sm:flex-1" data-testid="welcome-start"
              onClick={() => { setGoal(goal); dismissWelcome() }}>
              {target?.cta ?? 'View course'}
            </Link>
          </div>
        </>
      )}
    </section>
  )
}

/** Returning learner: pick up where you left off, and see today's goal, streak and what's due */
function TodayPanel() {
  const state = useGameStore()
  const p = usePractice()
  const streak = useStreak()
  const section = p.last && topicsById.has(p.last.id) ? SECTION_BY_ID.get(sectionOfTopic(p.last.id)) : null
  const target = section && continueTarget(state, courseBookmark(p, section.id), section.id)
  const chapter = target && chapterForTopic(target.topic.id)
  const count = todayCount(p)
  const missed = dueMistakes(p).length
  const cards = dueCardCount(state)
  const due = missed + cards
  const cardCount = `${cards} flashcard${cards === 1 ? '' : 's'}`
  const missedCount = `${missed} missed question${missed === 1 ? '' : 's'}`
  const pal = section && sectionPalette(section.id)
  const nudge = count >= p.goal ? 'Daily goal reached!'
    : count === 0 && streak > 0 ? `Keep your ${streak}-day streak going` : 'Daily question goal'
  return (
    <div className={target ? 'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_22rem]' : ''} data-testid="today">
      {target && section && pal && (
        <section className="panel @container flex flex-wrap items-center gap-4 p-4 sm:p-5" aria-labelledby="continue-title" style={{ borderColor: pal.bright, boxShadow: `0 4px 0 ${pal.bright}` }} data-testid="home-continue">
          <Mascot mood="idle" size={64} className="hidden shrink-0 @[34rem]:block" />
          <div className="min-w-0 flex-[1_1_15rem]">
            <Link to={sectionPath(section.id, chapter?.id)} className="btn-text -my-3 gap-1 !px-0 text-sm" style={{ color: pal.deep }}>
              {shortName(section)}{chapter && target.resumed ? ` · Chapter ${chapter.number}` : ' · Course map'}
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <h2 id="continue-title" className="my-1 font-display text-xl sm:text-2xl leading-tight text-chalk [overflow-wrap:anywhere]">{target.topic.title}</h2>
            <p className="text-sm font-bold text-dim" data-testid="home-continue-detail">{target.detail}</p>
          </div>
          <Link to={target.to} className="btn-cta w-full @[29rem]:w-auto" data-testid="home-continue-link">{target.cta}</Link>
        </section>
      )}
      <section className={`panel grid content-center gap-3 p-3 sm:gap-4 sm:p-5 ${target ? '' : 'md:grid-cols-2'}`} aria-labelledby="today-title" data-testid="today-goal">
        <h2 id="today-title" className="sr-only">Today</h2>
        <div className="flex items-center gap-3">
          {p.goal > 0 && <GoalRing count={count} goal={p.goal} />}
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl text-chalk tabular-nums" data-testid="today-count">{p.goal && count <= p.goal ? `${count} of ${p.goal} today` : `${count} answered today`}</p>
            {p.goal > 0 && <p className="text-sm font-bold text-dim">{nudge}</p>}
          </div>
        </div>
        <Link to={missed && !cards ? '/revision?s=all&mode=missed' : '/revision?s=all'} className="today-review" data-testid="today-review">
          <span className="font-extrabold text-chalk">
            {due ? `${cards && missed ? due : cards ? cardCount : missedCount} to review` : 'Review is clear'}
          </span>
          {cards && missed ? (
            <span className="text-sm font-bold text-dim">{cardCount} · {missedCount}</span>
          ) : !due && !p.mistakes.length && !p.last ? (
            <span className="text-sm font-bold text-dim">Finish a lesson to add flashcards.</span>
          ) : null}
        </Link>
      </section>
    </div>
  )
}

export function HomeToday({ children }: { children: ReactNode }) {
  const [planning, setPlanning] = useState(false)
  const p = usePractice()
  const xp = useGameStore((s) => s.xp)
  const lessons = useGameStore((s) => s.lessonProgress)
  const fresh = !p.last && !visitedSection() && xp === 0 && Object.keys(lessons).length === 0 && Object.keys(p.days).length === 0
  if (planning || (!p.welcomeDone && fresh)) {
    return <Welcome planning={planning} onBrowse={() => {
      dismissWelcome()
      setPlanning(false)
      requestAnimationFrame(() => document.getElementById('sections-title')?.focus())
    }} />
  }
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl text-chalk sm:text-4xl">Your practice</h1>
        <button type="button" className="btn-text text-teal max-sm:text-sm" onClick={() => setPlanning(true)}>Plan a lesson</button>
      </div>
      <TodayPanel />
      <nav aria-label="Short practice" className="flex flex-wrap justify-between items-center gap-x-2 text-sm sm:justify-start sm:gap-x-6">
        <Link className="btn-text text-teal" to="/sets">Sets of 3</Link>
        <Link className="btn-text text-teal" to="/find?mode=experiments">Browse labs</Link>
        <Link className="btn-text text-teal" to="/find?mode=sql">Practise SQL</Link>
      </nav>
      <FirstProblem returning />
      {children}
    </div>
  )
}
