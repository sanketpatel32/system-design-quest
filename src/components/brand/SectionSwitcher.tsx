import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SECTIONS, SECTION_BRAND, questName, sectionOfTopic, sectionPalette, sectionPath, sectionTopics, isSectionId, pageSection, type SectionId } from '../../content/sections'
import { allTopics } from '../../content/catalog'
import { useGameStore } from '../../stores/gameStore'
import { RegionMotif } from '../map/RegionMotif'
import { LogoMark } from './Logo'

const LANDMARK: Partial<Record<SectionId, string>> = { 'system-design': 'r1-foundations' }

/** Which section the current page belongs to, if any */
export function useCurrentSection(): SectionId | null {
  const { pathname, search } = useLocation()
  if (pathname === '/play') {
    const id = new URLSearchParams(search).get('s') ?? undefined
    return isSectionId(id) ? id : null
  }
  if (pathname === '/cheat-sheet') return pageSection(search)
  if (pathname === '/revision') return new URLSearchParams(search).get('s') === 'all' ? null : pageSection(search)
  const m = /^\/(s|topic|quiz|boss)\/([^/]+)/.exec(pathname)
  if (!m) return null
  if (m[1] === 's') return isSectionId(m[2]) ? m[2] : null
  const slug = m[2]!
  const t = allTopics.find((x) => x.slug === slug)
  return t ? sectionOfTopic(t.id) : null
}

/** Two-tone wordmark that follows the section: "frontend" + green "quest". Swaps with a short pop (off under reduced motion). */
function Wordmark({ word, sidebar }: { word: string | null; sidebar: boolean }) {
  const mark = (
    <span
      key={word ?? 'all'}
      data-testid="wordmark"
      className={`wordmark-swap font-display leading-none tracking-[-0.01em] whitespace-nowrap ${sidebar ? 'wordmark-fitted' : 'text-[1.2rem] max-[399px]:text-[0.95rem] sm:text-2xl'}`}
      style={sidebar ? ({ '--wm-chars': word ? word.length + 5 : 12 } as React.CSSProperties) : undefined}
    >
      <span className="text-chalk">{word ?? 'All '}</span><span className="text-wordmark">{word ? 'quest' : 'sections'}</span>
    </span>
  )
  // Sidebar: the word is sized to the space left beside the logo and chevron, so "databasequest" never spills out
  return sidebar ? <span className="wordmark-box">{mark}</span> : mark
}

type Pos = { left: number; top: number; width: number; sheet: boolean }

/**
 * The logo is also the section switcher: click (or Enter/Space) opens a menu of every section with its
 * landmark and progress. Rendered in a portal so no map layer can paint over it; a full-width sheet on phones.
 */
