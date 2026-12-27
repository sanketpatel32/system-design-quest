import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { topicLabel } from '../content/numbering'
import { sectionOfTopic, sectionPath } from '../content/sections'
import type { BossContent, BossStage, Question, Topic } from '../content/types'
import { BossCanvas, type CanvasSnapshot } from '../components/BossCanvas'
import { QuestionRenderer } from '../components/QuestionRenderer'
import { StageRail } from '../components/StageRail'
import { DiagramFigure } from '../components/DiagramFigure'
import { gradeBossSubmission, gradeStageAnswer, type BossBreakdown, type BossGradeResult } from '../lib/scoring/boss'
import { gradeArchitecture } from '../lib/scoring/graph'
import { INITIAL_HEARTS } from '../lib/scoring/quiz'
import { HeartsHud } from '../components/ui/Hud'
import { useGameStore } from '../stores/gameStore'
import { Mascot } from '../components/art/Mascot'
import { IconCastle } from '../components/icons/HudIcons'
import type { BossDraft } from '../lib/storage/schema'

const RUBRIC: { key: keyof BossBreakdown; label: string; max: number }[] = [
  { key: 'requirements', label: 'Scope', max: 15 },
  { key: 'estimation', label: 'Estimate', max: 15 },
  { key: 'api', label: 'API', max: 10 },
  { key: 'architecture', label: 'Canvas', max: 30 },
  { key: 'deepDive', label: 'Deep dive', max: 20 },
  { key: 'tradeoffs', label: 'Trade-offs', max: 10 },
]

export function BossPage({ topic }: { topic?: Topic }) {
  if (!topic?.boss || !topic.bossStages) {
    return (
      <div className="py-6">
        <h1 className="font-display text-3xl font-extrabold text-chalk">Challenge not found</h1>
        <Link to="/s/system-design" className="btn-cta mt-4">Find a design challenge</Link>
      </div>
    )
  }
  return <Challenge key={topic.id} topic={topic} boss={topic.boss} stages={topic.bossStages} />
}

interface Props { topic: Topic; boss: BossContent; stages: BossStage[] }

