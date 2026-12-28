import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Mascot } from '../components/art/Mascot'
import { PageHero } from '../components/ui/PageHero'
import { StageRail } from '../components/StageRail'
import { Calculator } from '../components/Calculator'
import { allTopics } from '../content/catalog'
import { useLesson } from '../components/useLesson'
import type { BossContent, Topic } from '../content/types'
import { BossCanvas, type CanvasSnapshot } from '../components/BossCanvas'
import { DiagramFigure } from '../components/DiagramFigure'
import { INTERVIEW_STAGE_MINUTES, overallDeadlineMs, remainingMs, stageAt, stageDeadlineMs } from '../lib/interview/timer'
import type { InterviewSession } from '../lib/storage/schema'
import { useGameStore } from '../stores/gameStore'

const STAGES = [
  { label: 'Requirements', short: 'Scope' },
  { label: 'Estimation', short: 'Estimate' },
  { label: 'API', short: 'API' },
  { label: 'High-level design', short: 'Design' },
  { label: 'Deep dive', short: 'Deep dive' },
  { label: 'Wrap-up', short: 'Wrap-up' },
] as const
const SHORT = STAGES.map(s => s.short)
const RUBRIC = [
  { key: 'requirements', label: 'Scope', ask: 'Did I agree on a user action, a target and something to leave out?', step: 0 },
  { key: 'estimation', label: 'Estimates', ask: 'Did I use a number to justify a decision?', step: 1 },
  { key: 'design', label: 'Design', ask: 'Can someone trace a request and its reply through my sketch?', step: 3 },
  { key: 'depth', label: 'Failure handling', ask: 'Can I explain how my design recovers when something goes wrong?', step: 4 },
  { key: 'communication', label: 'Communication', ask: 'Did I explain a cost and what would make me change course?', step: 5 },
] as const
const scenarios = allTopics.filter(t => t.kind === 'boss')

type Scenario = Topic & { boss: BossContent }
type SessionProps = { topic: Scenario; session: InterviewSession; save: (s: InterviewSession) => void }
const notesFor = (s: InterviewSession) => s.stageNotes ?? (s.notes ? [s.notes] : [])
const hasWork = (s: InterviewSession) => notesFor(s).some(n => n?.trim()) || !!s.draft?.nodes.length
const clockTime = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

