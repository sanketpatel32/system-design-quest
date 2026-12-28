import { describeTolerance } from '../lib/scoring/estimation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { EstimationQuestion, Question, TradeoffQuestion } from '../content/types'
import { Calculator } from './Calculator'
import { allTopics, topicsById } from '../content/catalog'
import { useLesson } from './useLesson'
import { cachedLesson } from '../content/lessons'
import { closestSequence, gradeQuestion, incompleteReason } from '../lib/scoring/questions'
import { Mascot } from './art/Mascot'
import { BottleneckDiagram } from './BottleneckDiagram'

interface Props {
  question: Question
  onSubmit: (answer: unknown, result: ReturnType<typeof gradeQuestion>) => void
  locked?: boolean
  initialAnswer?: unknown
  /** MCQ hotkeys 1-4 */
  hotkeys?: boolean
  number?: number
  total?: number
  /** Outcome of an earlier, saved attempt: shows its result without regrading */
  reveal?: { correct: boolean }
  /** Duolingo-style mode: a fixed bottom bar holds Submit, and feedback slides up as a coloured sheet */
  sheet?: { hint?: React.ReactNode; onContinue: () => void; continueLabel: string; extra?: React.ReactNode; /** Byte's one-liner, e.g. a combo cheer */ reaction?: string }
  /** Mixed into the drag-order scramble so each attempt gets a new order */
  scrambleSeed?: string
}

const TYPE_LABEL: Record<Question['type'], string> = {
  multiple_choice: 'Pick one',
  spot_bottleneck: 'Spot the bottleneck',
  drag_order: 'Put in order',
  estimation: 'Estimate',
  tradeoff: 'Choose an approach and explain why',
}

/** Deterministic scramble: authored items are stored in the correct order, so showing them as-is leaks the answer. */
function scrambled(ids: string[], seed: string): string[] {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const out = [...ids]
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  if (out.length > 1 && out.every((id, i) => id === ids[i])) out.push(out.shift()!)
  return out
}

function choiceOrder<T extends { id: string }>(options: T[], seed: string): T[] {
  return scrambled(options.map(o => o.id), seed).map(id => options.find(o => o.id === id)!)
}

function verdictStyle(selected: boolean, correct: boolean, reveal: boolean) {
  if (reveal && correct) return 'choice-row-right'
  if (reveal && selected) return 'choice-row-wrong'
  return selected ? 'choice-row-selected' : ''
}

function Verdict({ correct, selected }: { correct: boolean; selected: boolean }) {
  if (!selected && !correct) return null
  return (
    <span data-testid="choice-verdict" className={`mt-1 block text-sm font-extrabold ${correct ? 'text-right-ink' : 'text-wrong-ink'}`}>
      <span aria-hidden>{correct ? '✓' : '✕'}</span>{' '}
      {correct ? (selected ? 'Your answer · correct' : 'Correct answer') : 'Your answer'}
    </span>
  )
}

