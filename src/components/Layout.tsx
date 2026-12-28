import { useEffect, useRef, useState } from 'react'
import { chaptersFor } from '../content/chapters'
import { isSectionId, rememberSection } from '../content/sections'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useGameStore, useLevel, useStreak } from '../stores/gameStore'
import { BADGE_LABELS } from '../lib/progression/badges'
import { IconBadge, IconFlame, IconGem, NavIcon } from './icons/HudIcons'
import { HelpShortcuts } from './HelpShortcuts'
import { SectionSwitcher } from './brand/SectionSwitcher'
import { useCurrentSection } from '../lib/ui/useCurrentSection'
import { pageTitle } from '../lib/ui/pageTitle'
import { useFitsRow } from '../lib/ui/useFitsRow'
import { AccountButton } from './AccountButton'
import { GoalToast } from './ui/GoalToast'
import { todayCount, usePractice } from '../lib/fun/practice'

const nav = [
  { to: '/', label: 'Learn', icon: 'map' },
  { to: '/find', label: 'Labs', icon: 'labs' },
  { to: '/revision', label: 'Review', icon: 'review' },
  { to: '/cheat-sheet', label: 'Cheat sheet', icon: 'cheat' },
  { to: '/interview', label: 'Interview', icon: 'interview' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
] as const

export function Layout({ children }: { children: React.ReactNode }) {
  const xp = useGameStore((s) => s.xp)
  const level = useLevel()
  const streak = useStreak()
  const practice = usePractice()
  const badges = useGameStore((s) => s.badges)
  const reducedMotion = useGameStore((s) => s.preferences.reducedMotion)
  const [hudOpen, setHudOpen] = useState(false)
  // Sparkle on the xp chip whenever xp goes up
  const prevXp = useRef(xp)
  const [sparkle, setSparkle] = useState(0)
  useEffect(() => {
    if (xp > prevXp.current) setSparkle((k) => k + 1)
    prevXp.current = xp
  }, [xp])
  const { pathname, search, key } = useLocation()
  const selection = new URLSearchParams(search)
  const mode = selection.get('mode')
  const activeTab = pathname === '/find' && mode !== 'experiments' ? '/'
    : nav.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`))?.to
      ?? (/^\/(s|topic|quiz|boss|play|sets)\b/.test(pathname) ? '/' : null)
  const inQuiz = pathname.startsWith('/quiz/') || pathname === '/play'
  const navigate = useNavigate()
  useEffect(() => {
    if (inQuiz) return
    const find = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey ||
          event.repeat || event.defaultPrevented || event.isComposing) return
      const element = event.target as HTMLElement
      if (element.isContentEditable || element.closest('input, textarea, select, dialog, [role="dialog"], [role="menu"]')) return
      event.preventDefault()
      if (pathname === '/find') document.getElementById('find-phrase')?.focus()
      else navigate('/find', { state: { focusSearch: true } })
    }
    window.addEventListener('keydown', find)
    return () => window.removeEventListener('keydown', find)
  }, [inQuiz, navigate, pathname])
  const currentSection = useCurrentSection()
  const selectedId = selection.get('chapter')
  const chapter = currentSection && chaptersFor(currentSection).find((c) => c.id === selectedId)
  const tabPath = (to: string) => {
    if (to === '/find') {
      const course = currentSection ?? (/^\/(find|sets)\b/.test(pathname) ? selection.get('s') : null)
      return isSectionId(course ?? undefined) ? `/find?s=${course}&mode=experiments` : '/find?mode=experiments'
    }
    if (to !== '/revision' && to !== '/cheat-sheet') return to
    const params = new URLSearchParams({ s: currentSection ?? 'all' })
    if (chapter) params.set('chapter', chapter.id)
    if (to === '/revision' && pathname === to && mode === 'missed') params.set('mode', 'missed')
    return `${to}?${params}`
  }
  // Tab title names the page and the section: "Quiz: TLS handshake · Networking · Learning Quest"
  const title = pageTitle(pathname, currentSection, mode)
  useEffect(() => {
    if (currentSection) rememberSection(currentSection)
    document.title = title
  }, [currentSection, title])
  // The XP popover closes on Escape or a click outside it
  const hudRef = useRef<HTMLDivElement>(null)
  const streakRef = useRef<HTMLSpanElement>(null)
  const streakFits = useFitsRow(hudRef, streakRef)
  useEffect(() => {
    if (!hudOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setHudOpen(false) }
    const onDown = (e: PointerEvent) => { if (!hudRef.current?.contains(e.target as Node)) setHudOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      setHudOpen(false)
    }
  }, [hudOpen, key])

  // The in-app setting applies the same rules as the OS-level prefers-reduced-motion
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion)
  }, [reducedMotion])

  return (
    <div className="min-h-full flex flex-col lg:pl-[15.5rem]">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-card focus:p-3 focus:font-extrabold focus:text-teal"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          document.getElementById('content')?.focus({ preventScroll: true })
          window.scrollTo(0, 0)
        }}>Skip to content</a>
      <aside className="sidebar hidden overflow-y-auto overscroll-contain lg:flex">
        <div className="flex"><SectionSwitcher variant="sidebar" /></div>
        <nav className="mt-4 flex flex-col gap-1.5" aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={tabPath(item.to)}
              aria-current={item.to === activeTab ? 'page' : undefined}
              className={`nav-link ${activeTab === item.to ? 'nav-link-active' : ''}`}
            >
              <NavIcon name={item.icon} size={30} />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <header className={`shell-header sticky top-0 z-50 short:static ${inQuiz ? 'max-lg:hidden' : ''}`} data-testid="app-header">
        <div className="max-w-[73.75rem] 2xl:max-w-[80rem] mx-auto px-3 max-[399px]:px-2 sm:px-4 py-2 flex items-center justify-between gap-3 max-[399px]:gap-1.5">
          <div className="flex shrink-0 items-center sm:gap-4 lg:flex-1">
            <div className="flex shrink-0 lg:hidden"><SectionSwitcher variant="header" /></div>
            {pathname === '/find' ? (
              <div className="hidden lg:block"><Link to="/" className="btn-text text-teal">Back to learning</Link></div>
            ) : !inQuiz && (
              <Link to="/find" className="problem-search" aria-label="Find a problem" aria-keyshortcuts="Control+k Meta+k">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                  <circle cx="10" cy="10" r="7" /><path d="M15.5 15.5 21 21" />
                </svg>
                <span className="hidden lg:inline">Find a problem</span>
                <kbd aria-hidden className="hidden xl:inline-flex kbd ms-auto text-xs">Ctrl K</kbd>
              </Link>
            )}
          </div>
          <div ref={hudRef} className="relative flex min-w-0 items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              className="flex min-h-[44px] items-center gap-1"
              aria-expanded={hudOpen}
              aria-controls="hud-explainer"
              aria-label={`Level ${level}, ${xp} XP, ${streak}-day streak${badges.length ? `, ${badges.length} badges` : ''}. Show details`}
              onClick={() => setHudOpen((v) => !v)}
            >
              <span ref={streakRef} className={`hud-chip hud-streak text-flame-ink ${streakFits ? '' : 'hidden'}`} data-testid="hud-streak" title={`${streak}-day streak`}>
                <IconFlame lit={streak > 0} />
                <span className="tabular-nums">{streak}</span>
              </span>
              <span className="hud-chip text-teal" title={`Level ${level} · ${xp % 500} of 500 XP to the next level`}>
                <span className="relative inline-flex">
                  <IconGem />
                  {sparkle > 0 && (
                    <span key={sparkle} className="xp-sparkle" aria-hidden>
                      <i /><i /><i />
                    </span>
                  )}
                </span>
                <span className="tabular-nums">{xp}<span className="hidden sm:inline"> XP</span></span>
              </span>
              {badges.length > 0 && (
                <span className="hud-chip text-gold-deep inline-flex max-[479px]:hidden" title={`${badges.length} badge${badges.length === 1 ? "" : "s"} earned`}>
                  <IconBadge />
                  <span className="tabular-nums">{badges.length}</span>
                </span>
              )}
            </button>
            {hudOpen && (
              <div id="hud-explainer" className="panel anim-pop absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain p-4 text-[0.9375rem] z-50 space-y-3">
                <div>
                  <div className="flex justify-between font-extrabold"><span>Level {level}</span><span className="text-dim tabular-nums">{xp % 500}/500</span></div>
                  <div className="xp-track mt-1.5">
                    <div className="xp-fill" style={{ ['--fill' as string]: `${((xp % 500) / 500) * 100}%` }} role="progressbar" aria-label="XP to next level" aria-valuenow={xp % 500} aria-valuemin={0} aria-valuemax={500} />
                  </div>
                </div>
                <p className="text-dim">XP comes from clearing quizzes and boss fights. Every 500 XP is a level.</p>
                <p><span className="font-extrabold">{streak}-day streak.</span> <span className="text-dim">Answer a quiz question, play a round or review a card each day to keep it going.</span></p>
                <p data-testid="hud-goal"><span className="font-extrabold tabular-nums">{todayCount(practice)} answered today.</span> <span className="text-dim">{practice.goal ? `Daily goal of ${practice.goal}. Change it in Settings.` : 'No daily goal set.'}</span></p>
                {badges.length > 0 && (
                  <p><span className="font-extrabold">Badges:</span> <span className="text-dim">{badges.map((b) => BADGE_LABELS[b as keyof typeof BADGE_LABELS] ?? b).join(', ')}</span></p>
                )}
              </div>
            )}
            <button
              type="button"
              className="hud-chip text-dim min-w-[44px] justify-center hidden sm:inline-flex"
              data-testid="help-shortcuts-trigger"
              aria-label="Keyboard shortcuts"
              onClick={() => document.dispatchEvent(new CustomEvent('sdq-toggle-help'))}
            >
              ?
            </button>
            <AccountButton />
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className={`focus:outline-none flex-1 w-full max-w-[73.75rem] 2xl:max-w-[80rem] mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] ${inQuiz ? 'pt-3 sm:pt-6 short:pt-1 lg:pt-6' : 'pt-6'} pb-[calc(7rem+env(safe-area-inset-bottom))] short:pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-10`}>{children}</main>
      <GoalToast />
      <nav className={`tabbar lg:hidden ${inQuiz ? 'hidden' : ''}`} aria-label="Main">
        {nav.map((item) => (
          <Link key={item.to} to={tabPath(item.to)} aria-current={item.to === activeTab ? 'page' : undefined} className={`tab ${activeTab === item.to ? 'tab-active' : ''}`}>
            <span className="tab-icon"><NavIcon name={item.icon} size={24} /></span>
            <span className="px-1 short:sr-only">{item.label === 'Cheat sheet' ? 'Sheet' : item.label}</span>
          </Link>
        ))}
      </nav>
      <HelpShortcuts />
    </div>
  )
}
