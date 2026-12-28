import { lazy, Suspense, useEffect, useState } from 'react'
import { authEnabled } from '../lib/auth/clerk'

const AccountControls = lazy(() => import('./AccountControls').catch(() => ({ default: SignInUnavailable })))

export function SignInUnavailable() {
  return <button type="button" className="btn-quiet btn-signin" title="Sign-in unavailable. Reload to try again."
    onClick={() => window.location.reload()}>Reload</button>
}

// Only a loading hint. Clerk still verifies the session before enabling account access or sync.
function returning() {
  try {
    return /(?:^|;\s*)__(?:session|client_uat)(?:_[^=;]+)?=(?!0(?:;|$))[^;]+/.test(document.cookie) ||
      /[?&#]__clerk/.test(location.href)
  } catch {
    // Cookie access may be blocked in embedded browsers.
    return false
  }
}

export function AccountButton() {
  return authEnabled ? <OptionalAccount /> : null
}

function OptionalAccount() {
  const [mode, setMode] = useState(() => returning() ? 'resume' : 'guest')
  useEffect(() => {
    if (mode !== 'guest') return
    const resume = () => { if (returning()) setMode('resume') }
    window.addEventListener('focus', resume)
    return () => window.removeEventListener('focus', resume)
  }, [mode])

  if (mode === 'guest') return (
    <button type="button" className="btn-cta btn-signin" data-testid="sign-in" onClick={() => setMode('open')}>Sign in</button>
  )
  return (
    <Suspense fallback={<span className="account-skeleton" role="status" aria-label="Loading sign-in" />}>
      <AccountControls open={mode === 'open'} />
    </Suspense>
  )
}
