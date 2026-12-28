import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { orderedTopicsInRegion, regions } from '../../content/catalog'
import { chapterForTopic, chaptersFor, chapterPosition, type Chapter } from '../../content/chapters'
import type { TopicSummary } from '../../content/types'
import { regionPalette } from '../../lib/design/transitTheme'
import { suggestionHint, topicStatus } from '../../lib/progression/unlocks'
import { useGameStore } from '../../stores/gameStore'
import { RegionMotif } from './RegionMotif'
import { Mascot } from '../art/Mascot'
import { IconBook, IconCastle, IconCheck, IconStar } from '../icons/HudIcons'

import { bosses as arenaTopics, BOSS_N, FUND_N, fundamentalRegions, LESSON_N as STATION_N, learningRegions, playbook, PLAYBOOK_ID, topicLabel } from '../../content/numbering'
import { courseBookmark, usePractice } from '../../lib/fun/practice'
import { continueTarget } from '../../lib/fun/today'

import { sectionOfTopic, SECTION_BY_ID, sectionPalette, sectionTopics, shortName, type SectionId, questName } from '../../content/sections'
import { sectionXp } from '../../lib/progression/sectionXp'
import { readingMinutes, ROUND_SIZE } from '../../lib/fun/fun'

type Status = ReturnType<typeof topicStatus>

const STATUS_WORD: Record<Status, string> = {
  available: 'open',
  in_progress: 'in progress',
  completed: 'cleared',
}

/** Horizontal offsets (px) that make the path wind, like a river */
const WIND = [0, 46, 74, 46, 0, -46, -74, -46]

function useStatuses() {
  const unlocked = useGameStore((s) => s.unlockedTopicIds)
  const topicProgress = useGameStore((s) => s.topicProgress)
  const quizAttempts = useGameStore((s) => s.quizAttempts)
  const lessonProgress = useGameStore((s) => s.lessonProgress)
  const completed = useMemo(
    () => new Set(Object.entries(topicProgress).filter(([, v]) => v.completed).map(([id]) => Number(id))),
    [topicProgress],
  )
  const statusMap = useMemo(() => {
    const m = new Map<number, Status>()
    for (const r of regions)
      for (const t of orderedTopicsInRegion(r.id)) {
        const answered = Object.keys(quizAttempts[`topic-${t.id}`]?.results ?? {}).length > 0
        const started = Boolean(lessonProgress[t.id])
        const inProgress = (answered || started) && !topicProgress[t.id]?.completed
        m.set(t.id, topicStatus(t, unlocked, completed, inProgress))
      }
    return m
  }, [unlocked, completed, quizAttempts, topicProgress, lessonProgress])
  return { statusMap, completed }
}

function focusChapter(id: string) {
  const header = document.getElementById(`unit-${id}`)?.querySelector<HTMLButtonElement>('h2 button')
  header?.scrollIntoView({ block: 'start' })
  header?.focus({ preventScroll: true })
}