function Challenge({ topic, boss, stages }: Props) {
  const origin = useLocation().state?.fromLesson
  const saveDraft = useGameStore(s => s.saveBossDraft)
  const submit = useGameStore(s => s.markBossSubmission)
  const draft = useGameStore(s => s.bossProgress.drafts[topic.id])
  const [testing, setTesting] = useState(false)
  const steps = stages.flatMap<{ stage: number; q?: Question }>((s, stage) =>
    s.kind === 'architecture' ? [{ stage }] : s.questions.map(q => ({ stage, q })))
  const cursor = draft?.step ?? 0
  const index = steps[cursor] ? cursor : 0
  const { stage, q } = steps[index]!
  const item = stages[stage]!
  const submitted = !!draft?.submitted
  const canvas = { nodes: draft?.nodes ?? [], edges: draft?.edges ?? [] } as CanvasSnapshot
  const answers = draft?.stageAnswers ?? {}
  const questions = stages.flatMap(s => s.questions)
  const results = Object.fromEntries(questions.filter(question => Object.hasOwn(answers, question.id))
    .map(question => [question.id, gradeStageAnswer(question, answers[question.id])]))
  const answered = Object.keys(results).length
  const hearts = Math.max(0, INITIAL_HEARTS - Object.values(results).filter(ok => !ok).length)
  const done = (s: BossStage) => s.kind === 'architecture'
    ? canvas.edges.length > 0 : s.questions.every(question => question.id in results)
  const save = (patch: Partial<BossDraft>) => saveDraft(topic.id, {
    ...canvas, stageAnswers: answers, step: index, ...patch,
  })
  const go = (step: number) => {
    if (!steps[step]) return
    setTesting(false)
    save({ step })
  }
  const score = () => gradeBossSubmission(boss, results, questions, canvas)
  const submitBoss = () => {
    const grade = score()
    save({ submitted: true })
    submit(topic.id, grade.total, { ...grade.breakdown })
  }
  const restart = (all: boolean) => {
    const keep = all ? {} : Object.fromEntries(Object.entries(answers).filter(([id]) => results[id]))
    const first = steps.findIndex(s => s.q && !(s.q.id in keep))
    const drawing = steps.findIndex(s => !s.q)
    setTesting(false)
    save({ submitted: false, stageAnswers: keep, step: first >= 0 ? first : drawing })
  }

  const area = useRef<HTMLDivElement>(null)
  const previous = useRef({ index, submitted })
  useLayoutEffect(() => {
    if (previous.current.index === index && previous.current.submitted === submitted) return
    previous.current = { index, submitted }
    area.current?.querySelector('h2')?.focus({ preventScroll: true })
    area.current?.scrollIntoView({ block: 'start' })
  }, [index, submitted])

  const firstMissing = (i: number) => {
    const missing = steps.findIndex(step => step.stage === i && step.q && !(step.q.id in results))
    return missing === -1 ? steps.findIndex(step => step.stage === i) : missing
  }
  const ready = !q || q.id in results
  const next = steps[index + 1]
  return (
    <div className="design-workspace mx-auto max-w-5xl space-y-4">
      <header className="flex items-center gap-3">
        <div className="hidden shrink-0 rounded-2xl bg-gold-soft p-2 sm:block"><IconCastle size={48} /></div>
        <div className="min-w-0 flex-1">
          <Link className="btn-text text-sm text-teal !px-0" to={`/topic/${topic.slug}?step=${origin?.step ?? 'fix'}`}
            state={origin?.entry}>‹ {topicLabel(topic.id)} · Problem and brief</Link>
          <h1 className="text-2xl leading-tight sm:text-3xl">{topic.title}</h1>
        </div>
        {!submitted && <HeartsHud hearts={hearts} />}
      </header>
      <div className="scroll-mt-20 space-y-4" ref={area}>
        {submitted ? (
          <Score topic={topic} boss={boss} stages={stages} grade={score()} results={results} restart={restart} />
        ) : (
          <>
            <StageRail label="Challenge stages" current={stage} onChoose={i => go(firstMissing(i))}
              items={stages.map((s, i) => ({ text: RUBRIC[i]!.label, done: done(s), detail: RUBRIC[i]!.max + ' points' }))} />
            <section aria-labelledby="stage-title" className="space-y-3">
              <div>
                <h2 id="stage-title" tabIndex={-1} className="text-xl sm:text-2xl">
                  {item.title} <span className="text-dim text-sm font-bold">· {RUBRIC[stage]!.max} points</span>
                </h2>
                <p className="mt-1 font-semibold text-dim">{item.prompt}</p>
              </div>
              {q ? (
                <QuestionRenderer key={q.id} question={q} number={questions.indexOf(q) + 1} total={questions.length}
                  locked={ready} initialAnswer={answers[q.id]} reveal={ready ? { correct: !!results[q.id] } : undefined}
                  onSubmit={answer => save({ stageAnswers: { ...answers, [q.id]: answer } })} />
              ) : (
                <>
                  <BossCanvas initial={canvas} onChange={snap => save(snap)} suggested={boss.rubric.requiredCapabilities} />
                  <div className="flex flex-wrap items-center gap-3">
                    <button className="btn-sky btn-sm" type="button" aria-expanded={testing} aria-controls="canvas-check"
                      onClick={() => setTesting(v => !v)}>{testing ? 'Hide checks' : 'Check connections'}</button>
                    <p className="text-sm text-dim font-bold">Try as many times as you like before submitting.</p>
                  </div>
                  <div id="canvas-check" role="status">
                    {testing && <ConnectionCheck canvas={canvas} boss={boss} />}
                  </div>
                </>
              )}
              {hearts === 0 && (
                <p className="rounded-xl bg-gold-soft p-3 font-bold text-sm" role="status" data-testid="hearts-nudge">
                  Out of hearts? You can still finish. Your score decides whether you pass.
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                {index > 0 && <button type="button" className="btn-quiet btn-sm" onClick={() => go(index - 1)}>Back</button>}
                {next && <button type="button" className={ready ? 'btn-cta ms-auto' : 'btn-text text-teal ms-auto'}
                  onClick={() => go(index + 1)}>{!ready ? 'Skip for now' : next.stage === stage ? 'Next question' : 'Next · ' + RUBRIC[next.stage]!.label}</button>}
              </div>
            </section>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-rail pt-3">
              <div className="font-bold text-sm text-dim">
                <p>{answered} of {questions.length} answered · {canvas.nodes.length} {canvas.nodes.length === 1 ? 'component' : 'components'} · {canvas.edges.length} {canvas.edges.length === 1 ? 'connection' : 'connections'}</p>
                <p>{answered === questions.length ? 'You can review any stage before submitting.' : 'Skipped questions score zero. You can come back to them.'}</p>
              </div>
              <button type="button" className={next || !ready ? 'btn-quiet btn-sm' : 'btn-cta'} onClick={submitBoss}>Submit boss attempt</button>
            </footer>
          </>
        )}
      </div>
      <Link to={sectionPath(sectionOfTopic(topic.id))} className="btn-text text-teal">Back to map</Link>
    </div>
  )
}

function ConnectionCheck({ canvas, boss }: { canvas: CanvasSnapshot; boss: BossContent }) {
  const check = gradeArchitecture(canvas, boss.rubric)
  return (
    <div className="rounded-2xl bg-sky-wash p-4 text-sm text-chalk font-bold">
      <p className="text-base font-extrabold">Diagram check · {check.score} of {check.max} points</p>
      <ul className="list-disc ps-4 space-y-1 mt-2">{check.feedback.map(f => <li key={f}>{f}</li>)}</ul>
    </div>
  )
}

function Score({ topic, boss, stages, grade, results, restart }: Props & {
  grade: BossGradeResult
  results: Record<string, boolean>
  restart: (all: boolean) => void
}) {
  const questions = stages.flatMap(s => s.questions)
  const missed = questions.filter(q => !results[q.id])
  return (
    <section className="panel p-4 sm:p-6 space-y-5" aria-labelledby="boss-score">
      <div className="flex items-center gap-3">
        <Mascot mood={grade.passed ? 'happy' : 'think'} size={72} />
        <div>
          <h2 tabIndex={-1} id="boss-score" className="text-3xl text-chalk sm:text-4xl">
            Score <span className="tabular-nums">{grade.total}</span><span className="text-dim text-xl font-semibold"> / 100</span>
          </h2>
          <p className="text-sm font-extrabold">{grade.passed ? 'Boss cleared' : 'Keep practising'} · 70 to pass</p>
        </div>
      </div>
      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
        {RUBRIC.map(({ key, label, max }) => {
          const v = grade.breakdown[key]
          return (
            <div key={key}>
              <div className="flex justify-between text-sm">
                <dt className="font-extrabold">{label}</dt>
                <dd className="tabular-nums">{v} / {max}</dd>
              </div>
              <div className="score-track score-track-thin mt-1" aria-hidden>
                <div className="score-fill" style={{ '--fill': v / max * 100 + '%', background: v === max ? 'var(--color-clear)' : 'var(--color-dim)' } as React.CSSProperties} />
              </div>
            </div>
          )
        })}
      </dl>
      <div className="flex flex-wrap gap-2">
        {grade.total < 100 && <button type="button" className="btn-cta" onClick={() => restart(false)}>
          {missed.length ? 'Retry missed steps' : 'Revise the diagram'}</button>}
        <button type="button" className="btn-quiet" onClick={() => restart(true)}>Retry all questions</button>
      </div>
      <p className="text-sm font-bold text-dim">Your diagram stays available on a retry.</p>
      {grade.breakdown.architecture < 30 && (
        <div>
          <h3 className="text-lg">What to fix in the diagram</h3>
          <ul className="mt-2 list-disc ps-5 space-y-2 text-sm">{grade.feedback.map(f => <li key={f}>{f}</li>)}</ul>
        </div>
      )}
      {missed.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg">Review your decisions</h3>
          {missed.map(q => <details key={q.id} className="recall">
            <summary><span className="text-xs text-teal-shadow">{q.id in results ? 'Missed' : 'Skipped'}</span>{q.prompt}</summary>
            <p>{q.explanation}</p>
          </details>)}
        </div>
      )}
      <details className="deep-card">
        <summary>Compare with a reference design</summary>
        <div className="deep-body space-y-4">
          <p>{boss.referenceNotes}</p>
          <p>{boss.workedEstimate}</p>
          {topic.bossDeep && <DiagramFigure topicId={topic.id} ascii={topic.bossDeep.architecture.diagram} sketch={topic.sketch} label="Reference architecture" />}
          <pre className="whitespace-pre-wrap rounded-xl bg-paper-2 p-3 text-sm">{boss.exampleApi}</pre>
          <p>{boss.tradeoffAnalysis}</p>
        </div>
      </details>
      <Link className="btn-text text-teal" to={`/interview?scenario=${topic.slug}`}>Rehearse this design in a mock interview</Link>
    </section>
  )
}