export function InterviewPage() {
  const interviews = useGameStore(s => s.interviews)
  const save = useGameStore(s => s.upsertInterview)
  const setPrefs = useGameStore(s => s.setPreferences)
  const [params, setParams] = useSearchParams()
  const history = [...interviews].filter(i => scenarios.some(t => t.id === i.bossId)).sort((a, b) => b.startedAt - a.startedAt)
  const slug = params.get('scenario')
  const selected = params.get('session')
  const session = selected ? history.find(s => s.id === selected) : !slug ? history[0] : undefined
  const entry = scenarios.find(t => session ? t.id === session.bossId : t.slug === slug) ?? scenarios[0]!
  const { topic: scenario, notice } = useLesson(entry)
  const [untimed, setUntimed] = useState(false)
  const [preview, previewStage] = useState(0)
  if (!scenario?.boss) return notice
  const topic = scenario as Scenario
  const choose = (slug: string) => setParams({ scenario: slug }, { replace: true })
  const open = (id: string) => setParams({ session: id }, { replace: true })
  const start = (noClock: boolean) => {
    const now = Date.now()
    const id = `mock-${topic.id}-${now}`
    setPrefs({ hasGestureForSound: true })
    save({
      id, bossId: topic.id, startedAt: now, stageStartedAt: now, stageIndex: 0, untimed: noClock,
      finished: false, stageNotes: [], notes: '', selfAssessment: {},
    })
    open(id)
  }

  if (session && !session.finished) {
    return <LiveInterview key={session.id} topic={topic} session={session} save={save} />
  }
  const { boss } = topic
  return (
    <div className="design-workspace space-y-5">
      {session ? (
        <Review key={session.id} topic={topic} session={session} save={save}
          retry={() => start(!!session.untimed)} choose={() => choose(topic.slug)} />
      ) : (
        <>
          <PageHero meta="Six stages · Timed or at your own pace" title="Mock interview" icon="interview" tone="orange">
            Sketch a design, make your case and compare each decision with a worked example.
          </PageHero>
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <label className="min-w-0 font-extrabold">
              Scenario
              <select className="field mt-1 block w-full min-w-0 text-base" value={topic.slug} onChange={e => choose(e.currentTarget.value)}>
                {scenarios.map(s => <option key={s.id} value={s.slug}>{s.title}</option>)}
              </select>
            </label>
            <div role="group" aria-label="Interview timing" className="lab-conditions !my-0">
              <button type="button" aria-pressed={!untimed} onClick={() => setUntimed(false)}>45 minutes</button>
              <button type="button" aria-pressed={untimed} onClick={() => setUntimed(true)}>No timer</button>
            </div>
          </div>
          <section className="panel p-4 space-y-3 sm:p-6" aria-labelledby="brief">
            <div>
              <h2 className="text-xl font-display sm:text-2xl" id="brief">{topic.title}</h2>
              <p className="mt-2 max-w-prose sm:text-lg">{topic.bossDeep?.pitch}</p>
            </div>
            <div className="flex items-center flex-wrap justify-between gap-x-3 gap-y-2">
              <p className="text-sm font-bold text-dim max-w-sm">
                {untimed ? 'Take as long as you need. You can revisit any stage.' :
                  'The clock keeps running if you leave. You can revisit your notes without resetting it.'}
              </p>
              <button type="button" className="btn-cta max-sm:w-full" onClick={() => start(untimed)}>Start mock</button>
            </div>
            <Brief boss={boss} />
          </section>
          <section className="space-y-3">
            <h2 className="text-xl">Preview a stage</h2>
            <StageRail label="Interview plan" current={preview} onChoose={previewStage}
              items={STAGES.map(({ label }, i) => ({ text: label, done: false, detail: untimed ? undefined : INTERVIEW_STAGE_MINUTES[i] + ' min' }))} />
            <p role="status" className="font-semibold"><strong>{STAGES[preview]!.label}{!untimed && ` · ${INTERVIEW_STAGE_MINUTES[preview]} min`}</strong> · {promptFor(topic, preview)}</p>
            <Link to={`/topic/${topic.slug}?step=fix`} className="btn-text text-teal">Practise the opening problem first</Link>
          </section>
        </>
      )}
      {history.length > 0 && (
        <label className="block text-sm font-extrabold text-dim">
          Previous mocks on this device
          <select className="field mt-1 block w-full min-w-0 max-w-2xl text-base" value={session?.id ?? ''}
            onChange={e => e.currentTarget.value ? open(e.currentTarget.value) : choose(topic.slug)}>
            <option value="">Choose a saved attempt</option>
            {history.map((s, i) =>
              <option key={s.id} value={s.id}>
                {scenarios.find(t => t.id === s.bossId)?.title} · {s.finished ? 'Review' : 'Resume'} · {new Date(s.startedAt).toLocaleString()} · #{history.length - i}
              </option>)}
          </select>
        </label>
      )}
    </div>
  )
}

