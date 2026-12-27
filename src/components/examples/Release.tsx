import { useId, useState } from 'react'

export function DeploymentConfig() {
  const [live, deploy] = useState(false)
  const [target, setTarget] = useState('Sandbox')
  const [secret, attach] = useState(false)
  const [pageSize, setSize] = useState('20')
  const issue = target !== (live ? 'Live' : 'Sandbox') ? 'Choose the matching provider for this environment.' :
    !secret ? 'Missing PROVIDER_KEY' : !/^([1-9][0-9]?|100)$/.test(pageSize) ? 'PAGE_SIZE must be a whole number from 1 to 100.' : ''
  return (
    <div className="card-demo" data-testid="config-demo">
      <p className="font-bold">Deploy build 42. Keep staging away from live orders.</p>
      <div className="mt-2 grid grid-cols-2 gap-1" role="group" aria-label="Deployment target">
        {[false, true].map(v => <button key={String(v)} type="button" className="demo-choice" aria-pressed={live === v}
          onClick={() => deploy(v)}>{v ? 'Production' : 'Staging'}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2 text-sm font-bold">
        <label>Provider
          <select className="field block w-full mt-1 !px-1" value={target} onChange={e => setTarget(e.currentTarget.value)}>
            <option>Sandbox</option><option>Live</option>
          </select>
        </label>
        <label>Page size
          <input className="field block w-full mt-1 !px-2" inputMode="numeric" maxLength={4} value={pageSize}
            onChange={e => setSize(e.currentTarget.value)} />
        </label>
      </div>
      <label className="flex items-center gap-2 cursor-pointer font-bold text-sm min-h-11">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={secret}
          onChange={e => attach(e.currentTarget.checked)} /> Attach this environment’s secret
      </label>
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p>Build 42 · {live ? 'Production' : 'Staging'}</p>
        <p className={issue ? 'text-wrong-ink' : 'text-right-ink'}>{issue ? 'Startup stopped' : 'Ready to serve'}</p>
        <code>{issue || 'PROVIDER_KEY present · PAGE_SIZE ' + pageSize}</code>
      </div>
      <p className="text-sm text-dim mt-2">Local simulation. The secret is represented only by the checkbox.</p>
    </div>
  )
}

const risks = [
  { name: 'Bill rounds down', test: 'Price calculation', reason: 'Three shares of 3,333 paise leave one paisa unallocated.' },
  { name: 'Index missing', test: 'Migrated database', reason: 'The same address went through twice. An isolated database test can expose a missing unique constraint.' },
  { name: 'Field renamed', test: 'Old client contract', reason: 'The till expects a numeric total. A response containing only amount breaks that contract.' },
]

// Deliberately small fixtures. The second case models the effect of a unique index in memory.
function probe(fault: number) {
  const shares = [3333, 3333, 3333 + Number(fault !== 0)]
  const users = ['jay@example.test', 'jay@example.test']
  const stored = fault === 1 ? users.length : new Set(users).size
  const response = fault === 2 ? { amount: 400 } : { total: 400 }
  return [
    { expected: 10000, actual: shares.reduce((a, b) => a + b, 0), unit: 'paise' },
    { expected: 1, actual: stored, unit: stored === 1 ? 'account' : 'accounts' },
    { expected: 'number', actual: typeof response.total, unit: 'for total' },
  ]
}

export function TestPlan() {
  const [selected, choose] = useState([false, false, false])
  const [broken, pick] = useState(1)
  const checks = probe(broken)
  const found = checks.some((check, i) => selected[i] && check.expected !== check.actual)
  const count = selected.some(Boolean)
  return (
    <div className="card-demo" data-testid="test-plan-demo">
      <label className="text-sm font-bold">Introduce a fault
        <select className="field block mt-1 w-full" value={broken} onChange={e => pick(Number(e.currentTarget.value))}>
          {risks.map((r, i) => <option value={i} key={r.name}>{r.name}</option>)}
        </select>
      </label>
      <fieldset className="my-2">
        <legend className="font-bold">Choose checks to run</legend>
        {risks.map((r, i) =>
          <label key={i} className="flex gap-2 items-center min-h-11 cursor-pointer font-bold text-sm">
            <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={selected[i]}
              onChange={() => choose(selected.map((enabled, j) => i === j ? !enabled : enabled))} /> {r.test}
          </label>)}
      </fieldset>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm font-semibold">
        <strong className={found ? 'text-right-ink' : 'text-teal-shadow'}>{found ? 'Fault caught' :
          count ? 'Checks passed, fault missed' : 'No checks selected'}</strong>
        {checks.map((check, i) => selected[i] &&
          <p key={i} className="my-2"><b>{risks[i]!.test}</b><br />
            {check.actual === check.expected ? 'Pass · ' : 'Expected ' + check.expected + ', got '}{check.actual} {check.unit}
          </p>)}
        <p>{found ? risks[broken]!.reason : count ? 'The selected checks do not exercise the broken behaviour.' : 'Which check should report a failure?'}</p>
      </div>
      <p className="text-sm text-dim mt-2">Three local checks with a simulated database. Keep your selection and change the fault.</p>
    </div>
  )
}

export function Shutdown() {
  const [elapsed, spend] = useState(6)
  const [deadline, restrict] = useState(25)
  const id = useId()
  const available = Math.max(0, 30 - elapsed - 4)
  const budget = Math.min(available, deadline)
  return (
    <div className="card-demo" data-testid="shutdown-demo">
      <p className="font-bold">Shutdown lasts 30 s including four for cleanup. An active booking needs 12 more seconds to send its reply.</p>
      <label htmlFor={id} className="mt-3 block text-sm font-extrabold">Already spent · {elapsed} s</label>
      <input id={id} className="sdq-range block w-full" type="range" min="0" max="26" value={elapsed}
        aria-valuetext={elapsed + ' seconds'} onChange={e => spend(e.currentTarget.valueAsNumber)}
        style={{ '--fill': elapsed * 100 / 26 + '%' } as React.CSSProperties} />
      <div className="text-sm font-bold mt-1">Request time left</div>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Remaining request time">
        {[5, 12, 25].map(n => <button key={n} type="button" className="demo-choice" aria-pressed={deadline === n}
          onClick={() => restrict(n)}>{n} s</button>)}
      </div>
      <div role="status" aria-atomic="true" className="rounded-xl bg-card p-3 font-bold text-sm">
        <div className="h-8 flex bg-rail rounded-md overflow-hidden mb-2" aria-hidden>
          <div className="bg-dim" style={{ width: elapsed * 100 / 30 + '%' }} />
          <div className="bg-teal-shadow" style={{ width: budget * 100 / 30 + '%' }} />
          <div className="ms-auto bg-gold-ink-2" style={{ width: 4 * 100 / 30 + '%' }} />
        </div>
        <p>Platform allows {available} s before cleanup.</p>
        <p>Booking budget · {budget} s</p>
        <strong className={budget > 12 ? 'text-right-ink' : 'text-wrong-ink'}>{budget === 12 ? 'No margin at the deadline.' :
          budget < 12 ? 'Short by ' + (12 - budget) + ' s. Plan for a lost reply.' : 'Reply fits with ' + (budget - 12) + ' s to spare.'}</strong>
      </div>
      <p className="mt-2 text-sm text-dim">The booking can use only the overlap of the two windows. Extra platform time stays unused if the request expires first.</p>
    </div>
  )
}
