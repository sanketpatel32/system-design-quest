import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useMatch, useNavigationType, useParams, useSearchParams } from 'react-router-dom'
import { useLesson } from './components/useLesson'
import { allTopics } from './content/catalog'
import { Layout } from './components/Layout'
import { useGameStore } from './stores/gameStore'
import { SectionsPage } from './pages/SectionsPage'
import { isSectionId } from './content/sections'
import { Mascot } from './components/art/Mascot'

const WorldMap = lazy(() => import('./components/WorldMap').then(m => ({ default: m.WorldMap })))
const BossPage = lazy(() => import('./pages/BossPage').then(m => ({ default: m.BossPage })))
const InterviewPage = lazy(() => import('./pages/InterviewPage').then(m => ({ default: m.InterviewPage })))
const loadTopicPage = () => import('./pages/TopicPage')
const TopicPage = lazy(() => loadTopicPage().then(m => ({ default: m.TopicPage })))
const FindPage = lazy(() => import('./pages/FindPage').then(m => ({ default: m.FindPage })))
const SetPage = lazy(() => import('./pages/SetPage').then(m => ({ default: m.SetPage })))
const loadQuizPage = () => import('./pages/QuizPage')
const QuizPage = lazy(() => loadQuizPage().then(m => ({ default: m.QuizPage })))
const PlayPage = lazy(() => import('./pages/PlayPage').then(m => ({ default: m.PlayPage })))
const RevisionPage = lazy(() => import('./pages/RevisionPage').then(m => ({ default: m.RevisionPage })))
const CheatSheetPage = lazy(() => import('./pages/CheatSheetPage').then(m => ({ default: m.CheatSheetPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })))

/** A stale or unavailable page bundle should never strand the learner on a blank screen. */
class PageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section role="alert" className="panel p-6 text-center">
        <h1 className="text-2xl">This page couldn’t open</h1>
        <p className="mt-2 text-dim">Check your connection and refresh to get the latest version.</p>
        <button className="btn-cta mt-4" type="button" onClick={() => window.location.reload()}>Refresh page</button>
      </section>
    )
  }
}

function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <Mascot mood="sad" size={140} className="mx-auto" />
      <h1 className="font-display text-4xl text-chalk mt-1">This page is not on the map</h1>
      <p className="mt-2 text-sm font-extrabold text-[var(--color-fault)]">Page not found</p>
      <p className="font-bold text-dim mt-2">The link may be old or mistyped. Every topic is reachable from the map.</p>
      <Link to="/" className="btn-cta mt-5">Back to the map</Link>
    </div>
  )
}