export function SectionSwitcher({ variant }: { variant: 'sidebar' | 'header' }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<Pos | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const current = useCurrentSection()
  const topicProgress = useGameStore((s) => s.topicProgress)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  // On Review and the Cheat Sheet, switching keeps you on that page for the new section
  const pageMode = pathname === '/revision' || pathname === '/cheat-sheet' ? pathname : null
  const mode = pageMode === '/revision' && new URLSearchParams(search).get('mode') === 'missed' ? '&mode=missed' : ''
  const hrefFor = (id: SectionId) => (pageMode ? `${pageMode}?s=${id}${mode}` : sectionPath(id))
  const allHref = pageMode ? `${pageMode}?s=all${mode}` : '/'
  const allCurrent = !current

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) btnRef.current?.focus()
  }, [])

  // Close when the route changes (a section was picked)
  useEffect(() => { setOpen(false) }, [pathname, search])

  const place = useCallback(() => {
    const b = btnRef.current
    if (!b) return
    const r = b.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    if (vw < 640) {
      const header = document.querySelector('.shell-header')
      const top = header ? header.getBoundingClientRect().bottom : r.bottom + 6
      setPos({ left: 0, top, width: vw, sheet: true })
    } else {
      const width = Math.min(360, vw - 16)
      setPos({ left: Math.max(8, Math.min(r.left, vw - width - 8)), top: r.bottom + 8, width, sheet: false })
    }
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
    }
  }, [open, place])

  const visible = open && !!pos
  // Focus the current section (or the first item) when the menu opens
  useEffect(() => {
    if (!visible) return
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
    if (!items?.length) return
    const cur = menuRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
    ;(cur ?? items[0]!).focus()
  }, [visible])

  // Click or tap outside closes
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return
      close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, close])

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const i = items.indexOf(document.activeElement as HTMLElement)
    const go = (n: number) => { e.preventDefault(); items[(n + items.length) % items.length]?.focus() }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(items.length - 1)
    else if (e.key === 'Escape') { e.preventDefault(); close(true) }
    else if (e.key === 'Tab') close(false)
    else if (e.key === ' ' && i >= 0) { e.preventDefault(); items[i]!.click() }
  }

  const onBtnKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true) }
  }

  const sidebar = variant === 'sidebar'
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`switcher-btn ${sidebar ? 'switcher-btn-sidebar' : 'min-h-[44px] px-1.5 py-1 max-[399px]:px-1 max-[399px]:gap-1'}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${current ? SECTION_BRAND[current].word + 'quest' : 'All sections'}: switch section`}
        data-testid={`section-switcher-${variant}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onBtnKey}
      >
        <span className={sidebar ? 'flex min-w-0 flex-1 items-center gap-2' : 'inline-flex items-center gap-2 max-[399px]:gap-1.5'}>
          <LogoMark size={sidebar ? 38 : 34} className={sidebar ? '' : 'max-[399px]:h-[30px] max-[399px]:w-[30px]'} />
          <Wordmark word={current ? SECTION_BRAND[current].word : null} sidebar={sidebar} />
        </span>
        <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className={`switcher-chevron shrink-0 ${open ? 'switcher-chevron-open' : ''}`}>
          <path d="M3 5.2 7 9.2l4-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && pos && createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Sections"
          data-testid="section-switcher-menu"
          data-sheet={pos.sheet ? 'true' : undefined}
          className={`switcher-menu ${pos.sheet ? 'switcher-sheet' : ''}`}
          style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: `min(560px, calc(100dvh - ${pos.top + 10}px))` }}
          onKeyDown={onMenuKey}
        >
          <p className="px-3 pb-1 pt-1 text-xs font-extrabold text-dim" aria-hidden>{pageMode === '/revision' ? 'Review a section' : pageMode === '/cheat-sheet' ? 'Cheat sheet for' : 'Switch section'}</p>
          <ul className="flex flex-col gap-1" role="none">
            {SECTIONS.map((s) => {
              const topics = sectionTopics(s.id)
              const done = topics.filter((t) => topicProgress[t.id]?.completed).length
              const pct = topics.length ? Math.round((done / topics.length) * 100) : 0
              const p = sectionPalette(s.id)
              const on = s.id === current
              return (
                <li key={s.id} role="none">
                  <Link
                    to={hrefFor(s.id)}
                    role="menuitem"
                    tabIndex={-1}
                    aria-current={on ? 'page' : undefined}
                    data-testid={`switcher-item-${s.id}`}
                    className="switcher-item"
                    style={on ? { background: p.soft, borderColor: p.bright, color: p.deep } : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: on ? 'var(--color-card)' : p.soft }} aria-hidden>
                      <RegionMotif regionId={LANDMARK[s.id] ?? s.regionIds[0]!} color={p.deep} size={22} />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight" data-testid={`switcher-name-${s.id}`}>{questName(s.id)}</span>
                    <span className="switcher-pct tabular-nums" style={{ color: p.deep, background: on ? 'var(--color-card)' : p.soft }} aria-label={`${pct}% cleared`}>{pct}%</span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="mt-1 border-t-2 border-[var(--color-rail)] pt-1" role="none">
            <Link
              to={allHref}
              role="menuitem"
              tabIndex={-1}
              aria-current={allCurrent ? 'page' : undefined}
              data-testid="switcher-item-all"
              className="switcher-item justify-center text-gem-deep"
              onClick={(e) => { e.preventDefault(); setOpen(false); navigate(allHref) }}
            >
              All sections
            </Link>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
