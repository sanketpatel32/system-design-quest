import { useState } from 'react'
import { Choice } from './LabControls'

export function ErrorBudget() {
  const [time, choose] = useState(0)
  const [duration, wait] = useState(0)
  const minutes = [1, 4, 8][duration]!
  const failed = (time === 0 ? 50 : 1000) * minutes
  return (
    <div className="card-demo" data-testid="error-budget">
      <p className="font-bold">All purchases fail during this interruption. Compare a request allowance of 10,000 misses with a separate time allowance of 43.2 minutes.</p>
      <Choice label="Attempt rate" labels={['Night · 50/min', 'Sale · 1,000/min']} index={time} choose={choose} />
      <Choice label="Interruption" labels={['1 min', '4 min', '8 min']} index={duration} choose={wait} />
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm">
        {[failed / 100, minutes / 43.2 * 100].map((percent, i) => <div key={i} className="mb-3">
          <p className="font-bold">{i ? 'Time' : 'Request'} budget used · {+percent.toFixed(1)}%</p>
          <div className="mt-1 h-3 bg-rail rounded-full" aria-hidden>
            <div className="h-full bg-teal-shadow rounded-full" style={{ width: percent + '%' }} />
          </div>
        </div>)}
        <p>{failed.toLocaleString('en-US')} failed purchases in {minutes} {minutes === 1 ? 'minute' : 'minutes'}. The time measure ignores how busy the checkout was.</p>
      </div>
    </div>
  )
}

export function SlowSpan() {
  const [slow, change] = useState(true)
  const [active, inspect] = useState(0)
  const spans = [
    { name: 'Checkout', ms: slow ? 900 : 100, start: 0,
      note: '20 ms of local work. The total already includes the two calls below.' },
    { name: 'Pricing', ms: 40, start: 10, note: 'Price lookup · 40 ms. No extra wait.' },
    { name: 'Inventory', ms: slow ? 840 : 40, start: 50,
      note: (slow ? '800' : '0') + ' ms waiting for a connection. Stock query · 40 ms.' },
  ]
  const span = spans[active]!
  return (
    <div className="card-demo" data-testid="slow-span">
      <p className="font-bold">Select a span to read its event. Follow the same step in the fast purchase. Both timelines show the first 900 ms.</p>
      <Choice label="Purchase" labels={['42 · Slow', '43 · Fast']} index={slow ? 0 : 1} choose={i => change(i === 0)} />
      <div className="rounded-xl bg-card p-2">
        <div className="flex text-xs font-bold text-dim justify-between px-2" aria-hidden><span>0</span><span>450</span><span>900 ms</span></div>
        {spans.map((s, i) => (
          <button key={s.name} type="button" className="demo-choice mt-1 w-full block" aria-pressed={active === i}
            onClick={() => inspect(i)}>
            <span className="flex justify-between gap-1 flex-wrap"><span>{s.name}</span><span>{s.ms} ms</span></span>
            <span className="block bg-current/15 mt-1 h-2 rounded" aria-hidden>
              <span className="block bg-current rounded h-full" style={{ marginLeft: s.start / 9 + '%', width: s.ms / 9 + '%' }} />
            </span>
          </button>
        ))}
      </div>
      <div role="status" aria-atomic className="mt-3 text-sm">
        <p className="font-bold">{span.name} · {span.start}–{span.start + span.ms} ms</p>
        <p>{span.note}</p>
      </div>
    </div>
  )
}
