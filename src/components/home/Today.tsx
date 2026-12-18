import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { regions, topicsById } from '../../content/catalog'
import { chapterForTopic, chaptersFor } from '../../content/chapters'
import { learningRegions, unitOf } from '../../content/numbering'
import { SECTIONS, SECTION_BY_ID, sectionOfTopic, sectionPalette, sectionPath, shortName, visitedSection, type Section } from '../../content/sections'
import { useGameStore, useStreak } from '../../stores/gameStore'
import { readingMinutes } from '../../lib/fun/fun'
import { courseBookmark, GOALS, dismissWelcome, dueMistakes, setGoal, todayCount, usePractice } from '../../lib/fun/practice'
import { continueTarget, dueCardCount } from '../../lib/fun/today'
import { Mascot } from '../art/Mascot'
import { IconCheck, IconFlame } from '../icons/HudIcons'
import { RegionMotif } from '../map/RegionMotif'

export function GoalRing({ count, goal, size = 64 }: { count: number; goal: number; size?: number }) {
  const r = 30, c = 2 * Math.PI * r, f = goal ? Math.min(1, count / goal) : 0
  const met = goal > 0 && count >= goal
  return (
    <svg width={size} height={size} viewBox="0 0 76 76" className="shrink-0" aria-hidden>
      <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-paper-3)" strokeWidth="9" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={met ? 'var(--color-hero)' : 'var(--color-flame)'} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 38 38)" className="goal-arc" />
      {met
        ? <path d="M26 39l8 8 16-17" fill="none" stroke="var(--color-hero-deep)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        : <text x="38" y="44" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--color-chalk)">{count}</text>}
    </svg>
  )
}