function OrderList({
  items,
  order,
  disabled,
  onChange,
}: {
  items: { id: string; label: string }[]
  order: string[]
  disabled: boolean
  onChange: (next: string[]) => void
}) {
  const label = (id: string) => items.find((i) => i.id === id)?.label ?? id
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const [announcement, announce] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const focus = useRef<{ to: number; button: number } | null>(null)
  useLayoutEffect(() => {
    if (!focus.current) return
    const { to, button } = focus.current
    focus.current = null
    const row = list.current?.children[to]
    const buttons = row?.querySelectorAll('button')
    if (!buttons || !row) return
    const target = buttons[button]?.disabled ? buttons[1 - button] : buttons[button]
    target?.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'nearest' })
  }, [order])
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= order.length) return
    const next = [...order]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x!)
    if (dragFrom === null) focus.current = { to, button: to > from ? 1 : 0 }
    announce(`Moved “${label(x!)}” to position ${to + 1} of ${order.length}.`)
    onChange(next)
  }
  return (
    <>
    <p className="sr-only" role="status">{announcement}</p>
    <ol ref={list} className="space-y-1.5" aria-label="Order the steps. Drag a card, or use the up and down buttons.">
      {order.map((id, idx) => (
        <li
          key={id}
          className={`order-row ${disabled ? '' : 'cursor-grab'} ${dragOver === idx && dragFrom !== idx ? 'order-row-over' : ''} ${dragFrom === idx ? 'opacity-50' : ''}`}
          draggable={!disabled}
          onDragStart={(e) => {
            setDragFrom(idx)
            e.dataTransfer.effectAllowed = 'move'
          }}
          onDragOver={(e) => {
            if (dragFrom === null) return
            e.preventDefault()
            setDragOver(idx)
          }}
          onDrop={(e) => {
            e.preventDefault()
            if (dragFrom !== null) move(dragFrom, idx)
            setDragFrom(null)
            setDragOver(null)
          }}
          onDragEnd={() => {
            setDragFrom(null)
            setDragOver(null)
          }}
        >
          {!disabled && (
            <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden className="shrink-0 text-dim">
              {[3, 8, 13].map((y) => (
                <g key={y} fill="currentColor"><circle cx="2.5" cy={y} r="1.3" /><circle cx="7.5" cy={y} r="1.3" /></g>
              ))}
            </svg>
          )}
          <span className="order-num tabular-nums" aria-hidden>{idx + 1}</span>
          <span className="min-w-0 flex-1 font-bold text-sm sm:text-base text-chalk [overflow-wrap:anywhere]">{label(id)}</span>
          <span className="flex gap-1">
            <button
              type="button"
              className="order-btn"
              disabled={disabled || idx === 0}
              onClick={() => move(idx, idx - 1)}
              aria-label={`Move "${label(id)}" up`}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 8l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
            <button
              type="button"
              className="order-btn"
              disabled={disabled || idx === order.length - 1}
              onClick={() => move(idx, idx + 1)}
              aria-label={`Move "${label(id)}" down`}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
          </span>
        </li>
      ))}
    </ol>
    </>
  )
}

