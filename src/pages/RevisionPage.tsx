import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PageHero } from '../components/ui/PageHero'
import { Mascot } from '../components/art/Mascot'
import { Link, useSearchParams } from 'react-router-dom'
import { SECTION_BY_ID, isSectionId, courseName, sectionPath, visitedSection, sectionOfTopic, type SectionId } from '../content/sections'
import { chaptersFor, chapterForTopic } from '../content/chapters'
import { regions, topicsById } from '../content/catalog'
import { studiedTopics } from '../lib/fun/today'
import { transitLineColor } from '../lib/design/transitTheme'
import { AGAIN_MINUTES, isDue, scheduleNext, initialSrs } from '../lib/srs/scheduler'
import { useGameStore } from '../stores/gameStore'
import { MissedReview } from '../components/MissedReview'
import { dueMistakes, recordReview, usePractice } from '../lib/fun/practice'

export function RevisionPage() {
  const [params] = useSearchParams()
  const sp = params.get('s') ?? undefined
  // The logo switcher picks the section (?s=…); without one, Review follows the last section visited. ?s=all reviews everything.
  const section: SectionId | 'all' = sp === 'all' ? 'all' : isSectionId(sp) ? sp : visitedSection() ?? 'all'
  return <ReviewSession key={section} section={section} />
}

function matchesFilter(id: number, section: SectionId | 'all', filter: string) {
  const topic = topicsById.get(id)
  return topic && (section === 'all' || sectionOfTopic(id) === section) &&
    (filter === 'all' || topic.region === filter || chapterForTopic(id)?.id === filter)
}