function Brief({ boss }: { boss: BossContent }) {
  return (
    <section className="space-y-3 border-t-2 border-rail pt-3" aria-labelledby="scope-title" data-testid="interview-brief">
      <h3 id="scope-title" className="text-lg">Scope and targets</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        {([
          ['Actions', boss.functionalRequirements],
          ['Targets', boss.nonFunctionalRequirements],
          ['Out of scope', boss.exclusions],
        ] as const).map(([title, facts]) => (
          <div key={title}>
            <h4 className="font-extrabold">{title}</h4>
            <ul className="mt-1 ps-4 list-disc space-y-1">
              {facts.map(line => <li key={line}>{line}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="max-w-prose"><strong>Estimation</strong> · {boss.estimationScenario}</p>
    </section>
  )
}

function promptFor({ boss }: Scenario, stage: number) {
  return [
    'Who is waiting for an answer? Pick the main action, a quality target and something you’ll leave out.',
    'Estimate the peak rate and explain one decision it changes.',
    'Sketch the request and response. ' + boss.apiPrompt,
    'Draw the path from the caller to the service and the data it needs. Which part must finish before you reply?',
    boss.deepDivePrompts[0],
    'What was the hardest choice, what did it cost and what would you test first?',
  ][stage]
}

function LiveInterview({ topic, session, save }: SessionProps) {
  const [now, setNow] = useState(Date.now)
  // Keep the note being edited independent of the wall clock. A store update can
  // commit before local state, and must never swap the textarea under the cursor.
  const [shown, show] = useState(session.stageIndex)
  const [canvasOpen, openCanvas] = useState(!!session.draft?.nodes.length)
  const [followUp, askMore] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const { stageIndex, stageStartedAt, startedAt, untimed } = session
  const reviewing = shown !== stageIndex
  const overall = overallDeadlineMs(startedAt)
  const stageEnd = Math.min(overall, stageDeadlineMs(startedAt, stageIndex, stageStartedAt))
  const notes = notesFor(session)
  const tick = useEffectEvent(() => {
    const time = Date.now()
    setNow(time)
    if (time >= overall) {
      save({ ...session, finished: true })
      return
    }
    const next = stageAt(stageIndex, stageStartedAt, time)
    if (next.stageIndex === stageIndex) return
    const typing = document.activeElement === input.current || document.activeElement?.closest('[data-calculation]')
    if (!typing && !reviewing) show(next.stageIndex)
    save({ ...session, ...next })
  })
  useEffect(() => {
    if (untimed) return
    const timer = window.setInterval(() => tick(), 1000)
    const refresh = () => tick()
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [untimed])
  const move = (stage: number) => {
    show(stage)
    const time = Date.now()
    setNow(time)
    save({ ...session, stageIndex: stage, stageStartedAt: time })
  }
  const visit = (step: number) => {
    if (untimed) move(step)
    else show(step)
  }
  const write = (text: string) => {
    const stageNotes = [...notes]
    stageNotes[shown] = text
    save({ ...session, notes: stageNotes.filter(Boolean).join('\n\n'), stageNotes })
  }
  const showCanvas = canvasOpen || shown === 3
  return (
    <div className="design-workspace space-y-4">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm text-dim">{untimed ? 'Untimed mock' : 'Mock interview'}</p>
          <h1 className="text-xl sm:text-2xl">{topic.title}</h1>
        </div>
        {!untimed && (
          <div aria-label="Interview clock" role="timer" className="font-bold text-dim text-sm text-end">
            <span className="block text-2xl font-display tabular-nums text-chalk" data-testid="interview-overall-timer">
              {clockTime(remainingMs(overall, now))}
            </span>
            {SHORT[stageIndex]} · <span className="tabular-nums">{clockTime(remainingMs(stageEnd, now))}</span>
          </div>
        )}
      </header>
      <StageRail label="Interview notes" current={shown} onChoose={visit} items={SHORT.map((text, i) => ({
        text, done: !!notes[i]?.trim() || (i === 3 && !!session.draft?.nodes.length), detail: untimed ? undefined : INTERVIEW_STAGE_MINUTES[i] + ' min',
      }))} />
      <div aria-live="polite">
        {reviewing && <div className="flex flex-wrap items-center justify-between gap-x-2 rounded-xl bg-gold-soft px-3 text-sm font-bold">
          <span>The clock is on {STAGES[stageIndex]!.label}.</span>
          <button type="button" className="btn-text text-teal" onClick={() => show(stageIndex)}>Return to that stage</button>
        </div>}
        <h2 className="text-xl mt-2">Stage {shown + 1} · {STAGES[shown]!.label}</h2>
        <p className="mt-2 max-w-prose text-lg font-bold leading-snug">
          {shown === 4 && followUp ? topic.boss.deepDivePrompts[1] : promptFor(topic, shown)}
        </p>
      </div>
      {shown === 4 && topic.boss.deepDivePrompts[1] && <button type="button" className="btn-text text-teal text-sm" onClick={() => askMore(!followUp)}>
        {followUp ? 'Return to the first question' : 'Ask me a follow-up'}
      </button>}
      <Brief boss={topic.boss} />
      <div>
        <label className="font-extrabold flex flex-wrap justify-between items-baseline gap-x-2 mb-1" htmlFor="mock-notes">
          Notes for {STAGES[shown]!.label.toLowerCase()}
          <span className="text-sm text-dim font-bold">Saved on this device</span>
        </label>
        <textarea id="mock-notes" ref={input} rows={4} className="field w-full leading-relaxed text-base"
          value={notes[shown] ?? ''} onChange={e => write(e.currentTarget.value)} />
        {shown === 1 && <div data-calculation>
          <Calculator button="Add to notes" onApply={(value, expression) => {
            write([notes[shown]?.trimEnd(), expression + ' = ' + value].filter(Boolean).join('\n'))
            input.current?.focus()
          }} />
        </div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {shown !== 3 && <button type="button" className="btn-text text-teal text-sm" data-testid="open-canvas" aria-expanded={showCanvas}
          onClick={() => openCanvas(!canvasOpen)}>{showCanvas ? 'Hide canvas' : 'Open canvas'}</button>}
        <div className="flex items-center flex-wrap gap-2 ms-auto">
          <button type="button" className="btn-quiet btn-sm" onClick={() => save({ ...session, finished: true })}>
            {untimed || stageIndex === STAGES.length - 1 ? 'Finish mock' : 'Finish early'}
          </button>
          {stageIndex < STAGES.length - 1 && !reviewing &&
            <button type="button" className="btn-cta btn-sm" onClick={() => move(stageIndex + 1)}>Next stage</button>}
        </div>
      </div>
      {showCanvas && (
        <BossCanvas initial={session.draft as CanvasSnapshot | undefined}
          onChange={canvas => saveDrawing(session, save, canvas)} />
      )}
      <p className="text-sm text-dim font-bold">
        {untimed ? 'Choose a stage to revisit it.' : 'Switching notes keeps the clock running. Next stage moves the clock forward.'}
      </p>
      <Link className="btn-text text-teal" to={`/interview?scenario=${topic.slug}`} replace>Save and leave mock</Link>
    </div>
  )
}

function saveDrawing(session: InterviewSession, save: SessionProps['save'], canvas: CanvasSnapshot) {
  save({ ...session, draft: { ...canvas, stageAnswers: {}, updatedAt: new Date().toISOString() } })
}

function Review({ topic, session, save, retry, choose }: SessionProps & { retry: () => void; choose: () => void }) {
  const [stage, setStage] = useState(0)
  const notes = notesFor(session)
  const ratings = session.selfAssessment ?? {}
  const drawing = session.draft?.nodes.length ? session.draft as CanvasSnapshot : undefined
  const target = useRef<HTMLHeadingElement>(null)
  const focusTitle = useRef(false)
  const jump = (to: number) => {
    if (to === stage) {
      target.current?.focus()
      return
    }
    focusTitle.current = true
    setStage(to)
  }
  useLayoutEffect(() => {
    if (focusTitle.current) {
      target.current?.focus({ preventScroll: true })
      target.current?.scrollIntoView({ block: 'start' })
      focusTitle.current = false
    }
  }, [stage])
  return (
    <section className="space-y-4" aria-labelledby="mock-summary">
      <div className="flex items-center gap-3">
        <Mascot mood={hasWork(session) ? 'happy' : 'think'} size={68} />
        <div>
          <p className="font-extrabold text-sm text-teal-shadow">Mock finished</p>
          <h1 className="text-2xl sm:text-3xl leading-tight" id="mock-summary">{topic.title}</h1>
        </div>
      </div>
      {!hasWork(session) && <p className="text-sm text-dim font-bold" data-testid="no-badge-note">
        Add notes or a sketch in your next mock to earn the interview badge.
      </p>}
      <div>
        <h2 className="text-lg mb-2">Compare your answers</h2>
        <StageRail label="Review interview stages" items={SHORT.map((text, i) => ({
          text, done: !!notes[i]?.trim() || (i === 3 && !!drawing),
        }))} current={stage} onChoose={setStage} />
      </div>
      <div>
        <h3 className="text-xl scroll-mt-20" ref={target} tabIndex={-1}>{STAGES[stage]!.label}</h3>
        <p className="mt-1 text-dim font-bold">{stage === 1 && topic.boss.estimationScenario + ' '}{promptFor(topic, stage)}</p>
      </div>
      <div className={stage === 3 ? 'space-y-4' : 'grid gap-4 md:grid-cols-2'}>
        <section className="min-w-0 rounded-2xl bg-sky-wash p-4">
          <h4 className="font-display text-lg">Your answer</h4>
          <p className="mt-2 whitespace-pre-wrap">{notes[stage]?.trim() || 'You left no written notes for this stage.'}</p>
          {stage === 3 && drawing && <div className="mt-3"><BossCanvas initial={drawing} /></div>}
        </section>
        <section className="panel min-w-0 p-4 space-y-2" data-testid="reference-solution">
          <h4 className="font-display text-lg">One possible answer</h4>
          <Reference topic={topic} stage={stage} />
        </section>
      </div>
      <div className="flex flex-wrap gap-2">
        {stage > 0 && <button type="button" className="btn-quiet btn-sm" onClick={() => jump(stage - 1)}>Previous</button>}
        {stage < STAGES.length - 1 && <button type="button" className="btn-quiet btn-sm ms-auto" onClick={() => jump(stage + 1)}>
          Next · {SHORT[stage + 1]}
        </button>}
      </div>
      <details className="deep-card">
        <summary>Rate your interview · {RUBRIC.filter(r => ratings[r.key]).length} of {RUBRIC.length}</summary>
        <div className="deep-body">
          <p className="text-sm text-dim mb-2">Choose 1 for something to revisit and 5 for something you could explain to a teammate.</p>
          {RUBRIC.map(r =>
            <fieldset key={r.key} className="border-t-2 border-rail py-3 min-w-0">
              <legend className="font-extrabold pe-2">{r.label}</legend>
              <p>{r.ask}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <div className="flex gap-1 min-w-0">
                  {[1, 2, 3, 4, 5].map(n =>
                    <label key={n} className={`rating-btn relative grid place-items-center focus-within:outline-2 focus-within:outline-teal ${ratings[r.key] === n ? 'rating-btn-on' : ''}`}>
                      <input type="radio" name={r.key} value={n} className="absolute inset-0 !size-full cursor-pointer opacity-0"
                        checked={ratings[r.key] === n} onChange={() => save({ ...session, selfAssessment: { ...ratings, [r.key]: n } })} />
                      {n}
                    </label>)}
                </div>
                {ratings[r.key] && ratings[r.key]! < 4 &&
                  <button type="button" className="btn-text text-teal" onClick={() => jump(r.step)}>
                    Review {SHORT[r.step]}
                  </button>}
              </div>
            </fieldset>)}
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-cta" onClick={retry}>Retry this scenario</button>
        <button type="button" className="btn-quiet" onClick={choose}>New mock</button>
        <Link to={`/boss/${topic.slug}`} className="btn-text text-teal">Try the scored challenge</Link>
      </div>
    </section>
  )
}

function Reference({ topic, stage }: { topic: Scenario; stage: number }) {
  const { boss, bossDeep: b } = topic
  if (!b) return <p>{boss.referenceNotes}</p>
  switch (stage) {
    case 0:
      return <>
        <p>{b.pitch}</p>
        <ul className="list-disc ps-5 space-y-1">{[...boss.functionalRequirements, ...boss.nonFunctionalRequirements].map(text => <li key={text}>{text}</li>)}</ul>
        <p className="text-sm font-bold text-dim">Leave out {boss.exclusions.join(' and ')}.</p>
      </>
    case 1:
      return <>
        <ol className="list-decimal ps-5 space-y-2">{b.capacity.steps.map(text => <li key={text}>{text}</li>)}</ol>
        <p className="font-bold">{b.capacity.result}</p>
      </>
    case 2:
      return <>
        <pre className="rounded-xl p-3 text-sm whitespace-pre-wrap bg-paper-2">{boss.exampleApi}</pre>
        <p>{topic.questions.find(q => q.tags?.includes('api'))?.explanation}</p>
      </>
    case 3:
      return <>
        <DiagramFigure topicId={topic.id} ascii={b.architecture.diagram} sketch={topic.sketch} label="Reference architecture" />
        <ol className="list-decimal ps-5 space-y-2">{b.architecture.steps.map(text => <li key={text}>{text}</li>)}</ol>
      </>
    case 4:
      return <>
        <p>{boss.deepDiveAnswers[0]}</p>
        {boss.deepDivePrompts[1] && <div>
          <p className="font-extrabold">Follow-up</p>
          <p>{boss.deepDivePrompts[1]}</p>
          <p className="mt-2">{boss.deepDiveAnswers[1]}</p>
        </div>}
      </>
    default:
      return <>
        <p>{boss.tradeoffAnalysis}</p>
        <p className="font-extrabold">Check your closing answer</p>
        <ul className="list-disc ps-5 space-y-1">{b.rubric.map(text => <li key={text}>{text}</li>)}</ul>
      </>
  }
}
