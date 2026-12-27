import { useState } from 'react'
import { Choice, Range, Toggle } from './LabControls'
import { fmt } from '../../lib/interactive/models'

export function FareDeadline() {
  const [sources, change] = useState(100)
  const [risk, vary] = useState(1)
  const [shared, tie] = useState(false)
  const slow = shared ? risk : 100 * (1 - (1 - risk / 100) ** sources)
  return (
    <div className="card-demo" data-testid="fare-deadline">
      <p className="font-bold">The page waits for every fare. How often will at least one source take longer than 120 ms?</p>
      <Range label="Sources" min={1} max={100} value={sources} change={change} />
      <Range label="Chance of a slow reply per source" min={1} max={10} value={risk} unit="%" change={vary} />
      <Toggle label="All sources slow down together" on={shared} change={tie} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p className="font-display text-lg">{slow.toFixed(2)}% of pages wait</p>
        <div className="my-2 flex h-4 bg-right-soft rounded-full overflow-hidden" aria-hidden>
          <span className="bg-flame-deep" style={{ width: slow + '%' }} />
        </div>
        <p>{shared ? 'In this extreme case a single shared delay affects every source at once. Asking more sources adds no new chance of a delay.' :
          'With independent delays, each extra source is another chance to miss the deadline. The chance all finish on time is ' + (100 - slow).toFixed(2) + '%.'}</p>
      </div>
    </div>
  )
}

export function CounterOwners() {
  const [count, split] = useState(16)
  const [shared, place] = useState(true)
  const perOwner = 50000 / (shared ? 1 : count)
  return (
    <div className="card-demo" data-testid="counter-owners">
      <p className="font-bold">Spread 50,000 likes per second evenly. Keep each partition under 5,000 writes/s.</p>
      <Choice label="Counters" labels={['1', '5', '10', '16']} index={[1, 5, 10, 16].indexOf(count)}
        choose={i => split([1, 5, 10, 16][i]!)} />
      <Toggle label="Put every counter on the same partition" on={shared} change={place} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-extrabold">Per partition in use · {fmt(perOwner)} writes/s</p>
        <div className="grid grid-cols-4 gap-1 my-2" aria-hidden>
          {Array.from({ length: 16 }, (_, i) => <div key={i}
            className={'rounded-lg text-center py-1 ' + (i >= (shared ? 1 : count) ? 'bg-paper-3' :
              perOwner > 5000 ? 'bg-wrong-soft text-wrong-ink' : perOwner === 5000 ? 'bg-gold-soft-2' : 'bg-right-soft')}>
            {i < (shared ? 1 : count) ? perOwner / 50 + '%' : '–'}
          </div>)}
        </div>
        <p>{perOwner > 5000 ? shared ? 'The keys share one write limit. Move them apart.' : 'The busiest owner still exceeds its limit.' :
          perOwner === 5000 ? 'An exact fit leaves no headroom.' : 'The writes fit. Read all sixteen counters to calculate a total.'}</p>
      </div>
    </div>
  )
}

const amounts = [500, -120, 40]

export function WalletView() {
  const [through, replay] = useState(2)
  const [report, select] = useState(0)
  const visible = amounts.slice(0, through)
  const total = visible.reduce((sum, n) => sum + (report ? Math.max(0, n) : n), 0)
  return (
    <div className="card-demo" data-testid="wallet-view">
      <p className="font-bold">The wallet has three saved events. Move the statement forward or build a second view from the same history.</p>
      <Choice label="Calculate" labels={['Balance', 'Incoming money']} index={report} choose={select} />
      <Range label="Events replayed" min={0} max={3} value={through} change={replay} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        {amounts.map((amount, i) => (
          <div key={i} className={'flex justify-between gap-1 p-2 my-1 rounded-lg ' + (i < through ? 'bg-sky' : 'bg-paper-2 text-dim')}>
            <span>{['Deposit', 'Purchase', 'Refund'][i]} · {amount > 0 ? '+' : '−'}₹{Math.abs(amount)}</span>
            <span>{i >= through ? 'Waiting' : report && amount < 0 ? 'Excluded' : 'Included'}</span>
          </div>
        ))}
        <p className="mt-2 font-display text-lg">{report ? 'Incoming' : 'Balance'} · ₹{total}</p>
        <p>{through === 3 ? 'The view is up to date. Replaying the refund did not send a second payment.' :
          'Only the display is behind. The original history has all three events.'}</p>
      </div>
    </div>
  )
}

export function ShopCells() {
  const [count, expand] = useState(1)
  const [shared, pool] = useState(true)
  const [busy, skew] = useState(false)
  const hit = shared ? 20 : count
  // Cell one has 19 units of traffic in the skewed case. Each other cell has one.
  const traffic = 100 * (busy ? (18 + hit) / 38 : hit / 20)
  return (
    <div className="card-demo" data-testid="shop-cells">
      <p className="font-bold">A database change fails. Limit its reach to 5% of shops. Every cell has the same number of shops.</p>
      <Range label="Cells in the first wave" min={1} max={20} value={count} change={expand} />
      <Toggle label="All cells share one database" on={shared} change={pool} />
      <Toggle label="Cell 1 serves half of all traffic" on={busy} change={skew} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <div className="grid grid-cols-5 gap-1 mb-2 text-center" aria-hidden>
          {Array.from({ length: 20 }, (_, i) => <span key={i}
            className={'rounded-lg py-1 font-bold ' + (i < hit ? 'bg-wrong-soft text-wrong-ink' : 'bg-right-wash text-right-ink')}>
            {i < hit ? '×' : '✓'} {i + 1}
          </span>)}
        </div>
        <p className="font-extrabold">Affected · {hit * 5}% of shops · {Number(traffic.toFixed(1))}% of traffic</p>
        <p>{shared ? 'Every shop needs the same database.' : busy ? 'The first wave includes the busiest cell. Shop count alone hides the load.' :
          hit === 1 ? 'Only the first cell depends on the changed database.' : 'The affected share grows with each rollout wave.'}</p>
      </div>
    </div>
  )
}

export function ExportSlots() {
  const [slots, limit] = useState(10)
  const [skip, allow] = useState(false)
  const batches = Math.ceil(1000 / slots)
  const waiting = skip && slots < 100 ? 0 : !skip && slots < 100 ? (batches - 1) * 2 : batches * 2
  const free = skip ? 100 - slots : 0
  return (
    <div className="card-demo" data-testid="export-slots">
      <p className="font-bold">A thousand exports are ahead of one invoice. Each export takes two seconds. Can the invoice start now?</p>
      <Choice label="Maximum simultaneous exports" labels={['5', '10', '50', '100']} index={[5, 10, 50, 100].indexOf(slots)}
        choose={i => limit([5, 10, 50, 100][i]!)} />
      <Toggle label="Let other shops skip blocked exports" on={skip} change={allow} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <div className="my-2 flex rounded h-3 overflow-hidden bg-rail" aria-hidden>
          <span className="bg-teal" style={{ width: slots + '%' }} />
          <span className="bg-right-edge" style={{ width: free + '%' }} />
        </div>
        <p>{slots} exporting · {free} available · {100 - slots - free} idle behind the queue</p>
        <p className="font-extrabold mt-2">Invoice waits {waiting} s · Exports finish in {batches * 2} s</p>
        <p>{slots === 100 ? 'Every worker is busy.' : !skip ? 'The invoice can start only once the final batch leaves the queue.' :
          free < 90 ? 'This invoice starts now, but fewer than 90 workers are available to other shops.' : 'The cap and the scheduler together leave room for other shops.'}</p>
      </div>
    </div>
  )
}
