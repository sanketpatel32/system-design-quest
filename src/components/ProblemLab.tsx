import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Problem } from '../content/types'
import { IconCheck } from './icons/HudIcons'
import { Mascot } from './art/Mascot'
import { ProblemPreview, Scoreboard, StationBoard } from './ProblemPreview'
import './problem.css'
import { trialResult, type Trial, type Change } from '../lib/interactive/experiments'

/** The counter at the pizza shop. The receipt stays real text, including the amount. */
function Pizza() {
  return (
    <svg className="pizza" viewBox="0 0 180 180" fill="none" aria-hidden>
      <circle cx="90" cy="96" r="82" fill="#b34717" />
      <circle cx="90" cy="88" r="81" fill="#f99732" stroke="#963e11" strokeWidth="4" />
      <circle cx="90" cy="86" r="75" fill="#ffce69" />
      <circle cx="90" cy="86" r="65" fill="#e35326" stroke="#cc5925" strokeWidth="3" />
      <path d="M68 30Q79 24 96 29T125 41Q148 50 146 76T143 111Q137 122 124 133T93 142Q69 149 62 136T40 115Q31 104 35 93T36 64Q46 41 57 42T68 30" fill="#ffdf71" />
      {[0, 60, 120].map(angle => <path key={angle} d="M90 8V167" transform={`rotate(${angle} 90 87)`} stroke="#cc6829" strokeWidth="2.5" />)}
      {[[65, 48], [117, 49], [45, 86], [83, 82], [128, 96], [106, 124], [65, 119]].map(([x, y]) =>
        <g key={x! + '-' + y} transform={`translate(${x} ${y})`}>
          <circle r="12" fill="#e54a32" stroke="#b93720" strokeWidth="2.5" />
          <path d="M-7 0Q-6-6 1-7" stroke="#ff9672" strokeLinecap="round" strokeWidth="3" />
        </g>)}
      {[[52, 69], [89, 49], [128, 66], [100, 104], [42, 111], [77, 135]].map(([x, y], i) =>
        <path key={x} d="M-8 5Q-8-9 8-6Q8 5-8 5Z" transform={`translate(${x} ${y}) rotate(${i * 70})`} fill="#509c3a" stroke="#327634" strokeWidth="2" />)}
      <path d="M23 61Q32 33 61 21M124 22Q141 32 148 46" stroke="#ffebad" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** Clock positions for the cache placement exercise. Results stay readable in the adjacent list. */
function CacheRing({ added }: { added?: number }) {
  function point(hour: number, r = 85) {
    const angle = Math.PI * hour / 6
    return { x: 112 + r * Math.sin(angle), y: 112 - r * Math.cos(angle) }
  }
  const start = point(added ? Math.floor(added / 4) * 4 : 0)
  const end = point(added ?? 0)
  return (
    <svg className="cache-ring" aria-hidden viewBox="0 0 224 224" fill="none">
      <circle cx="112" cy="112" r="85" stroke="var(--color-sky-edge)" strokeWidth="7" />
      {added && <path d={`M${start.x} ${start.y} A85 85 0 0 1 ${end.x} ${end.y}`} stroke="var(--mark)" strokeWidth="8" />}
      <path d="M87 105a26 26 0 1 1 6 25m-2 11 1-12 12 1" stroke="var(--color-dim)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {Array.from({ length: 12 }, (_, i) => {
        const hour = i + 1
        const cache = hour % 4 === 0 || hour === added
        const key = [1, 5, 10].includes(hour)
        const { x, y } = point(hour, cache || key ? 85 : 87)
        return (
          <g key={hour} transform={`translate(${x} ${y})`}>
            {cache && <rect x="-17" y="-17" width="34" height="34" rx="9" fill={hour === added ? 'var(--mark)' : 'var(--color-teal-shadow)'} />}
            {key && <circle r="15" fill="var(--color-gold-soft-2)" stroke="var(--color-gold-ink-2)" strokeWidth="2" />}
            <text fill={cache ? 'var(--color-card)' : 'var(--color-chalk)'} textAnchor="middle" y="6"
              fontSize={cache || key ? '18' : '16'} fontWeight="900">{hour}</text>
          </g>
        )
      })}
    </svg>
  )
}

