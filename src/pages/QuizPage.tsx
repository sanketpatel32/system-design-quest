import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { sectionOfTopic, sectionPath } from '../content/sections'
import { chapterForTopic, nextInCourse } from '../content/chapters'
import { lessonTarget, suggestedOrder } from '../lib/fun/today'
import type { Topic } from '../content/types'
import { QuestionRenderer } from '../components/QuestionRenderer'
import { HeartsHud } from '../components/ui/Hud'
import { Mascot } from '../components/art/Mascot'
import { IconBadge, IconFlame, IconGem } from '../components/icons/HudIcons'
import { regionPalette } from '../lib/design/transitTheme'
import { fireConfetti, playCelebrationSound } from '../lib/celebrate'
import { BADGE_LABELS } from '../lib/progression/badges'
import { INITIAL_HEARTS, PASS_PERCENT } from '../lib/scoring/quiz'
import { byteReaction } from '../lib/fun/fun'
import { touchTopic } from '../lib/fun/practice'
import { ShareResult } from '../components/ui/ShareResult'
import { ComboChip } from '../components/ui/ComboChip'
import { useGameStore, useStreak } from '../stores/gameStore'

export function QuizPage({ topic }: { topic?: Topic }) {
  if (!topic) return (
    <div className="py-10 text-center">
      <Mascot mood="sad" size={120} className="mx-auto" />
      <h1 className="font-display text-3xl text-chalk mt-3">Quiz not found</h1>
      <Link to="/find" className="btn-cta mt-5">Find another lesson</Link>
    </div>
  )
  if (topic.kind === 'boss') return <Navigate replace to={`/boss/${topic.slug}`} />
  return <Quiz key={topic.id} topic={topic} />
}

