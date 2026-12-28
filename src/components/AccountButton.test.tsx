import { StrictMode, type ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { AccountButton } from './AccountButton'

const clerk = vi.hoisted(() => ({ openSignIn: vi.fn(), signedIn: false, provider: vi.fn() }))
vi.mock('../lib/auth/clerk', () => ({ authEnabled: true, CLERK_KEY: 'test' }))
vi.mock('./CloudSync', () => ({ CloudSync: () => null, SyncIndicator: () => null }))
vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children, localization }: { children: ReactNode; localization: unknown }) => {
    clerk.provider(localization)
    return children
  },
  ClerkLoading: () => null,
  ClerkFailed: () => null,
  Show: ({ when, children }: { when: string; children: ReactNode }) =>
    (when === 'signed-in') === clerk.signedIn ? children : null,
  UserButton: () => <button>Account</button>,
  useClerk: () => clerk,
  useUser: () => ({ isLoaded: true, isSignedIn: clerk.signedIn }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  clerk.signedIn = false
  document.cookie = '__client_uat_test=; max-age=0'
})

it('opens a branded sign-in once on the first click and leaves guest visits alone', async () => {
  document.cookie = '__client_uat_test=0'
  render(<StrictMode><AccountButton /></StrictMode>)
  expect(clerk.provider).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await waitFor(() => expect(clerk.openSignIn).toHaveBeenCalledTimes(1))
  expect(clerk.provider).toHaveBeenCalledWith(expect.objectContaining({
    signIn: { start: expect.objectContaining({ title: 'Sign in to Learning Quest' }) },
  }))
})

it('restores an existing session without opening a modal', async () => {
  document.cookie = '__client_uat_test=100'
  clerk.signedIn = true
  render(<AccountButton />)
  expect(await screen.findByRole('button', { name: 'Account' })).toBeVisible()
  expect(clerk.openSignIn).not.toHaveBeenCalled()
})