function Display({ problem, change, assign, sent, trial, run }: {
  problem: Problem
  change?: Change
  assign: (worker: number) => void
  sent: number
  trial: Trial
  run: (trial: Trial) => void
}) {
  const { view, labels, before, caption, actions, experiment } = problem
  const [opened, open] = useState<number>()
  const destination = useId()
  const values = change?.values ?? before
  const magnitude = (value: string) => parseFloat(value.replaceAll(',', ''))
  const limit = experiment?.kind === 'dispatch' ? experiment.capacity : 0
  const max = view === 'bars' ? Math.max(1, ...[...before, ...actions.flatMap(a => a.values)].map(magnitude),
    ...(experiment?.kind === 'dispatch' ? before.map(v => magnitude(v) + experiment.jobs) : [])) : 1
  const links = experiment?.kind === 'links'
  const share = experiment?.kind === 'share' || experiment?.kind === 'pack'
  return (
    <figure className={`scene scene-${view}`} data-testid="case-display">
      <figcaption>
        {view === 'screen' && <span className="window-dots" aria-hidden><i /><i /><i /></span>}
        {view === 'terminal' && <span aria-hidden>$_</span>}
        {experiment?.kind === 'scores' ? 'Replay the last ball' : caption}
        <span className="scene-state">{change ? 'Result' : 'Original'}</span>
      </figcaption>
      {view === 'receipt' && <Pizza />}
      {experiment?.kind === 'pack' && <StationBoard values={values} config={experiment} />}
      {experiment?.kind === 'scores' && <>
        <Scoreboard shot={trial.shot ?? 1} onShot={shot => run({ ...trial, shot })} />
        <p className="text-sm mb-2">{caption}</p>
      </>}
      {problem.preview && <ProblemPreview preview={problem.preview} values={values} alternate={!!trial.alternate}
        index={change ? actions.indexOf(change) : -1} />}
      {experiment?.kind === 'ring' && <CacheRing added={change && experiment.positions[actions.indexOf(change)]} />}
      <dl>
        {labels.map((label, index) => {
          const value = values[index]!
          const changed = value !== before[index]
          return (
            <div key={index} data-changed={changed} data-over={limit > 0 && magnitude(value) > limit}>
              <dt>
                {view === 'trace' && <span className="trace-step" aria-hidden>{index + 1}</span>}
                {share ? (
                  <label className="flex gap-2 items-center cursor-pointer min-h-11">
                    <input type="checkbox" checked={value !== 'Omitted'} className="size-5 shrink-0 accent-teal-shadow"
                      onChange={e => run({ fields: values.flatMap((v, i) => {
                        const included = i === index ? e.currentTarget.checked : v !== 'Omitted'
                        return included ? [i] : []
                      }) })} />
                    {label}
                  </label>
                ) : label}
              </dt>
              <dd>
                {view === 'bars' && <span className="scene-bar" aria-hidden>
                  <i style={{ transform: `scaleX(${magnitude(value) / max})` }} />
                  {changed && !limit && <b className="bar-origin" style={{ left: `${magnitude(before[index]!) * 100 / max}%` }} />}
                  {limit > 0 && <b style={{ left: `${limit * 100 / max}%` }} />}
                </span>}
                {links ? (
                  <a className="scene-link" href={`#${destination}-${index}`}
                    onClick={e => { e.preventDefault(); open(index) }} aria-current={opened === index ? 'true' : undefined}>{value}</a>
                ) : (
                  <span>
                    {changed && <span className="sr-only">Was {before[index]}. Now </span>}
                    {experiment?.kind === 'pack' && changed
                      ? <><s aria-hidden>{before[index]}</s><span className="sr-only">{value}</span></>
                      : value}
                  </span>
                )}
                {experiment?.kind === 'dispatch' && (
                  <button type="button" className="btn-quiet !p-0 size-11" aria-label={`Send a job to ${label}`}
                    aria-disabled={sent >= experiment.jobs} onClick={() => { if (sent < experiment.jobs) assign(index) }}>+</button>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      {view === 'bars' && !limit && values.some((v, i) => v !== before[i]) && (
        <p className="bar-key"><span aria-hidden /> Original value</p>
      )}
      {links && <div className="link-result" role="status">
        {experiment.destinations.map((train, i) => (
          <p key={train} hidden={opened !== i} id={`${destination}-${i}`}>{train} · {experiment.target === i ? change?.solved ? 'Right train' : 'Right train, but could you tell?' : 'Wrong train'}</p>
        ))}
      </div>}
    </figure>
  )
}

/** Show only runs the learner actually tried, including a changed constraint
 * or retry count. Deliberately omit repeated rows when the change is small. */
function CompareTries({ base, previous, trial, choice }: {
  base: Problem; previous: Trial; trial: Trial; choice: Change
}) {
  const last = trialResult(base, previous).choice
  if (!last) return null
  const control = base.experiment
  function setting(attempt: Trial, change: Change) {
    if (control?.kind === 'test') return control.conditions[attempt.alternate ? 1 : 0]
    if (control?.kind === 'scores') return ['Single', 'Four', 'Six'][attempt.shot ?? 1]
    if (change.retry) return (attempt.retries ?? 1) === 1 ? '1 retry' : attempt.retries + ' retries'
  }
  const rows = base.labels.flatMap((label, i) => {
    const from = last.values[i]
    const to = choice.values[i]
    return from !== to ? [{ label, from, to }] : []
  })
  const sameAction = last.label === choice.label
  return (
    <details className="compare-tries" onToggle={e => {
      if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' })
    }}>
      <summary>Compare last two tries</summary>
      {sameAction && <p className="mb-2 font-extrabold">{choice.label}</p>}
      <div className="try-pair">
        {[last, choice].map((change, i) => (
          <div key={i} className={change.solved ? 'solved' : 'miss'}>
            <p className="text-xs font-extrabold">{i ? 'Now' : 'Previous'} · {change.solved ? 'Worked' : 'Missed'}</p>
            {!sameAction && <p className="font-extrabold">{change.label}</p>}
            {setting(i ? trial : previous, change)}
          </div>
        ))}
      </div>
      {rows.length ? (
        <dl>
          {rows.map(({ label, from, to }, i) => (
            <div key={i}>
              <dt>{label}</dt>
              <dd className="try-pair">
                <span><span className="sr-only">Previous </span>{from}</span>
                <span><span className="sr-only">Now </span>{to}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : <p className="py-2">Both tries gave the same result.</p>}
    </details>
  )
}

function RetryControl({ retries, setRetries }: { retries: number; setRetries: (n: number) => void }) {
  return (
    <div className="lab-repeat" role="group" aria-label="Simulate retries">
      <span>Retries</span>
      {[1, 2, 5, 10].map(n =>
        <button key={n} type="button" aria-label={`${n} ${n === 1 ? 'retry' : 'retries'}`} aria-pressed={n === retries} onClick={() => setRetries(n)}>{n}</button>
      )}
    </div>
  )
}

export function ProblemLab({ problem: base, next, heading: Heading = 'h2', initial, onTry }: {
  problem: Problem
  next: ReactNode
  heading?: 'h1' | 'h2'
  initial?: Trial
  onTry?: (trial: Trial) => void
}) {
  const [trial, setTrial] = useState<Trial>(initial ?? {})
  const [previous, setPrevious] = useState<Trial>()
  const [original, showOriginal] = useState(false)
  const id = useId()
  const result = useRef<HTMLDivElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const interacted = useRef(false)
  const { action, retries = 1, assignments = [] } = trial
  const { problem, choice, manual, inProgress } = trialResult(base, trial)
  const control = problem.experiment
  const state = !choice || original ? 'before' : choice.solved ? 'solved' : inProgress ? 'pending' : 'miss'
  const run = (attempt: Trial) => {
    interacted.current = true
    if (choice && !inProgress) {
      const next = trialResult(base, attempt).choice
      if (next && (next.label !== choice.label || next.feedback !== choice.feedback ||
          next.values.some((v, i) => v !== choice.values[i]) || !!trial.alternate !== !!attempt.alternate)) {
        setPrevious(trial)
      }
    } else if (!choice) setPrevious(undefined)
    setTrial(attempt)
    showOriginal(false)
    onTry?.(attempt)
  }

  useLayoutEffect(() => {
    if (!interacted.current || (trial.action === undefined && !trial.assignments?.length && !trial.fields) || !result.current || !board.current) return
    interacted.current = false
    const answer = result.current.getBoundingClientRect()
    const scene = board.current.getBoundingClientRect()
    const start = scene.top
    const end = answer.bottom
    // Keep the next action visible without scrolling past a prompt that still fits.
    const nextBottom = result.current.nextElementSibling?.getBoundingClientRect().bottom ?? end
    const reserve = answer.top >= scene.bottom ? Math.min(150, nextBottom - end) : 0
    // Keep the visible change and its explanation together on short screens.
    if (end - start <= window.innerHeight - 164) {
      if (start < 64 || end + reserve > window.innerHeight - 84) board.current.scrollIntoView({ block: 'start' })
    } else if (end > window.innerHeight - 84 || answer.top < 64) {
      result.current.scrollIntoView({ block: 'end' })
    }
    const trigger = document.activeElement
    if (trigger?.matches('.lab-choice:focus-visible') && trigger.getBoundingClientRect().bottom > window.innerHeight - 78) {
      result.current.focus({ preventScroll: true })
    }
  }, [trial, original])

  return (
    <section className="problem-lab" aria-labelledby={id} data-testid="problem-lab">
      <div className="lab-grid">
        <div className="lab-brief">
          <Heading id={id} className="font-display">{problem.title}</Heading>
          {control?.kind === 'test' && (
            <div role="group" aria-label="Change the scenario" className="lab-conditions">
              {control.conditions.map((label, i) => <button key={label} type="button"
                aria-pressed={!!trial.alternate === (i === 1)} onClick={() => run({ action, alternate: i === 1 })}>
                {label}
              </button>)}
            </div>
          )}
          <p>{problem.prompt}</p>
          <div className="lab-model">
            <div className="lab-board" ref={board} data-view={problem.view} data-state={state} data-control={control?.kind}>
              <Display key={control?.kind === 'links' ? original ? 'before' : action : 'board'}
                problem={problem} change={original ? undefined : choice} trial={trial} run={run}
                sent={original ? 0 : assignments.length}
                assign={index => run({ assignments: [...(original ? [] : assignments), index] })} />
              {control?.kind === 'dispatch' && (
                <div className="lab-allocate">
                  <span role="status">{original ? 0 : choice && !manual ? control.jobs : assignments.length} / {control.jobs} sent</span>
                  <button type="button" className="btn-text text-teal" disabled={!assignments.length || original}
                    onClick={() => run({ assignments: assignments.slice(0, -1) })}>Undo</button>
                  <button type="button" className="btn-text text-teal" disabled={!choice} onClick={() => run({})}>Reset</button>
                </div>
              )}
            </div>
            {choice?.retry && !original && <RetryControl retries={retries} setRetries={n => run({ action, retries: n })} />}
          </div>
        </div>
        <div className="lab-controls" data-state={state}>
          <div className="lab-actions">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <p className="font-display text-lg" id={id + '-prompt'}>
                {control?.kind === 'inspect' ? control.instruction : problem.view === 'chat' ? 'Your reply' :
                  control?.kind === 'share' ? 'Try an export rule' : control?.kind === 'pack' ? 'Try a packing list' :
                    control?.kind === 'dispatch' ? 'Test a rule' : state === 'solved' ? 'Compare fixes' : choice ? 'Try another fix' : 'Choose a fix'}
              </p>
              {!choice && Heading === 'h1' && <span className="text-sm font-bold text-dim">Unlimited tries</span>}
              {choice && (
                <button type="button" className="btn-text text-teal text-sm" onClick={() => {
                  interacted.current = true
                  showOriginal(v => !v)
                }} aria-pressed={original}>
                  {original ? 'Show result' : 'Show original'}
                </button>
              )}
            </div>
            <div className="grid gap-3" role="group" aria-labelledby={id + '-prompt'}>
              {problem.actions.map((change, index) => {
                const picked = index === action && !original
                return (
                  <button type="button" key={change.label} aria-pressed={picked} className="choice-row lab-choice"
                    data-outcome={picked ? change.solved ? 'solved' : 'miss' : undefined}
                    onClick={() => run({ action: index, retries: change.retry ? retries : 1, alternate: trial.alternate, shot: trial.shot })}>
                    <span aria-hidden className="change-mark">
                      {!picked ? (
                        <svg width="17" height="17" viewBox="0 0 18 18"><path d="M5 3l9 6-9 6Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
                      ) : change.solved ? <IconCheck size={18} color="currentColor" /> : (
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 4l8 8m0-8-8 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                      )}
                    </span>
                    <span>{change.label}
                      {control?.kind === 'inspect' && <span className="block text-sm font-semibold">{control.details[index]}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          <div ref={result} tabIndex={-1} className="lab-answer" role="status" aria-atomic="true" data-testid="case-result">
            {choice && (
              <div className={state}>
                <Mascot mood={state === 'solved' ? 'happy' : 'think'} size={48} />
                <p><strong>{original ? 'Original state' : choice.solved ? 'That works' :
                  manual && control?.kind === 'dispatch' && !inProgress ? 'Some jobs have to wait' :
                  manual ? choice.label : 'Not fixed yet'}</strong>
                  {original ? problem.prompt : choice.feedback}
                </p>
              </div>
            )}
          </div>
          {choice && !inProgress && <div className="lab-next">{next}</div>}
          {previous && choice && !inProgress && !original &&
            <CompareTries base={base} previous={previous} trial={trial} choice={choice} />}
        </div>
      </div>
    </section>
  )
}