export function WorldMapScene({ sectionId = 'system-design' }: { sectionId?: SectionId }) {
  const { statusMap, completed } = useStatuses()
  const quizAttempts = useGameStore((s) => s.quizAttempts)
  const lessonProgress = useGameStore((s) => s.lessonProgress)
  const topicProgress = useGameStore((s) => s.topicProgress)
  const practice = usePractice()
  const section = SECTION_BY_ID.get(sectionId)!
  const fund = sectionId !== 'system-design'
  const chapters = chaptersFor(sectionId)
  const [params, setParams] = useSearchParams()
  const requested = chapters.find((c) => c.id === params.get('chapter'))
  const chaptersDone = chapters.filter((c) => c.topics.every((t) => completed.has(t.id))).length
  const areaRegions = fundamentalRegions.filter((r) => section.regionIds.includes(r.id))
  const trackIds = fund ? sectionTopics(sectionId).map((t) => t.id) : [...STATION_N.keys()]
  const sp = sectionPalette(sectionId)
  const xp = sectionXp(sectionId, topicProgress)
  // Keep both controls synchronous even if a key arrives before the router commits a view change.
  const [preferredView, prefer] = useState<'path' | 'list'>(() => params.get('view') === 'list' ? 'list' : 'path')
  const [q, setQuery] = useState(() => params.get('q') ?? '')
  function filterMap(value: string, mode: 'path' | 'list' = preferredView) {
    setQuery(value)
    prefer(mode)
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    if (mode === 'list') next.set('view', mode)
    else next.delete('view')
    setParams(next, { replace: true })
  }
  const search = useRef<HTMLInputElement>(null)
  const needle = q.trim().toLowerCase()
  const view = needle ? 'list' : preferredView
  const [allBosses, setAllBosses] = useState(false)
  const [folded, setFolded] = useState<Record<string, boolean>>({})
  const fold = (region: string, value: boolean) => setFolded((prev) => ({ ...prev, [region]: value }))
  useLayoutEffect(() => {
    if (requested) focusChapter(requested.id)
  }, [requested])
  const jumpToChapter = (id: string) => {
    filterMap('', 'path')
    fold(id, false)
    requestAnimationFrame(() => focusChapter(id))
  }
  const jumpTo = (topic: TopicSummary) => {
    fold(chapterForTopic(topic.id)?.id ?? topic.region, false)
    requestAnimationFrame(() => {
      const node = document.getElementById(`station-anchor-${topic.id}`)
      node?.scrollIntoView({ block: 'center' })
      node?.querySelector('button')?.focus({ preventScroll: true })
    })
  }
  const showBossList = () => {
    filterMap('', 'path')
    setAllBosses(true)
    fold('boss-arena', false)
    // wait for the path view to render, then jump to the arena
    requestAnimationFrame(() => document.getElementById('arena')?.scrollIntoView({ block: 'start' }))
  }

  const bookmark = courseBookmark(practice, sectionId)
  // The System Design map tracks numbered lessons separately from the practice arena.
  const target = continueTarget({ topicProgress, lessonProgress, quizAttempts }, bookmark && trackIds.includes(bookmark.id) ? bookmark : null, sectionId)
  const nextTopic = target?.topic
  const nextId = nextTopic?.id
  const total = trackIds.length
  const doneCount = trackIds.filter((id) => completed.has(id)).length
  const unitWord = (t: TopicSummary) => chapterPosition(t) ?? `Unit ${learningRegions.findIndex((r) => r.id === t.region) + 1}`
  const bossesDone = arenaTopics.filter((t) => completed.has(t.id)).length
  const playbookDone = completed.has(PLAYBOOK_ID) ? 1 : 0

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20.625rem] 2xl:grid-cols-[minmax(0,1fr)_23rem]">
      <section aria-labelledby="map-title" className="min-w-0">
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2">
            <h1 id="map-title" className="font-display text-2xl leading-tight sm:text-3xl lg:max-xl:text-2xl" style={{ color: sp.deep }}>{questName(section.id)}</h1>
            <Link to={`/play?s=${section.id}`} className="btn-text shrink-0 gap-1.5 text-sm text-teal" data-testid="section-quick-play"
              aria-label={`Quick play · ${ROUND_SIZE} mixed ${shortName(section)} questions`}>
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden><path d="M4 2.5v11L13 8Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
              Quick play
            </Link>
          </div>
          <p className="text-sm font-bold text-dim">
            {chapters.length ? <>{doneCount ? `${chaptersDone} of ${chapters.length} chapters · ${doneCount} of ${total} lessons` : `${chapters.length} chapters · ${total} lessons`}{xp > 0 && <span className="lg:hidden"> · {xp} XP</span>}</>
              : <>{doneCount} of {total} lessons cleared in {learningRegions.length} units · practice track {playbookDone + bossesDone} of {1 + arenaTopics.length}</>}
          </p>
        </div>
        {nextTopic && target && (
          <div
            className="panel @container mb-5 flex flex-wrap items-center gap-3 p-4 sm:gap-4 sm:p-5"
            data-testid="continue-quest"
            style={{ borderColor: regionPalette(nextTopic.region).bright, boxShadow: `0 4px 0 ${regionPalette(nextTopic.region).bright}` }}
          >
            <Mascot mood="idle" size={64} className="hidden shrink-0 @[34rem]:block" />
            <div className="min-w-0 flex-[1_1_14rem]">
              <button type="button" className="-my-3 flex min-h-11 items-center gap-1.5 text-left text-sm font-extrabold"
                style={{ color: regionPalette(nextTopic.region).deep }} data-testid="jump-current"
                aria-label={`Jump to lesson on the map · ${unitWord(nextTopic)}`}
                onClick={() => { filterMap('', 'path'); jumpTo(nextTopic) }}>
                {unitWord(nextTopic)}
                <svg className="shrink-0" width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M12 4v15m-7-7 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <p className="my-1 font-display text-xl leading-tight text-chalk [overflow-wrap:anywhere]">{nextTopic.title}</p>
              {!target.resumed && <p className="mb-1 font-bold">{nextTopic.problem.title}</p>}
              <p className="text-sm text-dim" data-testid="continue-detail">
                {target.resumed ? target.detail : `${readingMinutes(nextTopic)} min read · ${nextTopic.questions.length} questions`}
              </p>
            </div>
            <Link
              to={target.to}
              data-testid="continue-link"
              className="btn-cta w-full @[29rem]:w-auto"
            >
              {target.cta}
            </Link>
          </div>
        )}
        <Onboarding chapters={chapters.length > 0} />
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-2xl border-2 border-[var(--color-rail)] bg-white p-1" role="group" aria-label="Map view">
            {(['path', 'list'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => filterMap(v === 'path' ? '' : q, v)}
                className={`min-h-[44px] min-w-11 rounded-xl px-2 sm:px-4 text-sm font-extrabold ${view === v ? 'bg-[var(--color-sky)] text-teal' : 'text-dim hover:bg-paper-3'}`}
              >
                {v === 'path' ? 'Path' : 'List'}
              </button>
            ))}
            <Link to={'/find?s=' + section.id + '&mode=experiments'} aria-label={'Browse ' + shortName(section) + ' labs'}
              className="btn-text text-sm !px-2 sm:!px-3 gap-1 text-teal">
              Labs
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M3 11l8-8m-6 0h6v6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
          {chapters.length > 0 && (
            <select aria-label="Go to chapter" className="field min-w-[7.2rem] flex-1 !border-rail !bg-card max-sm:!ps-2 lg:hidden" value=""
              onChange={(event) => jumpToChapter(event.target.value)}>
              <option value="" disabled>Chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.number}. {c.title}{c.topics.every((t) => completed.has(t.id)) ? ' · Complete' : c.topics.some((t) => t.id === nextId) ? ' · Current' : ''}
                </option>
              ))}
            </select>
          )}
          <div className="relative w-full lg:min-w-0 lg:flex-1">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim"><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" strokeLinecap="round" /></svg>
            <input
              ref={search}
              aria-label="Find a topic"
              type="search"
              className="field map-search w-full !bg-card !pl-11 !pr-10"
              value={q}
              onFocus={(event) => {
                if (window.matchMedia('(max-width: 639px)').matches) event.currentTarget.scrollIntoView({ block: 'start' })
              }}
              onChange={(e) => filterMap(e.target.value)}
              placeholder="Find a topic or problem"
            />
            {q && (
              <button type="button" aria-label="Clear search" className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-dim"
                onClick={() => { filterMap(''); search.current?.focus() }}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
              </button>
            )}
          </div>
        </div>
        {view === 'path' && fund ? (
          <div className="space-y-6 overflow-x-clip pb-4" data-testid="fundamentals-path">
            {areaRegions.map((r) => (
              <div key={r.id} data-testid={`area-${r.id}`} className="space-y-4">
                {chapters.map((chapter) => (
                  <Unit key={chapter.id} chapter={chapter} index={chapter.number - 1} regionId={r.id} folded={folded[chapter.id] ?? (chapter === requested ? false : undefined)} onFold={fold} statusMap={statusMap} completed={completed} nextId={nextId} />
                ))}
              </div>
            ))}
          </div>
        ) : view === 'path' ? (
          <div className="space-y-6 overflow-x-clip pb-4">
            {learningRegions.map((r, i) => (
              <div key={r.id} className="space-y-6">
                <Unit index={i} regionId={r.id} folded={folded[r.id]} onFold={fold} statusMap={statusMap} completed={completed} nextId={nextId} />
                {i === 0 && (
                  <a href="#arena" onClick={(e) => { e.preventDefault(); showBossList() }} className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-gold-edge bg-gold-wash-2 px-4 py-3 text-sm font-bold text-gold-ink-2" data-testid="practice-track-signpost">
                    <IconCastle size={28} />
                    <span className="flex-1">Boss fights are open any time. Try a full design problem or practise with the Interview Playbook.</span>
                    <span className="font-extrabold">Explore</span>
                  </a>
                )}
              </div>
            ))}
            <ArenaUnit collapsed={!!folded['boss-arena']} onToggle={() => fold('boss-arena', !folded['boss-arena'])} statusMap={statusMap} completed={completed} all={allBosses} onShowAll={() => setAllBosses(true)} />
          </div>
        ) : (
          <Curriculum statusMap={statusMap} needle={needle} fund={fund} areas={areaRegions} chapters={chapters} />
        )}
      </section>

      <aside className="hidden lg:flex flex-col gap-5 lg:sticky lg:top-24 self-start" aria-label="Progress">
        <section className="panel p-5">
          <p className="font-display text-xl">{chapters.length ? 'Chapter progress' : 'Course progress'}</p>
          {chapters.length > 0 && <p className="text-dim text-sm">{chaptersDone} of {chapters.length} chapters complete</p>}
          <p className="text-sm font-extrabold tabular-nums" style={{ color: sp.deep }} data-testid="section-xp">{xp} XP in {shortName(section)}</p>
          <div className="progress-track mt-4" aria-hidden>
            <div className="progress-fill" style={{ ['--fill' as string]: `${total ? (doneCount / total) * 100 : 0}%` }} />
          </div>
          {chapters.length > 0 && (
            <nav aria-label="Go to chapter" className="mt-3 max-h-[max(12rem,calc(100dvh-19rem))] overflow-y-auto">
              {chapters.map((c) => {
                const done = c.topics.every((t) => completed.has(t.id))
                const current = c.topics.some((t) => t.id === nextId)
                return (
                  <button type="button" key={c.id} aria-current={current ? 'step' : undefined}
                    className="flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm font-bold hover:bg-paper-3"
                    style={current ? { background: sp.soft, color: sp.deep } : undefined}
                    onClick={() => jumpToChapter(c.id)}>
                    <span className="w-5 shrink-0 text-center tabular-nums">{c.number}</span>
                    <span className="flex-1">{c.title}</span>
                    {done && <><IconCheck size={16} color={sp.deep} /><span className="sr-only"> complete</span></>}
                  </button>
                )
              })}
            </nav>
          )}
        </section>
        {!fund && <section className="panel p-5" aria-labelledby="arena-title" data-testid="boss-sidebar">
          <div className="flex items-center gap-3">
            <IconCastle size={44} />
            <div className="min-w-0 flex-1">
              <h2 id="arena-title" className="font-display text-lg text-chalk">Boss fights</h2>
              <p className="text-sm text-dim">{bossesDone} of {arenaTopics.length} bosses beaten</p>
            </div>
          </div>
          <p className="text-sm text-dim mt-2">
            Open any time. Sketch your design and test it against the brief.
          </p>
          <ol className="mt-3 space-y-1" data-testid="boss-sidebar-list">
            {arenaTopics.slice(0, 7).map((t, bi) => {
              const bst = statusMap.get(t.id) ?? 'available'
              return (
                <li key={t.id}>
                  <Link to={`/topic/${t.slug}`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-bold hover:bg-paper-3" data-testid={`boss-row-${t.id}`}>
                    <BossPip status={bst} />
                    <span className="text-dim tabular-nums w-6">{bi + 1}</span>
                    <span className="truncate">{t.title}</span>
                    {bst === 'completed' && <span className="sr-only">(cleared)</span>}
                  </Link>
                </li>
              )
            })}
          </ol>
          <button type="button" className="mt-2 text-sm font-extrabold text-teal" onClick={showBossList} data-testid="see-all-bosses">
            {`See all ${arenaTopics.length} bosses`}
          </button>
        </section>}
      </aside>
    </div>
  )
}