export function GoalPicker({ goal, onPick, compact = false }: { goal: number; onPick: (n: number) => void; compact?: boolean }) {
  return (
    <div className={compact ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'} role="group" aria-label="Daily goal">
      {GOALS.map((g) => (
        <button key={g.n} type="button" className={`play-pill inline-flex items-center justify-center gap-1 ${compact ? 'px-1 sm:px-3' : ''} ${goal === g.n ? 'play-pill-on' : ''}`} aria-pressed={goal === g.n} onClick={() => onPick(g.n)} data-testid={`goal-${g.n}`}>
          {goal === g.n && <IconCheck size={16} color="currentColor" />}
          {compact ? <>{g.n}<span className="sr-only"> questions a day</span></> : <>{g.label} · {g.n}/day</>}
        </button>
      ))}
    </div>
  )
}

function Welcome({ onBrowse, planning }: { onBrowse: () => void; planning: boolean }) {
  const title = useRef<HTMLHeadingElement>(null)
  const focusOnChange = useRef(planning)
  const p = usePractice()
  const state = useGameStore()
  const [section, selectSection] = useState<Section | null>(null)
  const setSection = (value: Section | null) => {
    focusOnChange.current = true
    selectSection(value)
  }
  useLayoutEffect(() => {
    if (focusOnChange.current) title.current?.focus()
  }, [section])
  const [goal, pickGoal] = useState(p.goal)
  const target = section && continueTarget(state, courseBookmark(p, section.id), section.id)
  const chapter = target && chapterForTopic(target.topic.id)
  const unit = target && regions.find((r) => r.id === target.topic.region)
  const unitNumber = target && unitOf(target.topic.id)

  return (
    <section className="panel welcome-card mx-auto max-w-4xl p-4 sm:p-8" aria-labelledby="welcome-title" data-testid="welcome">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-extrabold text-hero-deep">Step {section ? 2 : 1} of 2</span>
        <button type="button" className="btn-text text-teal" onClick={onBrowse} data-testid="welcome-dismiss">Browse all sections</button>
      </div>
      <div className="flex items-center gap-4">
        <Mascot mood="happy" size={76} className="shrink-0 max-sm:hidden" />
        <div>
          <h1 ref={title} id="welcome-title" tabIndex={-1} className="scroll-mt-24 font-display text-2xl leading-tight text-chalk sm:text-3xl">
            {section ? `Your ${shortName(section)} plan` : 'What do you want to learn?'}
          </h1>
          <p className="mt-1 font-bold text-dim">
            {section ? chapter?.goal ?? section.blurb : 'Pick a course to preview a lesson. You can switch anytime.'}
          </p>
        </div>
      </div>
      {!section ? (
        <>
          <ul aria-label="Sections" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SECTIONS.map((s) => {
              const count = chaptersFor(s.id).length
              return (
                <li key={s.id}>
                  <button type="button" className="btn-quiet h-full w-full flex-col !gap-1 !px-1 !py-2 !text-sm !normal-case !tracking-normal sm:!py-5"
                    onClick={() => setSection(s)}>
                    <RegionMotif regionId={s.regionIds[0]!} color={sectionPalette(s.id).deep} size={28} />
                    {shortName(s)}
                    <span className="font-sans text-xs font-bold tracking-normal text-dim">{count ? `${count} chapters` : `${learningRegions.length} units`}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <Link to="/play?warmup=1" className="btn-text mt-3 text-sm text-teal" data-testid="welcome-try">Try 3 mixed questions instead</Link>
        </>
      ) : (
        <>
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
            <div className="rounded-2xl p-4" style={{ background: sectionPalette(section.id).soft }}>
              <p className="text-sm font-extrabold" style={{ color: sectionPalette(section.id).deep }}>
                {chapter ? `Chapter ${chapter.number} · ${chapter.title} · ${chapter.topics.length} lessons`
                  : unitNumber ? `Unit ${unitNumber} · ${unit?.name}` : unit?.name ?? 'Lessons complete'}
              </p>
              <p className="mt-1 font-display text-xl leading-tight text-chalk [overflow-wrap:anywhere]" data-testid="welcome-lesson">
                {target?.topic.title ?? 'Revisit any lesson'}
              </p>
              {target && (
                <p className="mt-1 text-sm font-bold text-dim">
                  {target.resumed ? target.detail : `${readingMinutes(target.topic)} min read · ${target.topic.kind === 'boss' ? 'Boss fight' : `${target.topic.questions.length} questions`}`}
                </p>
              )}
              {chapter && (
                <details className="mt-2 border-t border-current/15 text-sm text-chalk">
                  <summary className="cursor-pointer py-3 font-extrabold">Lessons in this chapter</summary>
                  <ol className="list-decimal space-y-2 pl-5">
                    {chapter.topics.map((t) => (
                      <li key={t.id} className="font-bold">
                        {t.title} <span className="text-dim">· {state.topicProgress[t.id]?.completed ? 'Complete' : `${readingMinutes(t)} min read`}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between gap-1 text-sm font-extrabold">
                <span>Questions per day</span>
                <button type="button" className="btn-text text-teal" aria-pressed={goal === 0} onClick={() => pickGoal(0)}>
                  {goal === 0 && <IconCheck size={16} color="currentColor" />} No goal
                </button>
              </div>
              <GoalPicker goal={goal} onPick={pickGoal} compact />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="btn-text text-teal" onClick={() => setSection(null)}>Back</button>
            <Link to={target?.to ?? sectionPath(section.id)} className="btn-cta" data-testid="welcome-start"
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
  const count = todayCount(p)
  const missed = dueMistakes(p).length
  const cards = dueCardCount(state)
  const due = missed + cards
  const cardCount = `${cards} flashcard${cards === 1 ? '' : 's'}`
  const missedCount = `${missed} missed question${missed === 1 ? '' : 's'}`
  const pal = section && sectionPalette(section.id)
  const left = Math.max(0, p.goal - count)
  const nudge = p.goal === 0
    ? 'No daily goal set. Learn at your own pace.'
    : left === 0
      ? 'Goal met for today. Anything more is a bonus.'
      : count === 0 && streak > 0
        ? `One question keeps your ${streak}-day streak going.`
        : `${left} more question${left === 1 ? '' : 's'} to hit today's goal.`
  return (
    <div className={target ? 'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]' : ''} data-testid="today">
      {target && section && pal && (
        <section className="panel flex flex-wrap items-center gap-4 p-4 sm:p-5" aria-labelledby="continue-title" style={{ borderColor: pal.bright, boxShadow: `0 4px 0 ${pal.bright}` }} data-testid="home-continue">
          <Mascot mood="idle" size={64} className="shrink-0 max-sm:hidden" />
          <div className="min-w-0 flex-[1_1_15rem]">
            <p className="text-sm font-extrabold" style={{ color: pal.deep }}>{shortName(section)} · {target.resumed ? 'Continue' : 'Up next'}</p>
            <h2 id="continue-title" className="font-display text-2xl leading-tight text-chalk [overflow-wrap:anywhere]">{target.topic.title}</h2>
            <p className="text-sm font-bold text-dim" data-testid="home-continue-detail">{target.detail}</p>
          </div>
          <Link to={target.to} className="btn-cta w-full sm:w-auto" data-testid="home-continue-link">{target.cta}</Link>
        </section>
      )}
      <section className={`panel grid gap-4 p-4 sm:p-5 ${target ? '' : 'md:grid-cols-2'}`} aria-labelledby="today-title" data-testid="today-goal">
        <h2 id="today-title" className="sr-only">Today</h2>
        <div className="flex items-center gap-4">
          {p.goal > 0 && <GoalRing count={count} goal={p.goal} />}
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl text-chalk tabular-nums" data-testid="today-count">{p.goal && count <= p.goal ? `${count} of ${p.goal} today` : `${count} answered today`}</p>
            <p className="text-sm font-bold text-dim">{nudge}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1 font-display text-xl text-flame-ink tabular-nums" title={`${streak}-day streak`}>
            <IconFlame lit={streak > 0} size={24} /><span className="sr-only">Streak: </span>{streak}
          </span>
        </div>
        <Link to={missed && !cards ? '/revision?s=all&mode=missed' : '/revision?s=all'} className="today-review" data-testid="today-review">
          <span className="font-extrabold text-chalk">
            {due ? `${cards && missed ? due : cards ? cardCount : missedCount} to review` : 'Review is clear'}
          </span>
          <span className="text-sm font-bold text-dim">
            {cards && missed ? `${cardCount} · ${missedCount}`
              : cards ? 'Test your recall' : missed ? 'Try these questions again'
                : p.mistakes.length ? 'Missed questions will appear when they’re due.' : 'Finish a lesson to add flashcards.'}
          </span>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-3xl text-chalk sm:text-4xl">All sections</h1>
        <button type="button" className="btn-text text-teal" onClick={() => setPlanning(true)}>Plan a lesson</button>
      </div>
      <TodayPanel />
      {children}
    </div>
  )
}