/** A new page starts at the top (Back keeps the browser's restored position). Runs before the map's own scroll-to-node effect. */
function ScrollToTop({ waiting }: { waiting: boolean }) {
  const { pathname, search, key, hash, state } = useLocation()
  const nav = useNavigationType()
  const previousPath = useRef(pathname)
  const previousStep = useRef<string>(undefined)
  useLayoutEffect(() => {
    if (waiting) return
    const from = previousPath.current
    const step = previousStep.current
    previousPath.current = pathname
    previousStep.current = state?.finderStep?.toString()
    if (pathname === '/sets' && from.startsWith('/sets/')) {
      const row = document.querySelector<HTMLAnchorElement>(`a[data-set="${CSS.escape(from.slice('/sets/'.length))}"]`)
      if (row) {
        row.scrollIntoView({ block: 'center' })
        row.focus({ preventScroll: true })
        return
      }
    }
    if (pathname === '/cheat-sheet' && from.startsWith('/topic/')) {
      const row = document.querySelector<HTMLAnchorElement>(`a[data-sheet-topic="${CSS.escape(from.slice('/topic/'.length))}"]`)
      if (row) {
        row.scrollIntoView({ block: 'center' })
        row.focus({ preventScroll: true })
        return
      }
    }
    if (pathname === '/find' && step && from.startsWith('/topic/') && !(nav === 'PUSH' && state?.focusSearch)) {
      const slug = from.slice('/topic/'.length)
      const target = `a[data-finder-result="${CSS.escape(slug)}"][data-step="${CSS.escape(step)}"]`
      const row = document.querySelector<HTMLAnchorElement>(target)
      if (row) {
        row.scrollIntoView({ block: 'center' })
        row.focus({ preventScroll: true })
        return
      }
    }
    if (pathname.startsWith('/s/') && from.startsWith('/topic/')) {
      const row = document.querySelector<HTMLAnchorElement>(`#curriculum a[href="${CSS.escape(from)}"]`)
      if (row) {
        const group = row.closest('details')
        if (group) group.open = true
        row.scrollIntoView({ block: 'center' })
        row.focus({ preventScroll: true })
        return
      }
    }
    const card = hash ? document.getElementById(hash.slice(1)) : null
    if (card instanceof HTMLDetailsElement && card.classList.contains('deep-card')) {
      card.setAttribute('open', '')
      card.scrollIntoView({ block: 'start' })
      card.querySelector('summary')?.focus({ preventScroll: true })
      return
    }
    if (nav === 'POP') return
    // Starting a mock writes a session ID into the URL. Its notes can already have focus
    // by the time the router commits that update.
    if (nav === 'REPLACE' && from === pathname && pathname === '/interview' &&
        document.activeElement?.closest('main input, main textarea, main select, [data-calculation]')) return
    // Switching a filter in place should keep the control in view.
    if (nav === 'REPLACE' && (pathname === '/' || pathname === '/find' || pathname === '/sets' || pathname.startsWith('/sets/') || pathname === '/revision' || pathname === '/cheat-sheet' ||
      pathname.startsWith('/topic/') || pathname.startsWith('/s/'))) return
    window.scrollTo(0, 0)
    if (pathname === '/find' && state?.focusSearch) {
      document.getElementById('find-phrase')?.focus({ preventScroll: true })
      return
    }
    const heading = document.querySelector<HTMLElement>('main h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [pathname, search, nav, key, hash, waiting, state])
  return null
}

/** /s/:section, one map per section */
function SectionMap() {
  const { section } = useParams()
  const [params] = useSearchParams()
  if (!isSectionId(section)) return <NotFound />
  return <WorldMap key={`${section}-${params.get('chapter') ?? ''}`} sectionId={section} />
}

/** Old links (/?track=fundamentals) still work: they open the first Fundamentals section */
function Home() {
  const [params] = useSearchParams()
  if (params.get('track') === 'fundamentals') return <Navigate to="/s/frontend" replace />
  return <SectionsPage />
}

function AppRoutes() {
  const { pathname } = useLocation()
  const route = useMatch('/:area/:slug')?.params
  const entry = route?.area && ['topic', 'quiz', 'boss'].includes(route.area)
    ? allTopics.find(t => t.slug === route.slug) : undefined
  const { topic, notice } = useLesson(entry)
  // Fetch the route code alongside the lesson JSON. PageBoundary handles import failures on render.
  useEffect(() => {
    if (!entry) return
    if (route?.area === 'topic') void loadTopicPage().catch(() => {})
    if (route?.area === 'quiz') void loadQuizPage().catch(() => {})
  }, [entry, route?.area])
  const hydrate = useGameStore((s) => s.hydrate)
  const hydrated = useGameStore((s) => s.hydrated)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  if (!hydrated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8 font-extrabold text-dim" role="status">
        <Mascot size={110} className="anim-bob" />
        Loading your progress…
      </div>
    )
  }

  return (
    <Suspense fallback={<p role="status" className="py-12 text-center font-bold text-dim">Opening page…</p>}>
      <ScrollToTop waiting={!!notice} />
      <PageBoundary key={pathname}>
        {notice ?? <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/find" element={<FindPage />} />
          <Route path="/sets/:slug?" element={<SetPage />} />
          <Route path="/s/:section" element={<SectionMap />} />
          <Route path="/topic/:slug" element={<TopicPage topic={topic} />} />
          <Route path="/quiz/:slug" element={<QuizPage topic={topic} />} />
          <Route path="/boss/:slug" element={<BossPage topic={topic} />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/interview" element={<InterviewPage />} />
          <Route path="/revision" element={<RevisionPage />} />
          <Route path="/cheat-sheet" element={<CheatSheetPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>}
      </PageBoundary>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <AppRoutes />
      </Layout>
    </BrowserRouter>
  )
}
