import { Activity, lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import type { LessonCard, Topic } from '../content/types'
import { experimentsFor } from '../content/summary'
import { ProblemLab } from './ProblemLab'
import { CardDemo } from './CardDemo'
import { paragraphs } from '../lib/fun/fun'
import { PASS_PERCENT } from '../lib/scoring/quiz'
import { useGameStore } from '../stores/gameStore'

const InteractiveBlock = lazy(() => import('./InteractiveBlock').then(m => ({ default: m.InteractiveBlock })))
const ReferencePath = lazy(() => import('./ReferencePath').then(m => ({ default: m.ReferencePath })))

/** A case is a free experiment. Only the original zero-based card indices go into saved progress. */
const CASE = -1

export function LessonDeck({ topic, initialIndex, answered }: {
  topic: Topic
  initialIndex: number
  answered: number
}) {
  const { cards, interactive, problem, questions } = topic
  const total = cards.length + (interactive ? 1 : 0)
  const last = total - 1
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const step = params.get('step')
  const number = Number(step)
  const requested = step === 'fix' ? CASE : step === 'explain' ? 0 :
    Number.isInteger(number) && number > 0 && number <= total ? number - 1 : initialIndex
  const index = Math.max(CASE, Math.min(requested, last))
  // Mount activities on demand. Hiding one pauses its effects but preserves its controls.
  const [visited, remember] = useState<number[]>([])
  const [resets, reset] = useState<Record<number, number>>({})
  const [labsOpen, showLabs] = useState(false)
  const labButton = useRef<HTMLButtonElement>(null)
  const labsId = useId()
  const setIndex = (to: number) => {
    showLabs(false)
    if (to === index) {
      if (labsOpen) labButton.current?.focus()
      return
    }
    if (index >= 0 && !visited.includes(index)) remember([...visited, index])
    const next = new URLSearchParams(params)
    next.set('step', to === CASE ? 'fix' : String(to + 1))
    setParams(next, { replace: true, state })
    // The next click may leave this route before a deferred render commits.
    // Save an explicit choice now. The effect below also covers direct links.
    if (to !== CASE) record(topic.id, to, total)
  }
  const tried = !!state?.trial
  const card = cards[index]
  const atCase = index === CASE
  const atPractice = index === cards.length
  const deck = useRef<HTMLDivElement>(null)
  const previous = useRef(index)
  const record = useGameStore(s => s.recordLessonCard)
  const boss = topic.kind === 'boss'
  const quizUrl = `/${boss ? 'boss' : 'quiz'}/${topic.slug}`
  // Keep the exact card, problem attempt and return destination across a quiz detour.
  const quizState = { fromLesson: { step: atCase ? 'fix' : index + 1, entry: state } }
  const quizAction = boss ? 'Start boss fight' : answered === questions.length ? 'View results' : answered ? 'Resume quiz' : 'Take the quiz'

  useLayoutEffect(() => {
    if (previous.current === index) return
    previous.current = index
    const el = deck.current
    const heading = el?.querySelector<HTMLElement>('[data-active="true"] h2')
    if (!el || !heading) return
    // Do not leave keyboard focus on a control that has just disappeared.
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    const bounds = el.getBoundingClientRect()
    if (bounds.top < 64 || bounds.bottom > window.innerHeight - 72) el.scrollIntoView({ block: 'start' })
  }, [index])

  useEffect(() => {
    if (index !== CASE) record(topic.id, index, total)
  }, [index, record, topic.id, total])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (labsOpen) {
        if (e.key === 'Escape' && deck.current?.contains(target) && !e.defaultPrevented) {
          showLabs(false)
          labButton.current?.focus()
        }
        return
      }
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || target.isContentEditable ||
          target.closest('input, textarea, select, summary, dialog, [role="dialog"], [role="menu"], [role="tablist"], pre') ||
          (target !== document.body && !target.matches('main, main h1') && !deck.current?.contains(target))) return
      if (e.key === 'ArrowRight') setIndex(Math.min(last, index + 1))
      if (e.key === 'ArrowLeft') setIndex(Math.max(CASE, index - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const steps = [...cards.map(c => c.title), ...(interactive ? [interactive.title] : [])]
  const labs = experimentsFor(topic)
  const suggested = labs.find(lab => lab.sql) ?? labs[0]
  const demoIndex = suggested ? suggested.step - 1 : -1
  const activity = (i: number) => cards[i]?.demo === 'sql' ? 'SQL exercise' :
    cards[i]?.demo ? 'Lab' : cards[i]?.rehearsal ? 'Rehearsal' :
    cards[i] && boss && i === 2 ? 'Sketch' : i === cards.length ? 'Practice' : null
  const first = () => setIndex(0)
  const resetLabel = card?.demo ? 'lab' : atPractice && interactive?.kind === 'slider' ? 'practice' : null
  return (
    <div ref={deck} className="lesson-workspace scroll-mt-[4.5rem] short:scroll-mt-2">
      <div className="lesson-track" role="group" aria-label="Lesson steps">
        <button type="button" aria-current={atCase ? 'step' : undefined} onClick={() => setIndex(CASE)} aria-label="Try a fix">
          <span className="full-step-label">Try a fix</span><span className="small-step-label">Fix</span>
        </button>
        <button type="button" aria-current={card ? 'step' : undefined} onClick={first}>{boss ? 'Brief' : 'Explain'}</button>
        <button type="button" aria-expanded={labsOpen} aria-controls={labsId} ref={labButton}
          className="lab-switch" onClick={() => showLabs(!labsOpen)}>
          <svg className="hidden sm:block" width="18" height="18" viewBox="0 0 20 20" aria-hidden>
            <path d="M7 2h6M8 2v6L3 16q-1 2 2 2h10q3 0 2-2l-5-8V2M6 12h8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Labs
          <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden><path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div id={labsId} hidden={!labsOpen} className="lab-shortcuts" role="group" aria-label="Labs and diagram">
          {labsOpen && labs.map(lab => (
            <button type="button" key={lab.step} className="lesson-jump" onClick={() => setIndex(lab.step - 1)}
              aria-current={lab.step - 1 === index ? 'step' : undefined}>
              <span className="step-count" aria-hidden>{lab.step}</span>
              <span>
                <span className="block text-xs font-extrabold text-teal-shadow">
                  {lab.sql ? 'Run SQL' : lab.kind === 'trace' ? 'Trace a request' : lab.kind === 'rehearsal' ? 'Rehearse an answer' : 'Lab'}
                </span>
                {lab.title}
              </span>
            </button>
          ))}
          {labsOpen && <button type="button" className="lesson-jump text-teal" onClick={() => {
            showLabs(false)
            const figure = document.querySelector<HTMLElement>('.lesson-page .sketch-figure')
            const parent = figure?.closest('details')
            if (parent) parent.open = true
            const target = figure?.querySelector('button')
            if (!target) return
            target.focus({ preventScroll: true })
            requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }))
          }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <rect x="2" y="8" width="7" height="7" rx="2" /><path d="M9 11.5h3V6h3m-3 5.5V18h3" />
              <rect x="15" y="3" width="7" height="6" rx="2" /><rect x="15" y="15" width="7" height="6" rx="2" />
            </svg>
            View diagram
          </button>}
        </div>
        {interactive && <button type="button" aria-current={atPractice ? 'step' : undefined} onClick={() => setIndex(last)}>Practise</button>}
        <Link to={quizUrl} state={quizState} data-testid="skip-to-quiz">{boss ? 'Boss fight' : 'Quiz'}
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </div>
      <div hidden={!atCase} data-active={atCase} className="panel p-4 sm:p-7">
          <ProblemLab problem={problem} initial={state?.trial}
            onTry={trial => setParams(params, { replace: true, state: { ...state, trial } })} next={
            <>
              <button className="btn-cta w-full" type="button" onClick={first}>{boss ? 'Explore the brief' : 'See how it works'}</button>
              {demoIndex > 0 && (
                <button className="btn-text mt-1 w-full justify-center gap-2 text-sm text-teal" type="button"
                  aria-describedby={`step-${demoIndex}`} onClick={() => setIndex(demoIndex)}>
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden><path d="M4 2.5v11L13 8Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /></svg>
                  {suggested?.sql ? 'Try it in SQL' : suggested?.kind === 'trace' ? 'Trace a request' :
                    suggested?.kind === 'rehearsal' ? 'Rehearse an answer' : 'Open lab'}
                </button>
              )}
            </>
          } />
      </div>
      <div className={atCase ? 'mt-6' : 'lesson-reading'}>
        <article className="lesson-deck panel flex min-w-0 flex-col" hidden={atCase}>
          <div className="flex-1 px-4 pt-4 pb-5 sm:px-7 sm:pt-6 sm:pb-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold text-dim">
              <span className="tabular-nums">Card {index + 1} of {total}{resetLabel && ` · ${activity(index)}`}</span>
              {resetLabel ? (
                <button type="button" className="btn-text text-teal text-sm -my-3 gap-1.5"
                  onClick={() => reset({ ...resets, [index]: (resets[index] ?? 0) + 1 })}>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                    <path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 1.4 7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                  </svg>
                  Reset {resetLabel}
                </button>
              ) : <span>{atPractice ? 'Unscored practice' : activity(index) ?? card?.accent}</span>}
            </div>
            {steps.map((name, i) => {
              const item = cards[i]
              const active = i === index
              if (!active && (!visited.includes(i) || !activity(i))) return null
              return (
                <div key={i} data-active={active} hidden={!active} className={active && item ? 'lesson-copy' : undefined}>
                  <Activity mode={active ? 'visible' : 'hidden'}>
                    {item ? <Explanation card={item} topic={topic} index={i} revision={resets[i]} /> : interactive && (
                      <>
                        <h2 className="text-xl sm:text-2xl leading-tight mb-3">{name}</h2>
                        <Suspense fallback={<p role="status">Opening practice…</p>}>
                          <InteractiveBlock key={resets[i]} item={interactive} />
                        </Suspense>
                      </>
                    )}
                  </Activity>
                </div>
              )
            })}
            {index === last && !answered && (
              <p className="mt-5 text-sm text-dim">{boss ? 'Build a design and defend it in six stages.' :
                `Next up is the quiz. Get ${Math.ceil(questions.length * PASS_PERCENT / 100)} of ${questions.length} right to pass. You can retry.`}</p>
            )}
          </div>
          <div className="lesson-actions rounded-b-[18px] border-t border-rail bg-card px-4 pt-3 pb-4 sm:px-7 sm:pt-4 sm:pb-5" data-final={index === last}>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setIndex(index - 1)}
                className="btn-quiet !px-4" aria-label={index === 0 ? 'Back to problem' : 'Previous card'}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                <span className="hidden sm:inline">{index === 0 ? 'Back to problem' : 'Previous'}</span>
              </button>
              {index === last ? (
                <Link to={quizUrl} state={quizState} className="btn-cta flex-1">{quizAction}</Link>
              ) : (
                <button type="button" onClick={() => setIndex(index + 1)} className="btn-cta flex-1">
                  {index + 1 === cards.length ? 'Practise now' : 'Next card'}
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                </button>
              )}
            </div>
          </div>
        </article>
        <section className="lesson-outline" aria-labelledby="outline-title" data-testid={index === last ? 'lesson-recap' : undefined}>
          <h2 className="text-lg mb-2" id="outline-title">
            {atCase ? tried ? 'Explore the reasoning' : 'Inside this lesson' : index === last ? 'Revisit a card' : 'Walkthrough'}
          </h2>
          <ol className={atCase ? 'grid gap-x-5 sm:grid-cols-2' : ''}>
            {steps.map((name, i) => (
              <li key={i}>
                <button type="button" onClick={() => setIndex(i)} aria-current={i === index ? 'step' : undefined}
                  className="lesson-jump" aria-label={`Go to card ${i + 1}`} aria-describedby={`step-${i}`}>
                  <span className="step-count" aria-hidden>{i + 1}</span>
                  <span id={`step-${i}`}>
                    {activity(i) && <span className="block text-xs font-extrabold text-teal-shadow">{activity(i)}</span>}
                    {name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

type Draft = { text: string; checks: number[] }
function Rehearsal({ exercise }: {
  exercise: NonNullable<LessonCard['rehearsal']>
}) {
  const [draft, update] = useState<Draft>({ text: '', checks: [] })
  return (
    <div className="card-demo" data-testid="rehearsal">
      <label className="block font-extrabold">
        Your answer
        <textarea className="field my-2 block min-h-28 w-full text-base font-semibold" rows={3}
          placeholder="Say it aloud or try a few lines here." value={draft.text}
          onChange={e => update({ ...draft, text: e.currentTarget.value })} />
      </label>
      <p className="text-sm text-dim">This draft lasts until you leave the lesson.</p>
      <details className="mt-1">
        <summary className="cursor-pointer font-extrabold min-h-11 content-center text-teal-shadow">Compare with an example</summary>
        <blockquote className="my-2 rounded-xl bg-card p-3">{exercise.example}</blockquote>
        <fieldset>
          <legend className="font-extrabold mt-3">What did you cover?</legend>
          {exercise.checks.map((text, i) =>
            <label key={text} className="flex items-center gap-3 min-h-11 py-1 cursor-pointer">
              <input className="size-5 shrink-0 accent-teal" type="checkbox" checked={draft.checks.includes(i)}
                onChange={e => update({ ...draft, checks: e.currentTarget.checked ? [...draft.checks, i] : draft.checks.filter(c => c !== i) })} />
              {text}
            </label>)}
        </fieldset>
        <p role="status" className="mt-1 text-sm font-bold text-teal-shadow">
          {draft.checks.length === exercise.checks.length
            ? 'Try saying it once more without looking at the example.'
            : 'Add a missing detail in your own words.'}
        </p>
      </details>
    </div>
  )
}

function Explanation({ card, topic, index, revision }: { card: LessonCard; topic: Topic; index: number; revision?: number }) {
  // Short, optional recall stops between ideas. Opening them does not change the review schedule.
  const recall = index % 2 === 1 ? topic.flashcards[Math.floor(index / 2)] : null
  return (
    <>
      <h2 className="mb-3 text-xl leading-tight sm:text-2xl">{card.title}</h2>
      <div className="space-y-3">
        {paragraphs(card.body).map((part, i) => <p key={i}>{part}</p>)}
      </div>
      {card.demo && <CardDemo key={revision} card={card} />}
      {index === 2 && topic.boss && (
        <Suspense fallback={<p role="status">Opening diagram…</p>}>
          <ReferencePath boss={topic.boss} />
        </Suspense>
      )}
      {card.rehearsal && <Rehearsal exercise={card.rehearsal} />}
      {card.steps && card.demo !== 'interview' && (
        <ol className="flow mt-5" aria-label="Steps">
          {card.steps.map((step, i) => (
            <li key={i} className="flow-step">
              <span className="flow-dot tabular-nums" style={{ borderColor: 'var(--accent)' }} aria-hidden>{i + 1}</span>
              <span className="font-bold">{step}</span>
            </li>
          ))}
        </ol>
      )}
      {card.note && <p className="mt-4 rounded-2xl bg-right-wash p-4" data-testid="card-note">{card.note}</p>}
      {recall && (
        <details className="recall mt-5">
          <summary><span className="block text-sm font-extrabold text-teal-shadow">Quick check</span>{recall.front}</summary>
          <p>{recall.back}</p>
        </details>
      )}
    </>
  )
}