function Quiz({ topic }: { topic: Topic }) {
  const origin = useLocation().state?.fromLesson
  const lesson = `/topic/${topic.slug}`
  const topicId = topic.id
  const attemptKey = `topic-${topicId}`
  const startQuizAttempt = useGameStore((s) => s.startQuizAttempt)
  const resetQuizAttempt = useGameStore((s) => s.resetQuizAttempt)
  const recordQuizAnswer = useGameStore((s) => s.recordQuizAnswer)
  const award = useGameStore((s) => s.lastQuizAward)
  const xp = useGameStore((s) => s.xp)
  const progress = useGameStore((s) => s.topicProgress)
  const lessonProgress = useGameStore((s) => s.lessonProgress)
  const quizAttempts = useGameStore((s) => s.quizAttempts)
  const alreadyCleared = topicId && progress[topicId]?.completed
  const attempt = quizAttempts[attemptKey] ?? { hearts: INITIAL_HEARTS, answers: {}, results: {} as Record<string, boolean>, completed: false }
  const prefs = useGameStore((s) => s.preferences)
  const lessonViewed = topicId && lessonProgress[topicId]?.viewed
  const streak = useStreak()

  const [index, setIndex] = useState<number | null>(null)
  const [practice, setPractice] = useState(0)
  const [priorAward] = useState(award)
  const claim = award !== priorAward && award?.topicId === topic.id && attempt.completed ? award : null
  /** Order questions get a fresh scramble on every attempt (stable within the attempt) */
  const [attemptSeed, setAttemptSeed] = useState(() => Math.random().toString(36).slice(2))
  const celebrated = useRef(false)
  const resultTitle = useRef<HTMLHeadingElement>(null)
  const [skipLessonHint, setSkipLessonHint] = useState(false)
  const [heartsNudgeHidden, setHeartsNudgeHidden] = useState(false)
  /** Correct answers in a row this session, and the best run so far */
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [reaction, setReaction] = useState('')

  useEffect(() => {
    if (topicId) {
      startQuizAttempt(topicId)
      touchTopic(topicId, 'quiz')
    }
  }, [topicId, startQuizAttempt])

  const p = regionPalette(topic.region)
  const results = (attempt as { results?: Record<string, boolean> }).results ?? {}
  const total = topic.questions.length
  const answeredCount = topic.questions.filter((q) => q.id in results).length
  const correctCount = topic.questions.filter((q) => results[q.id]).length
  const need = Math.ceil((PASS_PERCENT / 100) * total)
  /** Hearts only count misses: running out shows a friendly nudge and play carries on */
  const heartsOut = attempt.hearts <= 0
  const allDone = answeredCount === total
  const firstOpen = topic.questions.findIndex((q) => !(q.id in results))
  // index === total means "show the result"; never use it to look up a question
  const current = Math.min(index ?? (firstOpen === -1 ? total - 1 : firstOpen), total - 1)
  const q = topic.questions[current]!
  const answered = q.id in results
  const finished = allDone
  const showResult = finished && (index === null || index >= total)
  const passed = allDone && correctCount >= need
  const QuizTitle = showResult ? 'p' : 'h1'

  const section = sectionOfTopic(topic.id)
  const chapter = chapterForTopic(topic.id)
  const cleared = (id: number) => id === topic.id || Boolean(progress[id]?.completed)
  const milestone = chapter && passed && chapter.topics.every((t) => cleared(t.id))
  const line = suggestedOrder(section)
  const position = line.findIndex((t) => t.id === topic.id)
  const next = chapter ? nextInCourse(section, topic.id, cleared) : position >= 0 ? line[position + 1] : undefined
  const resume = showResult && chapter && next ? lessonTarget({ lessonProgress, quizAttempts, topicProgress: progress }, next) : null
  const nextChapter = next && milestone ? chapterForTopic(next.id) : undefined

  useLayoutEffect(() => {
    if (showResult) resultTitle.current?.focus({ preventScroll: true })
  }, [showResult])

  useEffect(() => {
    if (!showResult || !claim || celebrated.current) return
    celebrated.current = true
    fireConfetti(prefs.reducedMotion)
    playCelebrationSound(prefs.soundEnabled, prefs.hasGestureForSound)
  }, [showResult, claim, prefs])

  const retry = () => {
    window.scrollTo(0, 0)
    resetQuizAttempt(topic.id)
    setHeartsNudgeHidden(false)
    setIndex(0)
    setPractice(0)
    setAttemptSeed(Math.random().toString(36).slice(2))
    setCombo(0)
    setBestCombo(0)
  }

  const missed = topic.questions.filter((x) => x.id in results && !results[x.id])
  /** Next unanswered question after this one (wrapping round), or the result once every question is answered */
  const nextOpen = (() => {
    for (let k = 1; k <= total; k++) {
      const i = (current + k) % total
      if (!(topic.questions[i]!.id in results)) return i
    }
    return total
  })()
  const goNext = () => {
    window.scrollTo(0, 0)
    setPractice(0)
    setIndex(answered ? nextOpen : current < total - 1 ? current + 1 : nextOpen)
  }

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <header className="flex items-center gap-2 sm:gap-4">
        <Link to={origin ? `${lesson}?step=${origin.step}` : lesson} state={origin?.entry}
          className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-dim hover:bg-paper-3" aria-label="Leave quiz, back to the lesson">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /></svg>
        </Link>
        <QuizTitle className="min-w-0 flex-1 text-sm font-extrabold leading-tight [overflow-wrap:anywhere] sm:text-base" style={{ color: p.deep }}>{topic.title}</QuizTitle>
        <ComboChip combo={combo} />
        <HeartsHud hearts={attempt.hearts} />
      </header>

      <div className="mb-3 sm:mb-5 short:mb-1">
        <span role="progressbar" aria-label="Quiz progress" className="sr-only"
          aria-valuemin={0} aria-valuemax={total} aria-valuenow={answeredCount} />
        <nav aria-label="Questions" className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2">
          {topic.questions.map((x, i) => {
            const state = !(x.id in results) ? 'open' : results[x.id] ? 'right' : 'wrong'
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => { setIndex(i); setPractice(0) }}
                aria-label={`Question ${i + 1}: ${state === 'open' ? 'not answered' : state === 'right' ? 'correct' : 'wrong'}`}
                aria-current={!showResult && i === current ? 'step' : undefined}
                className={`quiz-dot-hit ${!showResult && i === current ? 'quiz-dot-current' : ''}`}
              >
                <span className={`quiz-dot quiz-dot-${state}`} aria-hidden>
                  {state === 'right' ? '✓' : state === 'wrong' ? '✕' : i + 1}
                </span>
              </button>
            )
          })}
          {finished && (
            <button type="button" className="btn-text text-sm text-teal" onClick={() => setIndex(total)}>
              Result
            </button>
          )}
        </nav>
      </div>

      {showResult ? (
        passed ? (
          <section className="py-4 text-center" aria-labelledby="quiz-result" role="status">
            <Mascot mood="happy" size={150} className={`mx-auto ${claim ? 'byte-cheer' : 'anim-pop'}`} />
            <h1 id="quiz-result" ref={resultTitle} tabIndex={-1} className="font-display mt-3 text-4xl text-[var(--color-hero-deep)]">
              {milestone ? next ? `Chapter ${chapter.number} complete!` : 'Course complete!' : claim || alreadyCleared ? 'Lesson complete!' : 'You passed!'}
            </h1>
            {chapter && !milestone && (
              <div className="mx-auto mt-3 max-w-xs" data-testid="chapter-progress">
                <p className="text-sm font-extrabold text-dim">
                  Chapter {chapter.number} · {chapter.topics.filter((t) => cleared(t.id)).length} of {chapter.topics.length} lessons complete
                </p>
                <div className="mt-2 flex gap-1.5" aria-hidden>
                  {chapter.topics.map((t) => (
                    <span key={t.id} className={`h-2 flex-1 rounded-full ${cleared(t.id) ? 'bg-hero' : 'bg-paper-3'}`} />
                  ))}
                </div>
              </div>
            )}
            {milestone && (
              <div className="mt-3" data-testid="chapter-complete">
                <p className="font-display text-xl text-chalk">{chapter.title}</p>
                <p className="mt-1 text-dim">{nextChapter ? `Progress saved. Up next is Chapter ${nextChapter.number} · ${nextChapter.title}.` : 'You’ve cleared every chapter in this course.'}</p>
              </div>
            )}
            <p className="mt-1 text-lg font-bold text-dim">
              {correctCount}/{total} correct{bestCombo >= 2 ? ` · best run ${bestCombo} in a row` : ''}
            </p>
            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
              <StatTile label="Total XP" color="var(--color-gold)" deep="var(--color-gold-deep)" value={String(xp)} icon={<IconGem size={28} />} />
              <StatTile label="Accuracy" color="var(--color-hero)" deep="var(--color-hero-deep)" value={`${Math.round((correctCount / total) * 100)}%`} icon={<Target />} />
              <StatTile label="Streak" color="var(--color-flame)" deep="var(--color-flame-deep)" value={`${streak}`} icon={<IconFlame size={28} />} />
            </div>
            <div className="mt-6 space-y-3">
              <p className="text-[1.0625rem] font-bold text-chalk">
                {claim?.xpGained ? `+${claim.xpGained} XP earned. ` : 'Progress saved. You can practise again for free. '}
                {!milestone && (next ? `Up next · ${next.title}` : 'Choose another problem on the map.')}
              </p>
              {next?.problem && !resume?.resumed && <p className="mx-auto max-w-md text-dim">{next.problem.prompt}</p>}
              {claim && claim.newBadges.length > 0 && (
                <p className="inline-flex items-center gap-2 rounded-2xl bg-gold-wash px-4 py-2 font-extrabold text-gold-deep">
                  <IconBadge /> New badge: {claim.newBadges.map((b) => BADGE_LABELS[b as keyof typeof BADGE_LABELS] ?? b).join(', ')}
                </p>
              )}
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
                {next && <Link to={resume?.to ?? `/topic/${next.slug}`} className="btn-cta min-w-[220px]">{resume?.resumed ? resume.cta : nextChapter ? `Start chapter ${nextChapter.number}` : claim ? 'Continue' : `Next: ${next.title}`}</Link>}
                <Link to={milestone ? '/' : sectionPath(section, chapter?.id)} className="btn-quiet min-w-[220px]">{milestone ? 'Finish for today' : 'Back to map'}</Link>
                <button type="button" className="btn-quiet min-w-[220px]" onClick={retry} data-testid="practice-again">Practise again</button>
              </div>
              {milestone && <Link to={`/revision?s=${section}&chapter=${chapter.id}`} className="btn-text text-teal">Review chapter {chapter.number} flashcards</Link>}
            </div>
            <div className="mt-6">
              <ShareResult title={topic.title} results={topic.questions.filter((x) => x.id in results).map((x) => results[x.id]!)} path={`/topic/${topic.slug}`} />
            </div>
          </section>
        ) : (
          <section className="space-y-5" aria-labelledby="quiz-result" role="status">
            <div className="flex flex-col items-center text-center">
              <Mascot mood="sad" size={130} />
              <h1 id="quiz-result" ref={resultTitle} tabIndex={-1} className="font-display text-3xl text-chalk">
                {correctCount}/{total} correct
              </h1>
              <p className="font-bold text-dim mt-1">You need {need} to pass. Revisit a missed idea below or try the quiz again.</p>
            </div>
            {missed.length > 0 && (
              <div>
                <h2 className="font-display text-xl text-chalk mb-3">Review these ideas</h2>
                <ul className="space-y-3">
                  {missed.map((x) => (
                    <li key={x.id} className="panel p-4">
                      <details>
                        <summary className="cursor-pointer font-extrabold text-chalk min-h-11">{x.prompt}</summary>
                        <p className="text-dim mt-2">{x.explanation}</p>
                        <button type="button" className="btn-text text-teal" onClick={() => { setIndex(topic.questions.indexOf(x)); setPractice(1); window.scrollTo(0, 0) }}>Practise this question</button>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" className="btn-cta min-w-[220px]" onClick={retry}>Retry quiz</button>
              <Link to={`${lesson}?step=fix`} state={origin?.entry} className="btn-quiet min-w-[220px]">Try the problem again</Link>
              {next && <Link to={`/topic/${next.slug}`} className="btn-quiet min-w-[220px]">Move on: {next.title}</Link>}
            </div>
          </section>
        )
      ) : (
        <>
          {heartsOut && !heartsNudgeHidden && (
            <div className="mb-3 flex items-center gap-2 rounded-2xl bg-flame-wash-2 py-1 pl-4 pr-1 text-sm font-bold text-chalk" role="status" data-testid="hearts-nudge">
              <p className="min-w-0 flex-1"><span className="font-extrabold">Out of hearts.</span> <span className="text-dim">You can still finish and review your answers.</span></p>
              <button type="button" className="btn-text min-h-[44px] shrink-0 px-3 font-extrabold text-dim" onClick={() => setHeartsNudgeHidden(true)}>Keep going</button>
            </div>
          )}
          <QuestionRenderer
            key={`${q.id}-${practice}-${attemptSeed}`}
            scrambleSeed={attemptSeed}
            question={q}
            number={current + 1}
            total={total}
            locked={practice === 0 && answered}
            reveal={practice === 0 && answered ? { correct: Boolean(results[q.id]) } : undefined}
            initialAnswer={practice === 0 ? attempt.answers[q.id] : undefined}
            hotkeys={practice > 0 || !answered}
            onSubmit={(answer, r) => {
              // Stay on this question to read the feedback; the learner moves on with Continue
              setIndex(current)
              const run = r.correct ? combo + 1 : 0
              setReaction(practice === 0 ? byteReaction(run) : '')
              if (practice === 0) {
                recordQuizAnswer(topic.id, q, answer)
                setCombo(run)
                setBestCombo((b) => Math.max(b, run))
              }
            }}
            sheet={{
              hint: answeredCount === 0 && !alreadyCleared && !lessonViewed && !skipLessonHint && (
                <span className="flex items-center gap-1 text-sm font-bold" data-testid="lesson-first">
                  <Link to={origin ? lesson + '?step=explain' : lesson} state={origin?.entry} className="btn-text text-teal">Read the lesson</Link>
                  <button type="button" aria-label="Hide" className="grid size-11 shrink-0 place-items-center text-dim" onClick={() => setSkipLessonHint(true)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                  </button>
                </span>
              ),
              onContinue: goNext,
              continueLabel: nextOpen === total ? 'See result' : 'Continue',
              reaction,
              extra:
                answered && !results[q.id] && practice === 0 ? (
                  <button type="button" className="btn-text justify-center text-sm" onClick={() => { window.scrollTo(0, 0); setPractice((x) => x + 1) }}>
                    Try again for practice
                  </button>
                ) : practice > 0 ? (
                  <span className="text-sm font-bold">Practice keeps your score and hearts unchanged.</span>
                ) : undefined,
            }}
          />
          {q.type === 'multiple_choice' && !answered && (
          <p className="mt-8 hidden text-sm text-dim sm:block" data-testid="shortcut-hint">
            Shortcuts: <kbd className="kbd">1</kbd> to <kbd className="kbd">4</kbd> pick an option, <kbd className="kbd">Enter</kbd> submits.
          </p>
          )}
        </>
      )}
    </div>
  )
}

function StatTile({ label, value, color, deep, icon }: { label: string; value: string; color: string; deep: string; icon: React.ReactNode }) {
  return (
    <div className="anim-pop overflow-hidden rounded-2xl border-2" style={{ borderColor: color, background: color }}>
      <p className="py-1 text-xs font-extrabold text-chalk">{label}</p>
      <p className="flex items-center justify-center gap-1.5 rounded-t-xl bg-white py-3 font-display text-2xl" style={{ color: deep }}>
        {icon}
        {value}
      </p>
    </div>
  )
}

function Target() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10" fill="var(--color-hero)" />
      <circle cx="12" cy="12" r="6.5" fill="var(--color-card)" />
      <circle cx="12" cy="12" r="3.2" fill="var(--color-hero)" />
    </svg>
  )
}
