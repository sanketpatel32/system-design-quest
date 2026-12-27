import { useState } from 'react'

export function UpgradeRecord() {
  const [checked, verify] = useState(false)
  const [reset, replace] = useState(false)
  const [saved, finish] = useState(false)
  const restart = () => { verify(false); replace(false); finish(false) }
  return (
    <div className="card-demo" data-testid="upgrade-record">
      <p className="font-bold">A laptop starts a sign-in as a phone resets the password. See which record should survive.</p>
      <div className="my-3 grid gap-1.5">
        <button type="button" className="demo-choice" onClick={() => verify(true)} disabled={checked}>Verify record v1 on laptop</button>
        <button type="button" className="demo-choice" onClick={() => replace(true)} disabled={!checked || reset || saved}>Reset on phone first</button>
        <button type="button" className="demo-choice" onClick={() => finish(true)} disabled={!checked || saved}>Save laptop upgrade if still v1</button>
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">Stored · {reset ? 'v2 from phone' : saved ? 'v2 from laptop' : 'v1'}</p>
        <p className="mt-1">{saved ? reset ? 'Version changed. The laptop skips the write, so the new password stays in place.' :
          'Version matched. The laptop saved the new settings for the same password.' :
          reset ? 'The phone has saved a new password. The laptop still expects v1.' :
            checked ? 'The laptop verified the old record. Try saving now or reset on the phone first.' :
              'Both devices start with the same version. The laptop needs a successful check before writing.'}</p>
      </div>
      <button type="button" className="btn-text min-h-11 text-teal-shadow text-sm" onClick={restart}>Start both devices again</button>
    </div>
  )
}

function KeyArt({ available }: { available: boolean }) {
  return (
    <svg viewBox="0 0 56 36" width="56" height="36" aria-hidden className="shrink-0">
      <rect x="34" y="9" width="19" height="18" rx="3" fill="var(--color-rail)" stroke="var(--color-chalk)" strokeWidth="2" />
      {[13, 20].map(y => <rect x="45" y={y} width="4" height="4" key={y} fill="var(--color-chalk)" />)}
      <path d="M17 3H36Q40 3 40 7V29Q40 33 36 33H17A15 15 0 0 1 17 3Z" fill={available ? 'var(--color-teal-shadow)' : 'var(--color-dim)'} />
      <circle r="4" cx="13" cy="18" fill="var(--color-card)" />
      <circle r="6" cx="28" cy="18" fill={available ? 'var(--color-gold)' : 'var(--color-rail)'} />
    </svg>
  )
}

export function BackupKey() {
  const [registered, enrol] = useState(false)
  const [verified, confirm] = useState(false)
  const [reported, report] = useState(false)
  return (
    <div className="card-demo" data-testid="backup-key">
      <p className="font-bold">Rehearse a lost phone. Choose what Priya set up before the loss and what the spare key confirms today.</p>
      <div className="my-1 space-y-1">
        <label className="flex min-h-11 items-center gap-2 text-sm cursor-pointer font-bold">
          <input type="checkbox" checked={registered} className="size-5 shrink-0 accent-teal-shadow"
            onChange={e => { enrol(e.currentTarget.checked); report(false) }} />
          Spare key registered in advance
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm cursor-pointer font-bold">
          <input type="checkbox" checked={verified} className="size-5 shrink-0 accent-teal-shadow"
            onChange={e => { confirm(e.currentTarget.checked); report(false) }} />
          Local PIN check confirmed
        </label>
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <div className="flex items-center gap-2 mb-1">
          <KeyArt available={registered} />
          <strong>{!registered ? 'No matching key' : !verified ? 'User check needed' : 'Sign-in verified'}</strong>
        </div>
        {!registered ? 'A new key needs verified enrolment. A PIN alone cannot associate it with Priya.' :
          !verified ? 'A touch shows presence. The console requires local verification too.' :
            reported ? 'The missing phone is removed from this account. Its sessions are closed. The spare still works.' :
              'The spare meets the policy. Now remove the missing phone from this account.'}
      </div>
      <button type="button" disabled={!registered || !verified || reported} className="demo-choice mt-2 w-full"
        onClick={() => report(true)}>Remove lost phone and end its sessions</button>
      <p className="text-sm mt-2 text-dim">Simulation on the approved site. Assume the other sign-in checks pass. No device or PIN is needed.</p>
    </div>
  )
}