function ReviewSession({ section }: { section: SectionId | 'all' }) {
  const srs = useGameStore((s) => s.srs)
  const topicProgress = useGameStore((s) => s.topicProgress)
  const lessonProgress = useGameStore((s) => s.lessonProgress)
  const quizAttempts = useGameStore((s) => s.quizAttempts)
  const [reviewed, setReviewed] = useState(0)
  const rateFlashcard = useGameStore((s) => s.rateFlashcard)
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'missed' ? 'missed' : 'cards'
  const practice = usePractice()
  const setMode = (m: 'cards' | 'missed') => setParams((prev) => {
    const n = new URLSearchParams(prev)
    if (m === 'missed') n.set('mode', 'missed'); else n.delete('mode')
    return n
  }, { replace: true })
  const title = mode === 'missed'
    ? section === 'all' ? 'Missed questions: all sections' : `${courseName(section)} · Missed questions`
    : section === 'all' ? 'Review: all sections' : `${courseName(section)} review`
  const chapters = section === 'all' ? [] : chaptersFor(section)
  const [unit, setUnit] = useState('all')
  const requested = params.get('chapter') ?? ''
  const chapter = chapters.find((c) => c.id === requested)
  const filter = chapter ? requested : unit
  const setFilter = (value: string) => {
    setFlipped(false)
    setLast(null)
    if (!chapters.length) return setUnit(value)
    const next = new URLSearchParams(params)
    next.set('s', section)
    if (value === 'all') next.delete('chapter')
    else next.set('chapter', value)
    setParams(next, { replace: true })
  }
  const label = chapters.length ? 'chapter' : 'unit'
  const unitOptions = chapters.length ? chapters.map((c) => ({ id: c.id, name: `${c.number}. ${c.title}` })) : regions.filter((r) => r.id !== 'boss-arena' && (section === 'all' || SECTION_BY_ID.get(section)?.regionIds.includes(r.id)))
  const [flipped, setFlipped] = useState(false)
  const [last, setLast] = useState<{ front: string; rating: string; dueAt: string } | null>(null)
  /** Cards rated Again this session: they return at the end of the queue (and are due in ~10 minutes anyway) */
  const [relearn, setRelearn] = useState<string[]>([])

  const mistakes = practice.mistakes.filter((m) => matchesFilter(m.topicId, section, filter))
  const missedDue = dueMistakes({ mistakes })
  const playPath = section === 'all' ? '/play' : `/play?s=${section}${chapter ? `&chapter=${chapter.id}` : ''}`

  const { queue, hasCards } = useMemo(() => {
    const studied = studiedTopics({ topicProgress, lessonProgress, quizAttempts })
    const cards = studied.filter((t) => matchesFilter(t.id, section, filter)).flatMap((t) =>
      t.flashcards.map((f) => ({
        topicId: t.id,
        region: t.region,
        flashcard: f,
        state: srs.find((s) => s.topicId === t.id && s.flashcardId === f.id),
      })),
    )
    const key = (c: { topicId: number; flashcard: { id: string } }) => `${c.topicId}:${c.flashcard.id}`
    const due = cards.filter((c) => !relearn.includes(key(c)) && (!c.state || isDue(c.state.dueAt)))
    const again = relearn.map((k) => cards.find((c) => key(c) === k)).filter((c): c is (typeof cards)[number] => Boolean(c))
    return { queue: [...due, ...again], hasCards: cards.length > 0 }
  }, [srs, filter, section, topicProgress, lessonProgress, quizAttempts, relearn])

  const current = queue[0]
  const card = useRef<HTMLDivElement>(null)
  const ratings = useRef<HTMLDivElement>(null)
  const moveFocus = useRef(false)
  useLayoutEffect(() => {
    if (!moveFocus.current || !card.current) return
    moveFocus.current = false
    // Reveal the answer from the top, even when it is longer than the screen.
    const target = card.current.querySelector<HTMLElement>('[data-card-focus]')
    target?.focus({ preventScroll: true })
    const end = ratings.current ?? card.current
    end.scrollIntoView({ block: 'nearest' })
    if (target && target.getBoundingClientRect().top < 64) target.scrollIntoView({ block: 'start' })
  }, [flipped, reviewed])

  const rate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return
    const dueAt = rateFlashcard(current.topicId, current.flashcard.id, rating)
    recordReview()
    const k = `${current.topicId}:${current.flashcard.id}`
    setRelearn((list) => (rating === 'again' ? [...list.filter((x) => x !== k), k] : list.filter((x) => x !== k)))
    setLast({ front: current.flashcard.front, rating, dueAt })
    moveFocus.current = true
    setFlipped(false)
    setReviewed((n) => n + 1)
  }

  const intervalFor = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return ''
    const next = scheduleNext(current.state ?? initialSrs(), rating)
    if (rating === 'again') return `in ${AGAIN_MINUTES} min`
    const days = next.intervalDays
    return days < 1 ? 'today' : days === 1 ? 'in 1 day' : `in ${days} days`
  }

  const RATINGS = [
    { r: 'again', label: 'Again', hint: 'Forgot it' },
    { r: 'hard', label: 'Hard', hint: 'Got it slowly' },
    { r: 'good', label: 'Good', hint: 'Recalled it' },
    { r: 'easy', label: 'Easy', hint: 'Instant' },
  ] as const

  const accent = current ? transitLineColor(current.region) : 'var(--color-amber)'

  return (
    <div className="space-y-4 sm:space-y-6 max-w-3xl mx-auto">
      <PageHero
        meta={mode === 'missed' ? 'Get a question right on three review days to finish it.' : 'Recall the answer, then check it.'}
        title={title}
        icon="review" tone="sky"
        aside={<div className="hidden sm:block rounded-2xl bg-white px-4 py-2 text-center"><p className="font-display text-3xl text-teal tabular-nums">{mode === 'missed' ? missedDue.length : queue.length}</p><p className="text-xs font-extrabold text-dim">due now</p></div>}>
        {mode === 'missed'
          ? 'A miss brings the question back tomorrow.'
          : 'Your rating decides when the card comes back.'}
      </PageHero>
      <div className="sheet-views review-views" role="group" aria-label="What to review">
        <button type="button" aria-pressed={mode === 'cards'} onClick={() => setMode('cards')} data-testid="mode-cards">Flashcards · {queue.length}</button>
        <button type="button" aria-pressed={mode === 'missed'} onClick={() => setMode('missed')} data-testid="mode-missed">Missed questions · {missedDue.length}</button>
      </div>
      {(unitOptions.length > 1 || reviewed > 0) && <div className="flex flex-wrap items-end justify-between gap-3">
        {unitOptions.length > 1 && <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-extrabold text-dim">
          {chapters.length ? 'Chapter' : 'Unit'}
          <select className="field min-w-0" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All {label}s</option>
            {unitOptions.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>}
        {mode === 'cards' && reviewed > 0 && <p className="text-sm font-extrabold text-[var(--color-hero-deep)] tabular-nums">{reviewed} reviewed this session</p>}
      </div>}
      {mode === 'missed' ? <MissedReview key={filter} due={missedDue} mistakes={mistakes} playPath={playPath} /> : <>
      {last && (
        <p className="rounded-2xl bg-right-soft px-4 py-2 text-sm font-bold text-right-ink" role="status">
          {last.rating === 'again'
            ? `“${last.front}” comes back at the end of this session (due again in ${AGAIN_MINUTES} minutes).`
            : `Last card · ${last.rating}. Next due ${new Date(last.dueAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}.`}
        </p>
      )}
      {!current ? (
        <div ref={card} className="panel scroll-mt-20 scroll-mb-24 p-8 text-center">
          <Mascot mood="happy" size={120} className="mx-auto" />
          <p tabIndex={-1} data-card-focus className="scroll-mt-20 font-display text-2xl text-chalk mt-2">{filter !== 'all' ? `No cards due in this ${label}` : reviewed ? 'All caught up!' : 'No cards due yet'}</p>
          <p className="font-bold text-dim mt-1">{hasCards ? 'Your cards will return on their scheduled days.' : 'Finish a lesson or answer a quiz question to add flashcards.'}</p>
          {chapter && section !== 'all' && (
            <Link className="btn-cta mx-auto mt-4 block w-fit" to={sectionPath(section, chapter.id)}>Open chapter {chapter.number}</Link>
          )}
          {filter !== 'all' ? <button type="button" className="btn-quiet mt-4" onClick={() => setFilter('all')}>Show all {label}s</button> :
          <Link to={section === 'all' ? '/' : `/s/${section}`} className="btn-quiet mt-4">{section === 'all' ? 'Choose a section' : 'Back to map'}</Link>}
        </div>
      ) : (
        <div ref={card} className="panel scroll-mt-20 scroll-mb-24 p-4 sm:p-8 text-center [overflow-wrap:anywhere]" style={{ ['--accent' as string]: accent }}>
          <p className="text-sm font-extrabold" style={{ color: accent }}>
            {topicsById.get(current.topicId)?.title}
          </p>
          <p className="font-display text-xl sm:text-3xl text-chalk mt-2 sm:mt-4 leading-snug">{current.flashcard.front}</p>
          {flipped ? (
            <p data-card-focus tabIndex={-1} className="scroll-mt-20 anim-pop mt-4 rounded-2xl bg-sky-wash p-4 sm:text-[1.125rem] font-bold text-chalk leading-relaxed"><strong className="block text-sm text-teal-shadow">Answer</strong>{current.flashcard.back}</p>
          ) : (
            <button type="button" data-card-focus className="btn-cta mt-4 scroll-mt-20 w-full sm:w-auto sm:min-w-[240px]" onClick={() => { moveFocus.current = true; setFlipped(true) }}>
              Show answer
            </button>
          )}
          {flipped && (
          <div ref={ratings} className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 scroll-mb-2" role="group" aria-labelledby="recall-rating">
            <p className="col-span-full font-extrabold" id="recall-rating">How well did you remember it?</p>
            {RATINGS.map(({ r, label, hint }) => (
              <button key={r} type="button" onClick={() => rate(r)} className={`rate-btn rate-${r}`}>
                <span className="font-display text-lg">{label}</span>
                <span className="block text-sm text-dim">{hint}</span>
                <span className="block text-xs font-extrabold text-chalk mt-1">{intervalFor(r)}</span>
              </button>
            ))}
          </div>
          )}
          {flipped && <Link className="btn-text mt-4 text-teal" to={`/topic/${topicsById.get(current.topicId)!.slug}?step=fix`}>Try the problem again</Link>}
        </div>
      )}
      </>}
    </div>
  )
}
