import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function InvoiceCheck() {
  const [role, assign] = useState(0)
  const [branch, change] = useState(0)
  return (
    <div className="card-demo" data-testid="invoice-check">
      <p className="font-bold">Asha works in North. Clerks can view their branch’s invoices. Billing officers can also print them.</p>
      <Choice label="Asha’s job" labels={['Clerk', 'Billing officer']} index={role} choose={assign} />
      <Choice label="Invoice branch" labels={['North', 'South']} index={branch} choose={change} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p>1 · Branch {branch ? 'does not match' : 'matches'}</p>
        <p>2 · View {branch ? 'denied' : 'allowed'}</p>
        <p className="font-extrabold">3 · Print {!branch && role ? 'allowed' : 'denied'}</p>
        <div className="my-2 rounded border-2 border-dashed border-rail p-2.5 text-center font-mono text-sm">
          {!branch && role ? 'Invoice 42 · North · ₹500' : 'No file created'}
        </div>
        {branch ? 'The invoice is outside Asha’s branch. Changing her job alone cannot make it available.' :
          role ? 'The branch and print permission both match.' : 'The invoice can appear on screen. Printing needs a separate permission.'}
      </div>
    </div>
  )
}

export function FolderAccess() {
  const [folder, move] = useState(0)
  const [member, join] = useState(true)
  const [frozen, freeze] = useState(false)
  const permitted = member && !folder && !frozen
  const links = [
    ['Priya', 'On the team', 'Outside the team', member],
    ['Accounts', 'Can edit Finance', 'No grant in Legal', !folder],
    ['File 42', 'Open for edits', 'Frozen', !frozen],
  ] as const
  return (
    <div className="card-demo" data-testid="folder-access">
      <p className="font-bold">Move the file and watch the permission path. Accounts can edit only in Finance. A freeze blocks all edits.</p>
      <Choice label="Parent folder of file 42" labels={['Finance', 'Legal']} index={folder} choose={move} />
      <Toggle label="Priya belongs to Accounts" on={member} change={join} />
      <Toggle label="Freeze this file" on={frozen} change={freeze} />
      <div role="status" aria-atomic>
        <ol className="grid gap-1 text-sm">
          {links.map(([label, good, bad, ok]) =>
            <li key={label} className={'rounded-lg flex gap-2 items-baseline p-2 ' + (ok ? 'bg-card' : 'bg-wrong-wash text-wrong-ink')}>
              <span aria-hidden className="font-extrabold">{ok ? '✓' : '×'}</span>
              <p><strong>{label}</strong> · {ok ? good : bad}</p>
            </li>)}
        </ol>
        <p className="mt-2 text-sm font-bold">{permitted ? 'Editing allowed. All three checks pass.' : 'Editing denied. Each link needs to pass.'}</p>
      </div>
    </div>
  )
}

const rights = ['Read sales totals', 'Create new reports', 'Overwrite existing reports', 'Delete sales files']
export function ReportAccess() {
  const [permissions, update] = useState([true, true, true, true])
  const [read, create, overwrite, remove] = permissions
  return (
    <div className="card-demo" data-testid="report-access">
      <p className="font-bold">Limit the night job. It needs to read sales and produce a new report. Keep the previous files intact.</p>
      <fieldset className="my-2">
        <legend className="font-extrabold text-sm">Permissions on the test store</legend>
        {rights.map((name, i) => <Toggle key={name} label={name} on={permissions[i]!}
          change={on => update(permissions.map((value, n) => n === i ? on : value))} />)}
      </fieldset>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>Nightly run · {!read ? 'Cannot open sales' : !create ? 'Cannot save results' : 'Report created'}</p>
        <p>Older reports · {overwrite ? 'Can be replaced' : 'Protected'}</p>
        <p>Sales files · {remove ? 'Can be deleted' : 'Protected'}</p>
        <strong className="block mt-2">{overwrite || remove ? 'Remove the extra rights to protect existing files.' :
          !read || !create ? 'The old files are safe but the job cannot finish.' : 'The job works with just the two permissions it needs.'}</strong>
      </div>
      <p className="text-sm mt-2 text-dim">This test store has distinct create and overwrite permissions. Check which actions your storage service supports.</p>
    </div>
  )
}

export function AccessChange() {
  const [minute, tick] = useState(2)
  const [invalidated, revoke] = useState(false)
  const stale = !invalidated && minute < 5
  return (
    <div className="card-demo" data-testid="access-change">
      <p className="font-bold">The service cached export access at 14:00 for five minutes. The final grant ended at 14:02. When does the service catch up?</p>
      <div role="status" aria-atomic className="rounded-xl p-3 text-sm my-3 bg-card">
        <p className="font-extrabold">14:0{minute} · Directory denies export</p>
        <div aria-hidden className="grid grid-cols-5 gap-1 my-2">
          {Array.from({ length: 5 }, (_, i) =>
            <i key={i} className={'h-6 rounded-md ' + (i < minute ? 'bg-rail' : stale ? 'bg-gold-ink-2' : 'bg-right-ink')} />)}
        </div>
        <p>Billing · Allowed</p>
        <p>Export · {stale ? 'Allowed from cache' : 'Denied after fresh check'}</p>
        <strong>{stale ? (5 - minute) + ' min of stale access left' : invalidated ?
          'The old decision was removed early.' : 'The cached decision expired.'}</strong>
      </div>
      <div className="grid gap-1">
        <button type="button" className="demo-choice" disabled={!stale} onClick={() => tick(minute + 1)}>Wait 1 min</button>
        <button type="button" className="demo-choice" disabled={!stale} onClick={() => revoke(true)}>Invalidate the cached grant</button>
        <button type="button" className="demo-choice" onClick={() => { tick(2); revoke(false) }}>Replay from 14:02</button>
      </div>
      <p className="mt-2 text-sm text-dim">Each block represents a minute of the original cache window.</p>
    </div>
  )
}
