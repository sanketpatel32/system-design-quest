import { Link } from 'react-router-dom'
import { lastSection, sectionOfTopic, sectionPalette } from '../../content/sections'
import { useGameStore, useStreak } from '../../stores/gameStore'
import { GOALS, dismissWelcome, dueMistakes, setGoal, todayCount, usePractice } from '../../lib/fun/practice'
import { continueTarget, dueCardCount, suggestedOrder } from '../../lib/fun/today'
import { Mascot } from '../art/Mascot'
import { IconCheck, IconFlame } from '../icons/HudIcons'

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

/** First visit: a friendly way in that isn't a wall of sections. Everything stays optional. */
function Welcome() {
  const p = usePractice()
  const first = suggestedOrder('system-design')[0]
  return (
    <section className="panel welcome-card p-4 sm:p-6" aria-labelledby="welcome-title" data-testid="welcome">
      <div className="flex items-center gap-5">
        <Mascot mood="happy" size={112} className="shrink-0 max-md:hidden" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <Mascot mood="happy" size={58} className="shrink-0 md:hidden" />
            <h1 id="welcome-title" className="font-display text-2xl leading-tight text-chalk sm:text-4xl">Practice system design</h1>
          </div>
          <p className="mt-2 max-w-prose font-bold text-dim">Try a short warm-up with explanations, or learn how to approach a design interview.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link to="/play?warmup=1" className="btn-cta" data-testid="welcome-try">Try 3 questions</Link>
            {first && <Link to={`/topic/${first.slug}`} className="btn-quiet">Start lesson 1</Link>}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="text-sm font-extrabold text-dim">Questions per day</p>
            <div className="w-full sm:w-56">
              <GoalPicker goal={p.goal} onPick={setGoal} compact />
            </div>
            <button type="button" className="btn-text max-sm:mx-auto sm:ms-auto text-sm text-teal" onClick={() => {
              dismissWelcome()
              document.getElementById('sections-title')?.focus()
            }} data-testid="welcome-dismiss">Browse sections</button>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Returning learner: pick up where you left off, and see today's goal, streak and what's due */
function TodayPanel() {
  const state = useGameStore()
  const p = usePractice()
  const streak = useStreak()
  const target = continueTarget(state, p.last, lastSection())
  const count = todayCount(p)
  const missed = dueMistakes(p).length
  const cards = dueCardCount(state)
  const due = missed + cards
  const cardCount = `${cards} flashcard${cards === 1 ? '' : 's'}`
  const missedCount = `${missed} missed question${missed === 1 ? '' : 's'}`
  const pal = target ? sectionPalette(sectionOfTopic(target.topic.id)) : sectionPalette('system-design')
  const left = Math.max(0, p.goal - count)
  const nudge = p.goal === 0
    ? 'No daily goal set. Learn at your own pace.'
    : left === 0
      ? 'Goal met for today. Anything more is a bonus.'
      : count === 0 && streak > 0
        ? `One question keeps your ${streak}-day streak going.`
        : `${left} more question${left === 1 ? '' : 's'} to hit today's goal.`
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]" data-testid="today">
      {target && (
        <section className="panel flex flex-wrap items-center gap-4 p-4 sm:p-5" aria-labelledby="continue-title" style={{ borderColor: pal.bright, boxShadow: `0 4px 0 ${pal.bright}` }} data-testid="home-continue">
          <Mascot mood="idle" size={64} className="shrink-0 max-sm:hidden" />
          <div className="min-w-0 flex-[1_1_15rem]">
            <p className="text-sm font-extrabold" style={{ color: pal.deep }}>{target.resumed ? 'Pick up where you left off' : 'Up next'}</p>
            <h1 id="continue-title" className="font-display text-2xl leading-tight text-chalk [overflow-wrap:anywhere]">{target.topic.title}</h1>
            <p className="text-sm font-bold text-dim" data-testid="home-continue-detail">{target.detail}</p>
          </div>
          <Link to={target.to} className="btn-cta w-full sm:w-auto" data-testid="home-continue-link">{target.cta}</Link>
        </section>
      )}
      <section className="panel p-4 sm:p-5" aria-labelledby="today-title" data-testid="today-goal">
        {target ? <h2 id="today-title" className="sr-only">Today</h2> : <h1 id="today-title" className="sr-only">Today</h1>}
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
        <Link to={missed && !cards ? '/revision?s=all&mode=missed' : '/revision?s=all'} className="today-review mt-4" data-testid="today-review">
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

export function HomeToday() {
  const p = usePractice()
  const xp = useGameStore((s) => s.xp)
  const lessons = useGameStore((s) => s.lessonProgress)
  const fresh = xp === 0 && Object.keys(lessons).length === 0 && Object.keys(p.days).length === 0
  return !p.welcomeDone && fresh ? <Welcome /> : <TodayPanel />
}
