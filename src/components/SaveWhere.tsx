import { useSyncStatus } from '../lib/sync/syncStatus'
import { authEnabled } from '../lib/auth/clerk'

const GUEST = { eyebrow: 'Saved in this browser', text: "You’re playing as a guest. Your progress is saved in this browser. Sign in to save it to your account and pick up on any device, or keep a backup before clearing site data." }
const LOCAL_ONLY = { eyebrow: 'Stored only in this browser', text: "Your progress is saved in this browser. Nothing is sent to a server, so keep a backup before clearing site data or switching browsers." }
const SYNCING = { eyebrow: 'Syncing progress', text: 'Your progress is saved on this device. We’re syncing it with your account.' }
const SYNC_ISSUE = { eyebrow: 'Check your backup', text: 'Your latest progress may only be on this device. Keep a backup before switching browsers.' }
const SIGNED_IN = { eyebrow: 'Saved to your account', text: 'Your progress is saved on this device and synced to your account, so it follows you when you sign in elsewhere. Backups still work if you want a copy.' }

/** Where progress is saved, worded for guests, signed-in players, and builds without sign-in */
export function SaveWhere({ children }: { children: (c: typeof GUEST) => React.ReactNode }) {
  const status = useSyncStatus(s => s.status)
  const copy = !authEnabled ? LOCAL_ONLY : status === 'idle' ? GUEST : status === 'saved' ? SIGNED_IN :
    status === 'loading' || status === 'saving' ? SYNCING : SYNC_ISSUE
  return <>{children(copy)}</>
}
