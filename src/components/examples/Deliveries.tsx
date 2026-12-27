import { useState } from 'react'

const events = [
  { id: 'E1', points: 20, label: 'Sale' },
  { id: 'E1', points: 20, label: 'Retry' },
  { id: 'E2', points: 10, label: 'New sale' },
]

/** Replay the same deliveries against different policies, not a real webhook endpoint. */
export function Deliveries() {
  const [received, advance] = useState(1)
  const [dedupe, checkIds] = useState(false)
  const seen = new Set<string>()
  const rows = events.slice(0, received).map(event => {
    const skip = dedupe && seen.has(event.id)
    seen.add(event.id)
    return { ...event, skip }
  })
  const balance = rows.reduce((sum, event) => event.skip ? sum : sum + event.points, 0)
  const next = events[received]
  return (
    <div className="card-demo" data-testid="deliveries-demo">
      <p className="font-bold">The shop saved the sale, but its reply got lost. Deliver E1 again, then try a new sale.</p>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={dedupe} onChange={e => checkIds(e.currentTarget.checked)} />
        Count each event ID once
      </label>
      <div className="bg-card rounded-xl p-3 text-sm font-bold" role="status" aria-atomic="true">
        <ol className="grid gap-2">
          {rows.map(row => <li key={row.label} className="flex gap-1 items-baseline">
            <code className="text-teal-shadow me-1">{row.id}</code>{row.label}
            <span className="ms-auto">{row.skip ? 'Duplicate · +0' : '+' + row.points}</span>
          </li>)}
        </ol>
        <p className="mt-2 border-t-2 border-rail pt-2 text-base font-extrabold">{balance} loyalty points</p>
        <p>{received < 2 ? 'No confirmation reached the sender.' :
          dedupe ? 'The second E1 gets a receipt without a second award.' : 'One sale earned 20 extra points.'}</p>
      </div>
      <div className="flex gap-2 mt-2">
        {next && <button type="button" className="demo-choice grow" onClick={() => advance(received + 1)}>{received === 1 ? 'Retry E1' : 'Deliver E2'}</button>}
        <button type="button" className="btn-text text-teal min-h-11" onClick={() => advance(1)}>Start again</button>
      </div>
      <p className="text-sm text-dim mt-1">Changing the rule replays this delivery history from the beginning.</p>
    </div>
  )
}
