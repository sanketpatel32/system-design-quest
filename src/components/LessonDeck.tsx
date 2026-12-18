import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Interactive, LessonCard } from '../content/types'
import { InteractiveBlock } from './InteractiveBlock'
import { MascotSays } from './art/Mascot'
import { paragraphs } from '../lib/fun/fun'

/** Some imported cards carry their kind ('text', 'diagram') as a placeholder title; don't render those. */
function hasRealTitle(card: LessonCard) {
  const t = card.title.trim().toLowerCase()
  return t.length > 0 && t !== card.kind && t !== 'text' && t !== 'diagram' && t !== 'animation'
}

/** Authored diagrams were drawn for a dark theme; repaint their fills and text for the light one. */
function lightDiagram(svg: string) {
  return svg
    .replace(/#1e293b|#0f172a|#14283d/gi, '#ffffff')
    .replace(/#e2e8f0|#ede6d6|#f8fafc|#cbd5e1/gi, '#29303d')
    .replace(/<rect /g, "<rect rx='10' stroke-width='2.5' ")
}

export function LessonDeck({
  cards: baseCards,
  interactive,
  accent = 'var(--color-amber)',
  finalAction,
  finalHint,
  skipAction,
  recap = false,
  initialIndex = 0,
  onIndexChange,
}: {
  cards: LessonCard[]
  accent?: string
  /** Rendered instead of the Next button on the last card */
  finalAction?: ReactNode
  finalHint?: string
  /** Always-available shortcut past the cards (e.g. Skip to quiz); hidden on the last card, where finalAction shows */
  skipAction?: ReactNode
  /** On the last card, list what the lesson covered before the quiz */
  recap?: boolean
  /** Optional experiment or decision, added as the last step before the quiz */
  interactive?: Interactive
  /** Card to open on (resume) */
  initialIndex?: number
  onIndexChange?: (index: number) => void
}) {
  const cards: LessonCard[] = interactive
    ? [...baseCards, { id: 'try-it', kind: 'text', title: interactive.title, body: '', accent: interactive.kind === 'slider' ? 'Try it' : interactive.kind === 'tradeoff' ? 'Your call' : 'Predict' }]
    : baseCards
  const [index, setIndex] = useState(() => Math.min(Math.max(0, initialIndex), Math.max(0, cards.length - 1)))
  const deck = useRef<HTMLDivElement>(null)
  const previousIndex = useRef(index)
  useLayoutEffect(() => {
    const el = deck.current
    if (el && previousIndex.current !== index) {
      const layout = getComputedStyle(el)
      if (layout.getPropertyValue('--deck-top') || el.getBoundingClientRect().top < parseFloat(layout.scrollMarginTop)) {
        el.scrollIntoView({ block: 'start' })
      }
    }
    previousIndex.current = index
  }, [index])
  useEffect(() => {
    onIndexChange?.(index)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])
  const card = cards[index]
  const covered = baseCards.filter(hasRealTitle)

  const next = useCallback(() => setIndex((i) => Math.min(cards.length - 1, i + 1)), [cards.length])
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || t.isContentEditable ||
          t.closest('input, textarea, select, [role="dialog"], [role="menu"], [role="tablist"]')) return
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  if (!card) return <p className="text-[var(--color-muted)]">No lesson cards.</p>

  return (
    <div ref={deck} className="lesson-deck panel flex flex-col scroll-mt-[4.5rem] short:scroll-mt-2" style={{ ['--accent' as string]: accent }}>
      <div className="flex-1 px-4 pt-2 pb-5 sm:px-7 sm:pt-4 sm:pb-6">
        <div className="flex flex-wrap justify-between items-center gap-x-3 min-h-11">
          <span className="text-sm font-extrabold text-dim tabular-nums" aria-live="polite">
            Card {index + 1} of {cards.length}
          </span>
          <span className="flex flex-wrap items-center gap-x-3">
            {card.accent && (
              <span className="text-xs font-extrabold rounded-full px-3 py-1" style={{ color: accent, border: `2px solid ${accent}` }}>
                {card.accent}
              </span>
            )}
            {skipAction && !(index === cards.length - 1 && finalAction) && skipAction}
          </span>
        </div>
        {/* Keep each segment easy to tap even though the bar is slim. */}
        <div className="flex gap-1.5">
          {cards.map((step, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to card ${i + 1}`}
              title={hasRealTitle(step) ? step.title : `Card ${i + 1}`}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => setIndex(i)}
              className="flex h-11 flex-1 items-center"
            >
              <span className="block h-2 w-full rounded-full" style={{ background: i <= index ? 'var(--color-hero)' : 'var(--color-paper-3)' }} />
            </button>
          ))}
        </div>
        {hasRealTitle(card) && <h3 className="font-display text-xl leading-tight sm:text-2xl text-chalk mb-2 text-balance">{card.title}</h3>}
        {card.id === 'try-it' && interactive ? (
          <InteractiveBlock key={interactive.title} item={interactive} />
        ) : (
          <div className="space-y-3">
            {paragraphs(card.body).map((para, i) => (
              <p key={i} className="text-chalk leading-relaxed text-[1.0625rem] sm:text-lg font-semibold">{para}</p>
            ))}
          </div>
        )}
        {card.steps && card.steps.length > 0 && (
          <ol className="flow mt-5" aria-label="Steps">
            {card.steps.map((step, i) => (
              <li key={step} className="flow-step">
                <span className="flow-dot tabular-nums" style={{ borderColor: accent }} aria-hidden>{i + 1}</span>
                <span className="text-chalk font-bold">{step}</span>
              </li>
            ))}
          </ol>
        )}
        {card.note && (
          <p className="mt-4 rounded-2xl bg-right-wash p-4 leading-relaxed text-chalk font-semibold" data-testid="card-note">
            <span className="font-extrabold">Result. </span>
            {card.note}
          </p>
        )}
        {card.diagram && (
          <div className="mt-4 rounded-2xl border border-[var(--color-rail)] bg-paper-2 p-3 overflow-x-auto" dangerouslySetInnerHTML={{ __html: lightDiagram(card.diagram) }} />
        )}
        {card.kind === 'animation' && (
          <div className="mt-4 h-1 bg-[var(--color-rail)] rounded-full overflow-hidden" aria-hidden>
            <div className="h-full w-1/3 rounded-full bg-[var(--color-amber)] animate-[slide_1.8s_ease-in-out_infinite]" style={{ animationName: 'slide' }} />
          </div>
        )}
        {index === cards.length - 1 && finalHint && (
          <div className="mt-6">
            <MascotSays mood="happy" size={72}>{finalHint}</MascotSays>
          </div>
        )}
      </div>
      <div data-final={index === cards.length - 1} className="lesson-actions rounded-b-[18px] border-t border-rail bg-card px-4 pt-3 pb-4 sm:px-7 sm:pt-4 sm:pb-5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={prev} disabled={index === 0} className="btn-quiet !px-4 sm:!px-5" aria-label="Previous card">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className="hidden sm:inline">Previous</span>
          </button>
          {index === cards.length - 1 && finalAction ? (
            finalAction
          ) : (
            <button type="button" onClick={next} disabled={index === cards.length - 1} className="btn-cta flex-1 whitespace-nowrap max-[359px]:px-3 sm:flex-none sm:min-w-[200px]">
              Next card
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <span className="ml-auto hidden items-center gap-1 text-sm font-bold text-dim md:flex">
            <kbd className="kbd">←</kbd><kbd className="kbd">→</kbd> to navigate
          </span>
        </div>
      </div>
      {index === cards.length - 1 && finalAction && recap && covered.length > 1 && (
        <div className="mx-4 mb-4 rounded-2xl bg-paper-2 p-4 sm:mx-7 sm:mb-6" data-testid="lesson-recap">
          <p className="text-sm font-extrabold text-dim">Revisit a card</p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {covered.map((c) => (
              <li key={c.id}>
                <button type="button" className="flex min-h-[44px] w-full items-start gap-2 text-left font-bold text-chalk hover:text-teal" onClick={() => setIndex(cards.indexOf(c))}>
                  <span aria-hidden className="mt-[0.45em] h-2 w-2 shrink-0 rounded-full" style={{ background: accent }} />
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
