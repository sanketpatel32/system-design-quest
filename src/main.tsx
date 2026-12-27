import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import { Mascot } from './components/art/Mascot'
import { initCatalog } from './content/catalog'
import { authEnabled, CLERK_KEY } from './lib/auth/clerk'

// Clerk's modal in our look. Clerk derives its shades from real colour values, so these mirror
// --color-hero-deep, --color-chalk and --color-hero-shadow in index.css (the button fill that carries white text)
const appearance = {
  variables: { colorPrimary: '#2f7d00', colorText: '#29303d', fontFamily: 'Nunito, system-ui, sans-serif', borderRadius: '14px' },
  elements: { formButtonPrimary: { fontWeight: 900, fontSize: '1rem', textTransform: 'none' as const, letterSpacing: '0', boxShadow: '0 4px 0 #1f5600' } },
}

const root = createRoot(document.getElementById('root')!)
root.render(
  <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8 font-extrabold text-dim" role="status">
    <Mascot size={110} />
    Loading lessons…
  </div>,
)

async function start() {
  const response = await fetch(document.querySelector<HTMLLinkElement>('#lesson-index')!.href)
  if (!response.ok) throw new Error(`Lesson catalog returned HTTP ${response.status}`)
  initCatalog(await response.json())
  const { default: App } = await import('./App')
  root.render(
    <StrictMode>
      {authEnabled ? (
        <ClerkProvider publishableKey={CLERK_KEY} appearance={appearance} afterSignOutUrl="/">
          <App />
        </ClerkProvider>
      ) : (
        <App />
      )}
    </StrictMode>,
  )
}

void start().catch((error) => {
  console.error('Unable to load the app', error)
  root.render(
    <main className="mx-auto max-w-lg px-4 py-12 text-center">
      <Mascot mood="sad" size={110} className="mx-auto" />
      <h1 role="alert" className="font-display text-3xl">We couldn’t load your lessons</h1>
      <p className="mt-2 font-bold text-dim">Check your connection and try again.</p>
      <button type="button" className="btn-cta mt-5" onClick={() => window.location.reload()}>Try again</button>
    </main>,
  )
})
