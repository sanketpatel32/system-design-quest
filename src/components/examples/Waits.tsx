import { useId, useState } from 'react'
import type { LessonCard } from '../../content/types'

/** Two exclusive resources. The schedules differ only in the order B requests them. */
export function LockOrder({ card }: { card: LessonCard }) {
  const [ordered, sort] = useState(false)
  const [step, setStep] = useState(0)
  const resource = card.id.startsWith('t287-') ? 'Lock' : 'Row'
  const waiting = ordered && step >= 2 && step < 4
  const cycle = !ordered && step === 4
  const held = ordered
    ? [['Free', 'Free'], ['A', 'Free'], ['A', 'Free'], ['A', 'A'], ['B', 'Free'], ['B', 'B']]
    : [['Free', 'Free'], ['A', 'Free'], ['A', 'B'], ['A', 'B'], ['A', 'B'], ['A', 'A']]
  const notes = ordered ? [
    'Both request 7 before 9. Who will have to wait?',
    'A holds 7 and can still request 9.',
    'B waits for 7 without holding 9.',
    'A gets 9. Nothing stops it from finishing.',
    'A releases both. B can take 7 now.',
    'B takes 9 as well. Both can finish in turn.',
  ] : [
    'A wants 7 then 9. B wants 9 then 7. Step through the requests.',
    'A acquired 7. Next B will ask for 9.',
    'B holds 9. Each still needs the other resource.',
    'A waits for B. B can still act.',
    'Deadlock. A waits for B and B waits for A.',
    'In this replay B gives up both its request and its lock. A can finish. Either participant could have been chosen.',
  ]
  const actions = ordered ? ['A takes 7', 'B asks for 7', 'A takes 9', 'A finishes', 'B takes 9'] :
    ['A takes 7', 'B takes 9', 'A asks for 9', 'B asks for 7', 'Release B’s lock']
  return (
    <div className="card-demo" data-testid="lock-order">
      <label className="flex gap-2 items-center min-h-11 text-sm font-bold cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow"
          checked={ordered} onChange={e => sort(e.currentTarget.checked)} />
        Replay with 7 first for both
      </label>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm">
        <div className="grid grid-cols-2 gap-2">
          {held[step]!.map((owner, i) => <div key={i} className="rounded-xl bg-paper-2 p-2 text-center">
            <strong>{resource} {i ? 9 : 7}</strong>
            <span className="block text-sm font-bold">{owner === 'Free' ? owner : 'Held by ' + owner}</span>
          </div>)}
        </div>
        <div aria-hidden className={'flex items-center justify-center gap-4 my-3 font-display text-lg ' + (cycle ? 'text-wrong-ink' : 'text-teal-shadow')}>
          <span>A</span><span>{cycle ? '⇄' : waiting ? '←' : !ordered && step === 3 ? '→' : '·'}</span><span>B</span>
        </div>
        <p className="font-bold">{notes[step]}</p>
      </div>
      <div className="flex gap-2 mt-2">
        <button type="button" className="btn-text text-teal text-sm" disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
        <button type="button" className="demo-choice grow" onClick={() => setStep((step + 1) % 6)}>
          {actions[step] ?? 'Start again'}
        </button>
      </div>
    </div>
  )
}