function FeedbackMark({ ok }: { ok: boolean }) {
  return (
    <svg width="28" height="28" viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <circle cx="10" cy="10" r="10" fill="var(--color-card)" />
      {ok ? (
        <path d="M6 10.5l2.6 2.6L14 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M7 7l6 6M13 7l-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </svg>
  )
}

function hasStructuredTradeoff(q: TradeoffQuestion) {
  return Boolean(q.rationaleOptions?.length && q.correctRationaleIds?.length)
}

function WorkedAnswer({ question }: { question: EstimationQuestion }) {
  return (
    <dl className="rounded-2xl bg-card p-3 grid gap-2 text-sm sm:grid-cols-[7rem_minmax(0,1fr)] [overflow-wrap:anywhere]">
      {question.assumptions.length > 0 && <>
        <dt className="font-bold text-dim">Assumptions</dt>
        <dd className="text-chalk">{question.assumptions.join(' · ')}</dd>
      </>}
      <dt className="font-bold text-dim">Formula</dt>
      <dd className="text-chalk tabular-nums">{question.formula}</dd>
      <dt className="font-bold text-dim">Worked answer</dt>
      <dd className="text-chalk tabular-nums">{question.workedAnswer}</dd>
    </dl>
  )
}

export function RoundQuestion({ topicId, question, ...props }: Omit<Props, 'question'> & {
  topicId: number
  question: Pick<Question, 'id'>
}) {
  const { topic, notice } = useLesson(topicsById.get(topicId))
  const full = topic?.questions.find(q => q.id === question.id)
  return full ? <QuestionRenderer {...props} question={full} /> : notice
}

export function QuestionRenderer({ question, onSubmit, locked, initialAnswer, hotkeys = true, number, total, reveal, sheet, scrambleSeed = '' }: Props) {
  const [answer, setAnswer] = useState<unknown>(initialAnswer)
  const [result, setResult] = useState<ReturnType<typeof gradeQuestion> | null>(null)
  const picked = useRef<HTMLLabelElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const estimate = useRef<HTMLInputElement>(null)
  const prompt = useRef<HTMLHeadingElement>(null)
  const inline = !sheet
  useLayoutEffect(() => {
    // The previous Continue button disappears as the new question mounts.
    prompt.current?.focus({ preventScroll: true })
  }, [question.id])
  // The sheet overlays the answer, while inline feedback follows the answer in the document.
  useLayoutEffect(() => {
    if (!result || !feedback.current) return
    if (inline) {
      feedback.current.focus({ preventScroll: true })
      feedback.current.scrollIntoView({ block: 'nearest' })
      return
    }
    if (!picked.current) return
    const row = picked.current.getBoundingClientRect()
    const overlap = row.bottom + 12 + feedback.current.offsetHeight - window.innerHeight
    if (overlap > 0) window.scrollBy(0, Math.min(overlap, Math.max(0, row.top - 8)))
  }, [result, inline])
  const submitted = locked || result !== null
  // A revised estimate or a newly accepted order can differ from an older, saved mark.
  // Explain today's answer without changing the original score, hearts or completion.
  const checked = !result && reveal && initialAnswer != null ? gradeQuestion(question, initialAnswer) : null
  const changed = checked && reveal && checked.correct !== reveal.correct
  const shown = result ?? (reveal ? {
    correct: reveal.correct,
    feedback: changed
      ? 'The accepted answer has changed. Your saved score stays the same. ' +
        (checked.correct ? 'Your answer works now.' : checked.feedback)
      : reveal.correct ? '' : checked?.feedback ?? '',
  } : null)
  const verdict = changed
    ? shown?.correct ? 'Saved as correct' : 'Saved as incorrect'
    : shown?.correct ? 'Correct' : 'Not this time'
  const sequence = question.type === 'drag_order' && Array.isArray(answer) ? closestSequence(question, answer).sequence : null
  const correction = question.type === 'drag_order' && shown && !(checked ?? shown).correct && (
    <div className="rounded-2xl border border-right-edge bg-right-wash p-3">
      <p className="text-sm font-semibold text-[var(--color-clear)] mb-1.5">{question.alternativeOrders?.length ? 'One correct sequence' : 'Correct sequence'}</p>
      <ol className="list-decimal pl-5 text-sm text-chalk space-y-0.5">
        {(sequence ?? question.correctOrder).map((id, i) => {
          const previous = Array.isArray(answer) ? answer.indexOf(id) : -1
          return <li key={id} className={previous !== i ? 'font-extrabold' : ''}>
            {question.items.find(item => item.id === id)?.label}
            {previous !== -1 && previous !== i && <span className="text-dim font-bold"> · was {previous + 1}</span>}
          </li>
        })}
      </ol>
    </div>
  )
  const orderUntouched = question.type === 'drag_order' && !(Array.isArray(answer) && answer.length === question.items.length)
  const initialOrder = question.type === 'drag_order' && orderUntouched ? scrambled(question.items.map(i => i.id), question.id + scrambleSeed) : null
  // A shuffled list can land on a valid alternative. Never require a learner to disturb a correct answer.
  if (initialOrder && question.type === 'drag_order' && !closestSequence(question, initialOrder).misplaced) initialOrder.reverse()
  // An untouched reorder list is a blank answer: Submit stays disabled, so it can never cost a heart
  const pending = orderUntouched ? 'Move at least one step to set your order.' : incompleteReason(question, answer)
  const submitHint = question.type === 'multiple_choice' ? sheet?.hint : pending ?? sheet?.hint

  const submit = () => {
    if (submitted || orderUntouched) return
    const final = answer
    if (incompleteReason(question, final)) return
    const r = gradeQuestion(question, final)
    setResult(r)
    onSubmit(final, r)
  }

  // Keep an attempt stable while answering. Grades and saved answers always use IDs.
  const shownChoices =
    question.type === 'multiple_choice'
      ? choiceOrder(question.choices, 'mc' + question.id + scrambleSeed)
      : []

  useEffect(() => {
    if (!hotkeys || question.type !== 'multiple_choice' || submitted) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || t.isContentEditable ||
          t.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return
      const n = Number(e.key)
      if (n >= 1 && n <= 4) {
        const choice = shownChoices[n - 1]
        if (!choice) return
        e.preventDefault()
        setAnswer([choice.id])
      }
      if (e.key === 'Enter' && !e.repeat && !t.closest('button, a, summary')) {
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className={sheet ? 'space-y-3 sm:space-y-5' : `panel-slab p-4 sm:p-5 space-y-4 ${hotkeys && !submitted ? 'question-active' : ''}`}>
      {number !== undefined && (
        <p className="text-sm font-extrabold text-teal tabular-nums">
          Question {number}
          {total ? ` of ${total}` : ''} · {TYPE_LABEL[question.type]}
        </p>
      )}
      {sheet
        ? <h2 ref={prompt} tabIndex={-1} className="font-display text-chalk leading-snug [overflow-wrap:anywhere] text-lg sm:text-2xl short:text-lg">{question.prompt}</h2>
        : <p className="font-display text-chalk leading-snug [overflow-wrap:anywhere] text-lg">{question.prompt}</p>}
      {question.type === 'multiple_choice' && (
        <div className="space-y-2">
          {shownChoices.map((c, idx) => {
            const selected = Array.isArray(answer) && answer.includes(c.id)
            const isRight = question.correctChoiceIds.includes(c.id) || (question.alternativeChoiceIds ?? []).includes(c.id)
            const revealNow = shown !== null
            const stateClass = verdictStyle(selected, isRight, revealNow)
            return (
              <label
                key={c.id}
                ref={selected ? picked : undefined}
                className={`choice-row flex gap-2.5 items-center px-3 py-2.5 sm:gap-3 sm:p-3.5 ${submitted ? '' : 'cursor-pointer'} ${stateClass}`}
              >
                <input
                  type="radio"
                  name={`mcq-${question.id}`}
                  className="choice-input"
                  aria-label={c.label}
                  disabled={submitted}
                  checked={selected}
                  onChange={() => setAnswer([c.id])}
                />
                <kbd className="kbd shrink-0">{idx + 1}</kbd>
                <span className="min-w-0 flex-1 font-bold leading-snug text-chalk [overflow-wrap:anywhere]">
                  {c.label}
                  {revealNow && <Verdict correct={isRight} selected={selected} />}
                </span>
              </label>
            )
          })}
        </div>
      )}
      {question.type === 'spot_bottleneck' && (
        <BottleneckDiagram
          question={question}
          picked={Array.isArray(answer) ? (answer as string[]) : []}
          disabled={submitted}
          reveal={shown !== null}
          onPick={(id) => setAnswer([id])}
        />
      )}
      {question.type === 'drag_order' && (
        <OrderList
          items={question.items}
          order={initialOrder ?? answer as string[]}
          disabled={submitted}
          onChange={setAnswer}
        />
      )}
      {!sheet && correction}
      {question.type === 'estimation' && (
        <div className="space-y-3">
          <label className="block">
            <span className="text-sm font-extrabold text-dim">Your estimate</span>
            <span className="mt-2 flex max-w-md items-stretch">
              <input
                type="number"
                ref={estimate}
                inputMode="decimal"
                enterKeyHint="done"
                min={0}
                // Phones: once the keyboard is up, bring the field to the middle so neither the keyboard nor the Submit bar hides it
                onFocus={(e) => {
                  const el = e.currentTarget
                  if (window.matchMedia?.('(max-width: 1023px)').matches) window.setTimeout(() => {
                    if (document.activeElement === el) el.scrollIntoView({ block: 'center' })
                  }, 300)
                }}
                disabled={submitted}
                className="field w-full min-w-0 rounded-r-none !min-h-[60px] !text-xl sm:!text-2xl font-extrabold tabular-nums"
                value={typeof answer === 'string' ? answer : ''}
                onChange={(e) => setAnswer(e.target.value)}
                step="any"
                aria-label={`Your estimate in ${question.unit}`}
              />
              <span className="grid max-w-[50%] place-items-center rounded-r-2xl border-2 border-l-0 border-[var(--color-rail)] bg-[var(--color-sky)] px-3 text-center leading-tight font-extrabold text-teal sm:px-4">
                {question.unit}
              </span>
            </span>
            <span className="mt-1.5 block text-xs text-dim" data-testid="estimation-tolerance">
              {question.tolerance === 0 ? 'Enter the exact number.' : `${describeTolerance(question.tolerance)} of the target is correct.`}
            </span>
          </label>
          {!submitted && <Calculator nonNegative onApply={value => {
            setAnswer(value)
            estimate.current?.focus()
          }} />}
          {submitted && !sheet && <WorkedAnswer question={question} />}
        </div>
      )}
      {question.type === 'tradeoff' && (
        <div className="space-y-3">
          <div>
            <p className="text-sm font-extrabold text-dim mb-2">Constraints</p>
            <ul className="flex flex-wrap gap-2">
              {question.constraints.map((c) => (
                <li key={c} className="rounded-full bg-flame-wash px-3 py-1 text-sm font-extrabold text-flame-ink-2">{c}</li>
              ))}
            </ul>
          </div>
          <p className="text-sm font-extrabold text-dim pt-1">Choose an approach</p>
          {choiceOrder(question.approaches, 'decision' + question.id + scrambleSeed).map(a => {
            const selected = (answer as { approachId?: string })?.approachId === a.id
            const correct = question.correctApproachId === a.id
            return <label key={a.id} className={`choice-row flex gap-2.5 items-center px-3 py-2.5 sm:gap-3 sm:p-3.5 ${submitted ? '' : 'cursor-pointer'} ${verdictStyle(selected, correct, !!shown)}`}>
              <input
                type="radio"
                className="mt-1"
                name={`approach-${question.id}`}
                disabled={submitted}
                checked={selected}
                onChange={() =>
                  setAnswer({
                    approachId: a.id,
                    rationaleIds: (answer as { rationaleIds?: string[] })?.rationaleIds ?? [],
                  })
                }
              />
              <span>
                <span className="block font-extrabold text-chalk">{a.label}</span>
                <span className="block text-[0.9375rem] font-semibold text-dim mt-0.5">{a.description}</span>
                {shown && <Verdict correct={correct} selected={selected} />}
              </span>
            </label>
          })}
          {hasStructuredTradeoff(question) ? (
            <div className="space-y-2.5 pt-3">
              <p className="text-sm font-extrabold text-dim">Why? Pick every reason that applies</p>
              {choiceOrder(question.rationaleOptions, 'reasons' + question.id + scrambleSeed).map(opt => {
                const ids = (answer as { rationaleIds?: string[] })?.rationaleIds ?? []
                const checked = ids.includes(opt.id)
                const correct = question.correctRationaleIds.includes(opt.id)
                return (
                  <label key={opt.id} className={`choice-row flex gap-3 items-center p-3 font-bold text-chalk ${submitted ? '' : 'cursor-pointer'} ${verdictStyle(checked, correct, !!shown)}`}>
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      disabled={submitted}
                      checked={checked}
                      onChange={(e) => {
                        const cur = new Set(ids)
                        if (e.target.checked) cur.add(opt.id)
                        else cur.delete(opt.id)
                        setAnswer({
                          approachId: (answer as { approachId?: string })?.approachId ?? '',
                          rationaleIds: [...cur],
                        })
                      }}
                    />
                    <span>{opt.label}{shown && <Verdict correct={correct} selected={checked} />}</span>
                  </label>
                )
              })}
            </div>
          ) : (
            <textarea
              disabled={submitted}
              className="w-full field"
              rows={3}
              aria-label="Explain your choice"
              value={(answer as { rationale?: string })?.rationale ?? ''}
              onChange={(e) =>
                setAnswer({
                  approachId: (answer as { approachId?: string })?.approachId ?? '',
                  rationale: e.target.value,
                })
              }
            />
          )}
        </div>
      )}
      {!submitted && !sheet && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={submit} className="btn-cta" disabled={pending !== null}>
            Submit
          </button>
          {pending && <span className="text-sm text-dim">{pending}</span>}
        </div>
      )}
      {!submitted && sheet && (
        <div className="quizbar">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3 sm:py-4 short:py-2">
            {submitHint && <span className="min-w-0 text-sm font-bold text-dim">{submitHint}</span>}
            <button type="button" onClick={submit} className={`btn-cta ml-auto shrink-0 sm:min-w-[160px] ${submitHint ? '' : 'max-sm:w-full'}`} disabled={pending !== null}>
              Submit
            </button>
          </div>
        </div>
      )}
      {shown && !sheet && (
        <div ref={feedback} tabIndex={-1} className={`feedback scroll-mb-24 ${shown.correct ? 'feedback-ok' : 'feedback-miss'}`} role="status">
          <p className="font-display flex items-center gap-2">
            <FeedbackMark ok={shown.correct} />
            {verdict}
          </p>
          {shown.feedback && shown.feedback !== 'Correct.' && <p className="text-sm mt-1">{shown.feedback}</p>}
        </div>
      )}
      {submitted && !sheet && (
        <p className="text-sm text-dim leading-relaxed border-t-2 border-[var(--color-rail)] pt-3">
          {question.explanation}
        </p>
      )}
      {submitted && !sheet && !shown?.correct && <ReviewConcept question={question} />}
      {submitted && !sheet && <WhyNotOthers question={question} />}
      {shown && sheet && (
        <>
          <div aria-hidden className="h-72" />
          <div ref={feedback} className={`sheet overscroll-contain ${shown.correct ? 'sheet-ok' : 'sheet-miss'}`} role="status" data-testid="feedback-sheet">
            <div className="mx-auto flex max-h-[inherit] max-w-3xl flex-col sm:flex-row sm:items-end">
              <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-2 sm:max-h-[inherit] sm:py-5" tabIndex={0} role="region" aria-label="Answer explanation">
                <div className="flex items-center gap-2">
                  <p className="sheet-title flex items-center gap-2">
                    <FeedbackMark ok={shown.correct} />
                    {verdict}
                  </p>
                  {result && sheet.reaction && <span className="text-sm font-extrabold" data-testid="byte-reaction">{sheet.reaction}</span>}
                  <Mascot mood={shown.correct ? 'happy' : 'sad'} size={44} className={`ml-auto shrink-0 short:hidden ${shown.correct ? 'anim-pop' : 'anim-wiggle'}`} />
                </div>
                <div className="mt-1 space-y-2 [overflow-wrap:anywhere]">
                  {shown.feedback && shown.feedback !== 'Correct.' && <p className="font-extrabold">{shown.feedback}</p>}
                  {correction}
                  <p className="leading-relaxed text-chalk">{question.explanation}</p>
                  {question.type === 'estimation' && (
                    <details className="text-chalk">
                      <summary className="min-h-11 py-2 font-extrabold cursor-pointer">Show the calculation</summary>
                      <WorkedAnswer question={question} />
                    </details>
                  )}
                  {!shown.correct && <ReviewConcept question={question} />}
                  <WhyNotOthers question={question} />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-stretch gap-1 px-4 pt-2 pb-3 sm:max-w-[40%] sm:py-5">
                {sheet.extra}
                <button
                  type="button"
                  autoFocus
                  // A held-down Enter (auto-repeat) must not skip straight past the feedback
                  onKeyDown={(e) => { if (e.repeat && e.key === 'Enter') e.preventDefault() }}
                  className="btn-cta min-w-[180px]"
                  onClick={sheet.onContinue}
                >
                  {sheet.continueLabel}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/** Revisit the idea in place without abandoning a quiz or a practice round. */
function ReviewConcept({ question }: { question: Question }) {
  const topic = allTopics.find(t => t.questions.some(q => q.id === question.id))
  if (!topic || !question.concept) return null
  const { concept } = question
  const card = cachedLesson(topic.id)?.cards.find(c => c.teaches?.includes(concept))
  if (!card) return null
  return (
    <details data-testid="review-concept" className="text-chalk">
      <summary className="min-h-11 cursor-pointer py-2 font-extrabold">Revisit “{card.title}”</summary>
      <div className="rounded-xl bg-card p-3">
        <p>{card.body}</p>
        {card.steps && <ol className="mt-2 list-decimal space-y-1 ps-5">{card.steps.map((line, i) => <li key={i}>{line}</li>)}</ol>}
        {card.note && <p className="mt-2">{card.note}</p>}
      </div>
    </details>
  )
}

/** Tradeoff questions explain every tempting-but-wrong reason, not just the one you picked */
function WhyNotOthers({ question }: { question: Question }) {
  if (question.type !== 'tradeoff' || !question.rationaleConflicts) return null
  const items = Object.entries(question.rationaleConflicts)
    .map(([id, why]) => ({ id, why, label: question.rationaleOptions.find((o) => o.id === id)?.label }))
    .filter((x) => x.label)
  if (!items.length) return null
  return (
    <details className="why-others mt-2" data-testid="why-others">
      <summary className="tap-link cursor-pointer text-sm font-extrabold">Why the other reasons fail ({items.length})</summary>
      <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1 text-sm leading-relaxed">
        {items.map((x) => (
          <li key={x.id}><span className="font-extrabold block">“{x.label}”</span>{x.why}</li>
        ))}
      </ul>
    </details>
  )
}
