import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { touchTopic } from '../lib/fun/practice'
import { readingMinutes } from '../lib/fun/fun'
import type { Topic, TopicSummary } from '../content/types'
import { SECTION_BY_ID, sectionOfTopic, sectionPath, shortName } from '../content/sections'
import { chapterPosition, chapterForTopic } from '../content/chapters'
import { topicLabel } from '../content/numbering'
import { allTopics, topicsById } from '../content/catalog'
import { LessonDeck } from '../components/LessonDeck'
import { DeepLessonView } from '../components/DeepLessonView'
import { DiagramFigure } from '../components/DiagramFigure'
import { BossDeepView } from '../components/BossDeepView'
import { regionPalette } from '../lib/design/transitTheme'
import { Mascot } from '../components/art/Mascot'
import { IconCheck } from '../components/icons/HudIcons'
import { suggestionHint } from '../lib/progression/unlocks'
import { completedTopicIds, useGameStore } from '../stores/gameStore'

export function TopicPage({ topic }: { topic?: Topic }) {
  const { state: entry } = useLocation()
  const state = useGameStore()
  useEffect(() => { if (topic) touchTopic(topic.id, 'lesson') }, [topic])
  if (!topic) {
    return (
      <div className="py-10 text-center">
        <Mascot mood="sad" size={130} className="mx-auto" />
        <h1 className="text-3xl mt-3">Topic not found</h1>
        <p className="font-bold text-dim mt-1">Check the link or find the lesson in its course.</p>
        <Link to="/" className="btn-cta mt-5">Browse courses</Link>
      </div>
    )
  }

  const completed = completedTopicIds(state)
  const chapter = chapterForTopic(topic.id)
  const section = SECTION_BY_ID.get(sectionOfTopic(topic.id))!
  const mapPath = sectionPath(section.id, chapter?.id)
  const fromFinder = typeof entry?.finderSearch === 'string'
  const finderMode = fromFinder ? new URLSearchParams(entry.finderSearch).get('mode') : null
  const fromSheet = typeof entry?.sheetSearch === 'string'
  const returnTo = entry?.fromSet ? '/sets/' + entry.fromSet.slug + (entry.fromSet.search ?? '') :
    fromFinder ? { pathname: '/find', search: entry.finderSearch } :
    fromSheet ? { pathname: '/cheat-sheet', search: entry.sheetSearch } :
    entry?.mapSearch ? { pathname: sectionPath(section.id), search: entry.mapSearch } : mapPath
  const returnState = entry?.fromSet ? { visit: entry.fromSet.visit } : undefined
  const backLabel = entry?.fromSet ? 'Back to set' :
    finderMode === 'experiments' ? 'Back to labs' : finderMode === 'sql' ? 'Back to SQL practice' :
    finderMode === 'bosses' ? 'Back to boss fights' : fromFinder ? 'Back to problems' : fromSheet ? 'Back to cheat sheet' :
    entry?.mapSearch ? 'Back to results' : `${shortName(section)} map`
  const hint = completed.has(topic.id) ? '' : suggestionHint(topic.id, completed)
  const pal = regionPalette(topic.region)
  const attempt = state.quizAttempts[`topic-${topic.id}`]
  const answered = Object.keys(attempt?.results ?? {}).length
  const savedCard = state.lessonProgress[topic.id]?.card
  const initialIndex = completed.has(topic.id) ? -1 : savedCard ?? -1
  const prereqLinks = (topic.boss?.prerequisiteTopicIds ?? topic.prereqIds)
    .map(id => topicsById.get(id)).filter(Boolean)
  const deeperIn = allTopics.filter(t => t.seeAlso?.some(x => x.topicId === topic.id) &&
    !topic.seeAlso?.some(y => y.topicId === t.id))

  return (
    <div className="lesson-page" style={{ '--accent': pal.deep, '--wash': pal.soft } as React.CSSProperties}>
      <header className="relative mb-1 sm:mb-2">
        <div className="flex items-center gap-1 max-sm:pe-10 sm:gap-3">
          <Link className="btn-text min-w-11 shrink-0 justify-center gap-1 text-sm !px-0 text-teal max-sm:-ms-3"
            aria-label={backLabel} to={returnTo} state={returnState}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
            <span className="hidden sm:inline">{backLabel}</span>
          </Link>
          <h1 className="text-lg leading-tight sm:border-l-2 sm:border-rail sm:ps-4 sm:text-2xl" data-testid="topic-title">{topic.title}</h1>
        </div>
        <details key={chapter?.id ?? topic.id} open={entry?.showChapter} className="lesson-goals text-sm font-bold text-dim" data-testid="lesson-goals">
          <summary className="chapter-summary min-h-11 cursor-pointer py-2.5 max-sm:absolute max-sm:top-0 max-sm:-right-2 max-sm:grid max-sm:size-11 max-sm:place-items-center max-sm:text-teal">
            <svg aria-hidden className="sm:hidden" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <circle cx="12" cy="12" r="9.5" /><path d="M12 11v5M12 7.5v.1" />
            </svg>
            <span className="sr-only">Lesson goals and details. </span>
            <span className="max-sm:sr-only">{chapterPosition(topic) ?? topicLabel(topic.id)} · <span data-testid="reading-time">{readingMinutes(topic)} min read</span></span>
          </summary>
          <div className="panel grid items-start gap-4 p-4 max-sm:mt-3 sm:grid-cols-2">
            <div>
              <p className="mb-2 sm:hidden" aria-hidden>{chapterPosition(topic) ?? topicLabel(topic.id)} · {readingMinutes(topic)} min read</p>
              <h2 className="text-base text-chalk">What you’ll practise</h2>
              <ul className="mt-1 list-disc space-y-1 ps-5">
                {topic.objectives.map(o => <li key={o}>{o}</li>)}
              </ul>
              {hint && <p className="mt-3" data-testid="suggestion-hint">{hint}</p>}
            </div>
            {chapter && (
                <nav aria-label="Chapter lessons" className="rounded-2xl bg-paper-2 p-3 text-chalk">
                  <p className="px-1 font-display text-base">{chapter.title}</p>
                  <ol className="mt-1 divide-y divide-paper-3">
                    {chapter.topics.map((t, i) => (
                      <li key={t.id}>
                        <Link to={`/topic/${t.slug}`} state={{ showChapter: true }} aria-current={t.id === topic.id ? 'page' : undefined}
                          className="flex min-h-11 items-center gap-2 px-1 py-2 aria-[current=page]:text-teal">
                          <span className="tabular-nums">{i + 1}.</span>
                          <span className="flex-1">{t.title}</span>
                          {completed.has(t.id) ? <><IconCheck size={18} /><span className="sr-only">Complete</span></> :
                            <span className="text-xs text-dim">{t.id === topic.id ? 'Here' : `${readingMinutes(t)} min`}</span>}
                        </Link>
                      </li>
                    ))}
                  </ol>
                  <Link to={mapPath} className="btn-text text-teal">View chapter on map</Link>
                </nav>

            )}
          </div>
        </details>
      </header>
      <LessonDeck key={topic.id} topic={topic} initialIndex={initialIndex} answered={answered} />
      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-5">
          {topic.deep && <DeepLessonView key={topic.id} deep={topic.deep} topicId={topic.id} sketch={topic.sketch} />}
          {topic.bossDeep && <BossDeepView key={topic.id} brief={topic.bossDeep} accent={pal.deep} topicId={topic.id} sketch={topic.sketch} />}
          {!topic.deep && !topic.bossDeep && <DiagramFigure topicId={topic.id} label={topic.title} sketch={topic.sketch} />}
          <Link to={returnTo} state={returnState} className="btn-quiet">{entry?.fromSet || fromFinder || entry?.mapSearch || fromSheet ? backLabel : 'Back to map'}</Link>
        </div>
        <aside aria-label="Lesson links" className="space-y-5 min-w-0 text-[0.9375rem]">
          {prereqLinks.length > 0 && (
            <div>
              <h2 className="font-display text-lg text-chalk mb-2">Helps to know first</h2>
              <ul className="space-y-1" data-testid="helps-first">
                {prereqLinks.map((p) => (
                  <li key={p!.id} className="flex items-center gap-2">
                    {completed.has(p!.id) ? <IconCheck size={16} color="var(--color-hero-deep)" /> : <span aria-hidden className="ml-1 mr-0.5 h-2 w-2 shrink-0 rounded-full bg-rail" />}
                    <Link className="tap-link font-bold text-teal hover:underline" to={`/topic/${p!.slug}`}>{p!.title}</Link>
                    {completed.has(p!.id) && <span className="sr-only">(cleared)</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs font-bold text-dim">You can start here or revisit these first.</p>
            </div>
          )}
          {topic.seeAlso?.length ? (
            <div data-testid="see-also">
              <h2 className="font-display text-lg text-chalk mb-2">See also</h2>
              <ul className="space-y-2 text-sm">
                {topic.seeAlso.map((s) => {
                  const t = topicsById.get(s.topicId)
                  return t ? <RelatedLink key={s.topicId} t={t} why={s.why} done={completed.has(t.id)} /> : null
                })}
              </ul>
            </div>
          ) : null}
          {deeperIn.length ? (
            <div data-testid="deeper-in-sections">
              <h2 className="font-display text-lg text-chalk mb-2">Related lessons</h2>
              <ul className="space-y-2 text-sm">
                {deeperIn.map(t => (
                  <RelatedLink key={t.id} t={t} why={t.problem.title} done={completed.has(t.id)} />
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <h2 className="font-display text-lg text-chalk mb-2">Further reading</h2>
            <ul className="space-y-2 text-sm font-bold">
              {topic.sources.map((s) => (
                <li key={s.url}>
                  <a className="tap-link text-teal underline-offset-2 hover:underline" href={s.url} target="_blank" rel="noreferrer">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** A related-lesson link that names its section and ticks lessons already cleared */
function RelatedLink({ t, why, done }: { t: TopicSummary; why: string; done: boolean }) {
  return (
    <li data-testid={`related-${t.id}`} data-done={done ? 'true' : 'false'}>
      <span className="block text-xs font-extrabold text-dim">{SECTION_BY_ID.get(sectionOfTopic(t.id))?.name}</span>
      <Link className="tap-link font-bold text-teal hover:underline" to={`/topic/${t.slug}`}>{t.title}</Link>
      {done && (
        <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-right-wash px-1.5 py-0.5 align-middle text-xs font-bold text-chalk">
          <IconCheck size={12} color="var(--color-hero-deep)" /> Cleared
        </span>
      )}
      <span className="block text-dim">{why}</span>
    </li>
  )
}
