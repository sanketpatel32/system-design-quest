import { useEffect, useRef } from 'react'
import { ClerkFailed, ClerkLoading, ClerkProvider, Show, UserButton, useClerk, useUser } from '@clerk/react'
import { CLERK_KEY } from '../lib/auth/clerk'
import { SignInUnavailable } from './AccountButton'
import { displayNameFor } from '../lib/auth/displayName'
import { CloudSync, SyncIndicator } from './CloudSync'

// Clerk's modal in our look. Clerk derives its shades from real colour values, so these mirror
// --color-hero-deep, --color-chalk and --color-hero-shadow in index.css (the button fill that carries white text)
const appearance = {
  variables: { colorPrimary: '#2f7d00', colorText: '#29303d', fontFamily: 'Nunito, system-ui, sans-serif', borderRadius: '14px' },
  elements: { formButtonPrimary: { fontWeight: 900, fontSize: '1rem', textTransform: 'none' as const, letterSpacing: '0', boxShadow: '0 4px 0 #1f5600' } },
}

const localization = {
  signIn: { start: {
    title: 'Sign in to Learning Quest', titleCombined: 'Sign in to Learning Quest',
    subtitle: 'Save your progress and continue on any device.', subtitleCombined: 'Save your progress and continue on any device.',
  } },
  signUp: { start: { title: 'Join Learning Quest', titleCombined: 'Join Learning Quest' } },
}

export default function AccountControls({ open }: { open: boolean }) {
  return (
    <ClerkProvider publishableKey={CLERK_KEY} appearance={appearance} localization={localization} afterSignOutUrl="/">
      <ClerkLoading>
        <span className="account-skeleton" role="status" aria-label="Loading sign-in" data-testid="account-loading" />
      </ClerkLoading>
      <ClerkFailed><SignInUnavailable /></ClerkFailed>
      <Account open={open} />
    </ClerkProvider>
  )
}

function Account({ open }: { open: boolean }) {
  const clerk = useClerk()
  const { isLoaded, isSignedIn } = useUser()
  const requested = useRef(open)
  useEffect(() => {
    if (!requested.current || !isLoaded) return
    requested.current = false
    if (!isSignedIn) clerk.openSignIn()
  }, [clerk, isLoaded, isSignedIn])
  return (
    <>
      <Show when="signed-out">
        <button type="button" className="btn-cta btn-signin" data-testid="sign-in" onClick={() => clerk.openSignIn()}>Sign in</button>
      </Show>
      <CloudSync />
      <Show when="signed-in">
        <SyncIndicator />
        <SignedInUser />
      </Show>
    </>
  )
}

function SignedInUser() {
  const { user } = useUser()
  const name = displayNameFor(user)
  return (
    <span className="account-chip">
      {name && (
        <span data-testid="display-name" className="hidden md:inline max-w-[10rem] truncate pl-2 text-sm font-extrabold text-chalk" title={name}>
          {name}
        </span>
      )}
      <span className="grid h-10 w-10 place-items-center">
        <UserButton appearance={{ elements: { avatarBox: { width: 36, height: 36 } } }} />
      </span>
    </span>
  )
}