export function ClaimRows() {
  const [mode, method] = useState(0)
  const [claimed, lock] = useState([1, 2])
  const rows = [1, 2, 3, 4]
  const candidates = mode === 2 ? rows.filter(n => !claimed.includes(n)).slice(0, 2) : rows.slice(0, 2)
  const same = candidates.some(n => claimed.includes(n))
  return (
    <div className="card-demo" data-testid="claim-rows">
      <p className="font-bold">B asks for up to two jobs, oldest first. Toggle the rows A has locked before committing.</p>
      <div className="grid grid-cols-2 gap-1 my-2">
        {rows.map(n => <button key={n} type="button" className="demo-choice" aria-pressed={claimed.includes(n)}
          aria-label={'A holds job ' + n} onClick={() => lock(claimed.includes(n) ? claimed.filter(k => k !== n) : [...claimed, n])}>
          Job {n} · {claimed.includes(n) ? 'A holds' : 'Ready'}
        </button>)}
      </div>
      <fieldset>
        <legend className="font-bold text-sm mb-1">How does B read?</legend>
        <div className="grid grid-cols-3 gap-1">
          {['Plain read', 'Lock and wait', 'Skip locked'].map((label, i) =>
            <button type="button" key={label} className="demo-choice" aria-pressed={mode === i}
              onClick={() => method(i)}>{label}</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card mt-2 text-sm">
        <strong>{same && mode === 1 ? 'B waits for A' : !candidates.length ? 'No row available' :
          (mode === 0 ? 'B reads ' : 'B locks ') + candidates.join(' and ')}</strong>
        <p className="mt-1">{!mode ? 'A plain read reserves nothing. The same job can reach two workers.' :
          same && mode === 1 ? 'An earlier job is locked, so the request cannot complete yet.' :
            !candidates.length ? 'This is a temporary result. Check for due work again later.' :
              'Commit the claim before doing the work. Check the owner when marking it complete.'}</p>
      </div>
    </div>
  )
}

export function QueryTimeout() {
  const [seconds, setLimit] = useState(60)
  const [retry, twice] = useState(true)
  const demand = 20 * (retry ? 2 : 1) * seconds
  return (
    <div className="card-demo" data-testid="query-timeout">
      <p className="font-bold">A query takes 60 seconds, but customers leave at five. The service sees 20 requests a second.</p>
      <fieldset className="mt-3">
        <legend className="text-sm mb-1 font-bold">Stop a query on the server after</legend>
        <div className="grid grid-cols-4 gap-1">
          {[60, 15, 5, 3].map(n => <button type="button" key={n} className="demo-choice" aria-pressed={n === seconds}
            onClick={() => setLimit(n)}>{n} s</button>)}
        </div>
      </fieldset>
      <label className="text-sm font-bold flex gap-2 my-1 min-h-11 items-center cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={retry}
          onChange={e => twice(e.currentTarget.checked)} />
        Retry each failed request once
      </label>
      <div role="status" aria-atomic="true" className="bg-card p-3 rounded-xl text-sm">
        <p>{retry ? 40 : 20} attempts per second × {seconds} seconds</p>
        <strong className="text-base">Demand · {demand.toLocaleString('en-GB')} connections</strong>
        <p className="mt-1">{demand > 300 ? 'Above the 300-slot pool. Some requests would have to wait or fail.' :
          'The demand fits within 300 slots, but the slow query still fails. Investigate why it takes a minute.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Assume no cancellation from the client. Demand is the steady-state average if all attempts could start.</p>
    </div>
  )
}

export function PoolLimit() {
  const [instances, scale] = useState(20)
  const [pool, change] = useState(10)
  const id = useId()
  const total = instances * pool
  return (
    <div className="card-demo" data-testid="pool-limit">
      <p className="font-bold">220 connections. Reserve 20 for maintenance. Fit all instances within the rest.</p>
      <label className="mt-3 block font-bold text-sm" htmlFor={id}>App instances · {instances}</label>
      <input type="range" className="sdq-range w-full block" min={5} max={50} step={5} id={id} value={instances}
        style={{ '--fill': (instances - 5) / 45 * 100 + '%' } as React.CSSProperties}
        onChange={e => scale(e.currentTarget.valueAsNumber)} />
      <label className="block font-bold text-sm" htmlFor={id + '-pool'}>Slots per instance · {pool}</label>
      <input type="range" className="sdq-range w-full block" min={1} max={20} id={id + '-pool'} value={pool}
        style={{ '--fill': (pool - 1) / 19 * 100 + '%' } as React.CSSProperties}
        onChange={e => change(e.currentTarget.valueAsNumber)} />
      <div className="bg-card p-3 rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p>{total} possible connections · {total > 200 ? (total - 200) + ' over budget' : (200 - total) + ' spare'}</p>
        <div className="grid grid-cols-10 gap-1 my-2" aria-hidden>
          {Array.from({ length: 20 }, (_, i) => <span key={i} className="bg-rail rounded-sm h-3 overflow-hidden">
            <span className={'block h-full ' + (total > 200 ? 'bg-wrong-ink' : 'bg-teal-shadow')}
              style={{ width: Math.min(100, Math.max(0, (total - i * 10) * 10)) + '%' }} />
          </span>)}
        </div>
        <p>At {instances} instances the maximum equal allocation is {Math.floor(200 / instances)} per instance.</p>
      </div>
    </div>
  )
}