function BossPip({ status }: { status: Status }) {
  const bg = status === 'completed' ? 'var(--color-gold)' : 'var(--color-card)'
  return <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border-[3px]" style={{ background: bg, borderColor: 'var(--color-gold-edge)' }} />
}

function UnitBanner({ regionId, index, done, total, title, collapsed, onToggle, note, kicker }: { regionId: string; index: number | null; done: number; total: number; title: string; collapsed?: boolean; onToggle?: () => void; note?: string; kicker?: string }) {
  const p = regionPalette(regionId)
  const gold = regionId === 'boss-arena'
  return (
    <div className={`unit-banner flex items-center gap-3 px-4 py-3 sm:px-5 ${gold ? 'banner-gold' : ''}`} style={{ background: gold ? p.bright : p.deep, ['--banner-shadow' as string]: p.shadow }}>
      <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/20">
        <RegionMotif regionId={regionId} color={gold ? 'var(--color-gold-ink)' : 'var(--color-card)'} size={26} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl leading-tight text-white">{title}</h2>
        <p className="text-xs font-extrabold text-white">{kicker ?? (index === null ? 'Practice track · open any time' : `Unit ${index + 1}`)}</p>
        {note && <p className="text-sm font-bold text-white">{note}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-sm font-extrabold text-white tabular-nums">{done}/{total}</span>
        <div className="h-2.5 w-16 overflow-hidden rounded-full bg-white/30" aria-hidden>
          <div className="h-full rounded-full bg-white" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
        </div>
        {onToggle && (
          <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="mt-1 -mb-1 inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-xl banner-btn px-3 text-xs font-extrabold" data-testid={`unit-toggle-${regionId}`}>
            {collapsed ? 'Show' : 'Hide'}
          </button>
        )}
      </div>
    </div>
  )
}

function Unit({ chapter, regionId, index, statusMap, completed, nextId, kicker, folded, onFold }: { chapter?: Chapter; folded?: boolean; onFold: (region: string, value: boolean) => void; regionId: string; index: number; statusMap: Map<number, Status>; completed: Set<number>; nextId?: number; kicker?: string }) {
  const region = regions.find((r) => r.id === regionId)!
  const topics = chapter?.topics ?? orderedTopicsInRegion(regionId as TopicSummary['region'])
  const done = topics.filter((t) => completed.has(t.id)).length
  const hasCurrent = topics.some((t) => t.id === nextId)
  const notStarted = topics.every((t) => (statusMap.get(t.id) ?? 'available') === 'available')
  // Shorter path: finished units and units not started yet start folded (one tap opens them); the suggested unit is always open
  const foldByDefault = !hasCurrent && (!!chapter || done === topics.length || notStarted)
  const collapsed = folded ?? foldByDefault
  const id = chapter?.id ?? regionId
  const palette = regionPalette(regionId)
  const note = collapsed ? (done === topics.length ? 'All lessons cleared' : `${topics.length - done} lessons left`) : undefined
  return (
    <section aria-label={chapter?.title ?? (kicker ? `${region.name} fundamentals` : `Unit ${index + 1}: ${region.name}`)} id={`unit-${id}`} className="scroll-mt-24" data-testid={chapter ? `chapter-${chapter.number}` : kicker ? `area-${regionId}` : `unit-${index + 1}`} data-collapsed={collapsed}>
      {chapter ? (
        <h2>
          <button type="button" aria-expanded={!collapsed} onClick={() => onFold(id, !collapsed)}
            className="panel flex w-full scroll-mt-24 items-center gap-3 p-4 text-left sm:gap-4 sm:p-5"
            style={hasCurrent ? { borderColor: palette.deep } : undefined} data-testid={`unit-toggle-${id}`}>
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-xl"
              style={{ background: hasCurrent || done === topics.length ? palette.deep : palette.soft, color: hasCurrent || done === topics.length ? 'white' : palette.deep }}>
              {done === topics.length ? <IconCheck size={22} /> : chapter.number}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-extrabold" style={{ color: palette.deep }}>
                <span className="sr-only">Chapter {chapter.number} · </span>{hasCurrent && 'Current chapter · '}{done === topics.length ? 'Complete' : done ? `${done} of ${topics.length} done` : `${topics.length} lessons`}
              </span>
              <span className="block font-display text-lg leading-tight text-chalk sm:text-xl">{chapter.title}</span>
              {!collapsed && <span className="mt-1 block text-sm font-normal text-dim">{chapter.goal}</span>}
            </span>
            <svg width="20" height="20" viewBox="0 0 20 20" className="shrink-0 text-dim" aria-hidden>
              <path d={collapsed ? 'M4 7l6 6 6-6' : 'M4 13l6-6 6 6'} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </button>
        </h2>
      ) : <UnitBanner regionId={regionId} index={index} done={done} total={topics.length} title={region.name} collapsed={collapsed} onToggle={() => onFold(regionId, !collapsed)} note={note} kicker={kicker} />}
      {!collapsed && (
        <ol className="lesson-path relative mx-auto mt-6 flex max-w-[26.25rem] flex-col items-center gap-6">
          {topics.map((t, j) => (
            <PathNode key={t.id} topic={t} offset={WIND[(j + index * 3) % WIND.length]!} status={statusMap.get(t.id) ?? 'available'} current={t.id === nextId} completed={completed} first={j === 0} />
          ))}
        </ol>
      )}
      {chapter && !collapsed && (
        <div className="mt-4 text-center">
          <Link to={`/play?s=${sectionOfTopic(topics[0]!.id)}&chapter=${chapter.id}`} className="btn-text text-sm text-teal">
            Practice chapter {chapter.number} · {topics.length} questions
          </Link>
        </div>
      )}
    </section>
  )
}

function ArenaUnit({ statusMap, completed, all, onShowAll, collapsed, onToggle }: { collapsed: boolean; onToggle: () => void; statusMap: Map<number, Status>; completed: Set<number>; all: boolean; onShowAll: () => void }) {
  const done = arenaTopics.filter((t) => completed.has(t.id)).length
  const shown = all ? arenaTopics : arenaTopics.slice(0, 6)
  return (
    <section id="arena" aria-label="Practice track: Architecture Colosseum" className="scroll-mt-24">
      <UnitBanner
        regionId="boss-arena"
        index={null}
        done={done}
        total={arenaTopics.length}
        title="Boss fights"
        note="Full design problems, scored stage by stage. Open any time."
        collapsed={collapsed}
        onToggle={onToggle}
      />
      {!collapsed && (
        <>
          <ol className="lesson-path relative mx-auto mt-6 flex max-w-[26.25rem] flex-col items-center gap-6">
            {playbook && (
              <PathNode topic={playbook} offset={0} status={statusMap.get(playbook.id) ?? 'available'} current={false} completed={completed} />
            )}
            {shown.map((t, j) => (
              <PathNode key={t.id} topic={t} offset={WIND[(j * 2) % WIND.length]!} status={statusMap.get(t.id) ?? 'available'} current={false} completed={completed} boss />
            ))}
          </ol>
          {!all && (
            <div className="mt-5 text-center">
              <button type="button" className="btn-quiet" onClick={onShowAll}>Show all {arenaTopics.length} bosses</button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function PathNode({ topic, offset, status, current, completed, first, boss }: { topic: TopicSummary; offset: number; status: Status; current: boolean; completed: Set<number>; first?: boolean; boss?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLLIElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const pos = usePopoverPosition(open, btnRef, popRef)
  const quizAnswers = useGameStore((s) => s.quizAttempts[`topic-${topic.id}`]?.results)
  const answered = Object.keys(quizAnswers ?? {}).length
  // The popover lives in a portal at the end of <body>: move focus into it on open, and keep Tab order
  // in map order (Shift+Tab returns to this node, Tab past the end goes on to the next node).
  useEffect(() => {
    if (open && pos.ready) (popRef.current?.querySelector<HTMLElement>('a[href]') ?? popRef.current)?.focus({ preventScroll: true })
  }, [open, pos.ready])
  const onPopKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return
    const items = [...(popRef.current?.querySelectorAll<HTMLElement>('a[href],button') ?? [])]
    const first = items[0], last = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === popRef.current)) {
      e.preventDefault(); setOpen(false); btnRef.current?.focus()
    } else if (!e.shiftKey && (active === last || !items.length)) {
      // Resume native tab order from the trigger, including intervening unit controls.
      btnRef.current?.focus({ preventScroll: true })
      setOpen(false)
    }
  }
  const p = regionPalette(topic.region)
  const fill = boss ? 'var(--color-gold)' : p.bright
  const shadow = boss ? 'var(--color-gold-edge)' : p.shadow
  const hint = suggestionHint(topic.id, completed)
  const n = STATION_N.get(topic.id)
  const nodeLabel = boss ? `Boss ${BOSS_N.get(topic.id)}` : n ? `Lesson ${n}` : chapterPosition(topic) ?? topicLabel(topic.id)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus() }
      } else if (!ref.current?.contains(e.target as Node) && !popRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setOpen(false)
    })
    if (btnRef.current) observer.observe(btnRef.current)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const icon = boss ? (
    <IconCastle size={40} />
  ) : status === 'completed' ? (
    <IconCheck size={34} />
  ) : first || status === 'in_progress' ? (
    <IconBook size={32} />
  ) : (
    <IconStar size={32} />
  )
  const labelSide = offset > 0 ? 'path-label-left' : ''

  return (
    <li ref={ref} id={`station-anchor-${topic.id}`} className={`path-stop relative scroll-mt-32 ${current ? 'mt-14' : ''}`} style={{ ['--wind' as string]: `${offset}px` }}>
      {current && !open && (
        <span className="path-callout pointer-events-none absolute bottom-[calc(100%+14px)] -translate-x-1/2" aria-hidden>
          <span className="bubble-bob block">
            <span className="bubble" style={{ color: p.deep }}>{status === 'in_progress' ? 'Continue' : 'Up next'}</span>
          </span>
        </span>
      )}
      <button
        ref={btnRef}
        type="button"
        data-testid={boss ? `boss-node-${topic.id}` : `station-${topic.id}`}
        data-status={status}
        aria-label={`${nodeLabel}: ${topic.title}, ${STATUS_WORD[status]}`}
        aria-expanded={open}
        className={`station path-node ${boss ? 'path-node-boss' : ''}`}
        onClick={() => setOpen((shown) => !shown)}
      >
        <span className="path-disc" style={{ background: fill, boxShadow: `0 7px 0 ${shadow}${current ? `, 0 0 0 8px ${p.soft}` : ''}` }}>
          {icon}
        </span>
        <span className={`path-label font-extrabold leading-tight text-chalk ${labelSide}`}>{topic.title}</span>
      </button>
      {open && createPortal(
        <div
          ref={popRef}
          data-testid="node-popover"
          data-placement={pos.placement}
          className="fixed z-[65] w-[min(300px,92vw)] rounded-2xl text-white"
          style={{ left: pos.left, top: pos.top, visibility: pos.ready ? 'visible' : 'hidden', opacity: 1, background: boss ? 'var(--color-gold-deep)' : p.deep, boxShadow: `0 5px 0 ${boss ? 'var(--color-gold-shadow)' : p.shadow}, 0 12px 28px var(--color-shade-pop)` }}
          role="dialog"
          aria-label={topic.title}
          tabIndex={-1}
          onKeyDown={onPopKey}
        >
          {pos.attached && <span aria-hidden className={`absolute h-4 w-4 -translate-x-1/2 rotate-45 ${pos.placement === 'below' ? '-top-2' : '-bottom-2'}`} style={{ left: pos.arrow, background: boss ? 'var(--color-gold-deep)' : p.deep }} />}
          <div className="max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-2xl p-4">
            <button type="button" aria-label="Close lesson details" className="float-right -mr-3 -mt-3 grid size-11 place-items-center rounded-xl text-2xl" onClick={() => { setOpen(false); btnRef.current?.focus() }}>×</button>
            <p className="font-display text-lg leading-snug">{topic.title}</p>
            <p className="my-1 text-base font-bold">{topic.problem.title}</p>
            <p className="text-sm font-bold text-white">
              {nodeLabel} · {STATUS_WORD[status]}<br />{readingMinutes(topic)} min read · {boss ? '6 stages' : `${topic.questions.length} questions`}
            </p>
            {hint && <p className="mt-2 text-sm font-bold" data-testid="suggestion-hint">{hint}</p>}
            <div className="mt-3 flex flex-col gap-2">
              <Link
                to={`/topic/${topic.slug}`}
                data-testid={boss ? undefined : 'start-topic'}
                className="btn-quiet btn-block"
                style={{ color: boss ? 'var(--color-gold-deep)' : p.deep, ['--b-sh' as string]: 'var(--color-shade-press)', ['--b-bd' as string]: 'var(--color-card)' }}
              >
                {status === 'completed' ? 'Review lesson' : status === 'in_progress' ? 'Continue lesson' : boss ? 'Read the brief' : 'Start lesson'}
              </Link>
              <Link
                to={boss ? `/boss/${topic.slug}` : `/quiz/${topic.slug}`}
                data-testid={boss ? undefined : 'quiz-topic'}
                className="btn-quiet btn-block"
                style={{ color: boss ? 'var(--color-gold-deep)' : p.deep, ['--b-sh' as string]: 'var(--color-shade-press)', ['--b-bd' as string]: 'var(--color-card)' }}
              >
                {boss ? 'Fight the boss' : answered === topic.questions.length ? 'View quiz results' : answered ? 'Resume quiz' : 'Straight to the quiz'}
              </Link>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </li>
  )
}

const ONBOARD_KEY = 'sdq-onboarded'

function Onboarding({ chapters }: { chapters: boolean }) {
  const [open, setOpen] = useState(() => {
    try {
      return !localStorage.getItem(ONBOARD_KEY)
    } catch {
      return false
    }
  })
  // Returning players (progress on this device or synced from their account) already know the rules
  const returning = useGameStore((s) => Object.values(s.topicProgress).some((t) => t?.completed || (t?.attempts ?? 0) > 0) || Object.keys(s.lessonProgress).length > 0)
  if (!open || returning) return null
  const close = () => {
    try {
      localStorage.setItem(ONBOARD_KEY, '1')
    } catch {
      /* private mode */
    }
    setOpen(false)
  }
  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl bg-sky-wash px-4 py-1" data-testid="onboarding">
      <details className="min-w-0 flex-1">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-extrabold text-teal">How lessons and quizzes work</summary>
        <ul className="mb-3 grid gap-3 text-[0.9375rem] sm:grid-cols-2">
          {[
            ['Lessons', 'Try a fix, compare outcomes or go straight to the quiz. Experiments cost no hearts.', 'var(--color-hero)'],
            ['Hearts', 'Each quiz starts with 3 hearts. You lose one per miss and can keep playing at zero.', 'var(--color-heart)'],
            ['Review', 'Finish a lesson or answer a quiz question to add flashcards. Missed questions return the next day.', 'var(--color-gem)'],
            chapters ? ['Chapters', 'Pass each quiz in a chapter to complete it. Stop there or keep going. Your progress is saved.', 'var(--color-gold)'] : ['Bosses', `Try any of ${arenaTopics.length} design problems in System Design. Each stage gets its own score.`, 'var(--color-gold)'],
          ].map(([h, b, c]) => (
            <li key={h} className="flex gap-3 rounded-2xl bg-paper-2 p-3">
              <span aria-hidden className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: c }} />
              <span><span className="font-extrabold text-chalk">{h}.</span> <span className="text-dim">{b}</span></span>
            </li>
          ))}
        </ul>
      </details>
      <button type="button" className="btn-text shrink-0 text-sm text-dim" onClick={close}>Dismiss</button>
    </div>
  )
}

function Curriculum({ chapters, statusMap, needle, fund, areas }: { statusMap: Map<number, Status>; needle: string; fund?: boolean; chapters: Chapter[]; areas: typeof fundamentalRegions }) {
  const { search } = useLocation()
  const groups = chapters.length ? chapters.map((c) => ({ ...areas[0]!, name: c.title, subtitle: `Chapter ${c.number}` })) : fund ? areas : [...learningRegions, ...regions.filter((r) => r.id === 'boss-arena')]
  const matches = groups.map((r, i) => {
    const all = chapters[i]?.topics ?? orderedTopicsInRegion(r.id)
    const chapterMatch = chapters[i] && (r.name.toLowerCase().includes(needle) || r.subtitle.toLowerCase() === needle)
    return { r, all, topics: needle && !chapterMatch ? all.filter((t) =>
      [t.title, t.problem.title, t.problem.prompt, ...t.problem.before].some(text => text.toLowerCase().includes(needle))) : all }
  })
  const count = matches.reduce((sum, group) => sum + group.topics.length, 0)
  return (
    <section id="curriculum" aria-labelledby="curriculum-title">
      <h2 id="curriculum-title" aria-live="polite" className="font-display text-2xl text-chalk mb-3">
        {needle ? count ? `${count} result${count === 1 ? '' : 's'}` : 'No matching topics' : fund ? 'All topics' : 'All lessons and bosses'}
      </h2>
      {needle && !count && <p className="text-dim [overflow-wrap:anywhere]">No lesson or problem matches “{needle}”. Try a shorter phrase or clear the search.</p>}
      {/* A new search reveals every match, even if a previous result was folded. */}
      <div key={needle} className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {matches.map(({ r, all, topics }, i) => {
          if (!topics.length) return null
          const done = all.filter((t) => statusMap.get(t.id) === 'completed').length
          const p = regionPalette(r.id)
          return (
            <details key={chapters[i]?.id ?? r.id} open={!!needle} className="panel lesson-goals min-w-0 overflow-hidden">
              <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-white focus-visible:outline-white! focus-visible:-outline-offset-4!" style={{ background: p.deep }}>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight">{r.id === 'boss-arena' ? 'Boss fights' : r.name}</span>
                  <span className="block text-xs font-extrabold">{r.id === 'boss-arena' ? 'Practice track' : fund ? r.subtitle : `Unit ${i + 1}`}</span>
                </span>
                <span className="text-sm font-extrabold tabular-nums">{done}/{all.length}</span>
              </summary>
              <ol className="p-2">
                {topics.map((t) => {
                  const st = statusMap.get(t.id) ?? 'available'
                  const body = (
                    <>
                      <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold" style={{ background: p.soft, color: p.deep }}>
                        {chapters[i] ? all.indexOf(t) + 1 : STATION_N.get(t.id) ?? FUND_N.get(t.id) ?? (BOSS_N.has(t.id) ? `B${BOSS_N.get(t.id)}` : <IconStar size={14} color="currentColor" />)}
                      </span>
                      <span className="min-w-0 flex-1 text-chalk [overflow-wrap:anywhere]">{t.title}
                        <span className="block text-dim font-semibold">{t.problem.title}</span>
                      </span>
                      {st === 'available' ? (
                        <svg className="shrink-0 text-dim" width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      ) : <span className={`status-chip status-${st}`}>{STATUS_WORD[st]}</span>}
                    </>
                  )
                  return (
                    <li key={t.id}>
                      <Link to={`/topic/${t.slug}`} state={{ mapSearch: search }} className="flex min-h-11 items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-bold hover:bg-paper-3">
                        {body}
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </details>
          )
        })}
      </div>
    </section>
  )
}

/** Fixed-position popover anchored to a map node: kept inside the viewport, flipped above the node when there is no room below. */
function usePopoverPosition(open: boolean, anchor: React.RefObject<HTMLElement | null>, pop: React.RefObject<HTMLElement | null>) {
  const [pos, setPos] = useState({ left: 0, top: 0, arrow: 0, attached: true, placement: 'below' as 'below' | 'above', ready: false })
  useLayoutEffect(() => {
    if (!open) return
    const GAP = 16, MARGIN = 8
    const place = () => {
      const a = anchor.current, el = pop.current
      if (!a || !el) return
      const r = a.getBoundingClientRect()
      const vw = document.documentElement.clientWidth, vh = window.innerHeight
      const w = el.offsetWidth, h = el.offsetHeight
      const cx = r.left + r.width / 2
      const left = Math.min(Math.max(cx - w / 2, MARGIN), Math.max(MARGIN, vw - w - MARGIN))
      const below = vh - r.bottom >= GAP + h + MARGIN || vh - r.bottom > r.top
      const desired = below ? r.bottom + GAP : r.top - GAP - h
      const top = Math.max(MARGIN, Math.min(desired, vh - h - MARGIN))
      const arrow = Math.min(Math.max(cx - left, 18), w - 18)
      setPos({ left, top, arrow, attached: desired === top, placement: below ? 'below' : 'above', ready: true })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place) }
  }, [open, anchor, pop])
  return pos
}
