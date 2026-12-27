import { useId, useState } from 'react'

export function Wal() {
  const [stage, crash] = useState(0)
  const [wait, requireFlush] = useState(true)
  const saved = stage >= 1
  return (
    <div className="card-demo" data-testid="wal-demo">
      <p className="font-bold">Checkout writes order 42. Cut the power at three different moments.</p>
      <fieldset className="my-2">
        <legend className="text-sm font-bold mb-1">Where does the server stop?</legend>
        <div className="grid gap-1">
          {['Commit record still in memory', 'Log saved, table page still in memory', 'Table page also saved'].map((text, i) =>
            <button type="button" className="demo-choice text-start" key={text} aria-pressed={stage === i}
              onClick={() => crash(i)}>{i + 1}. {text}</button>)}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 cursor-pointer font-bold text-sm">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={wait}
          onChange={e => requireFlush(e.currentTarget.checked)} />
        Wait for a durable log before replying
      </label>
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic="true">
        <p>Customer saw · {wait && !saved ? 'No confirmation' : 'Order confirmed'}</p>
        <strong className="mt-1 block">After restart · {saved ? 'Order 42 exists' : 'No order 42'}</strong>
        {stage === 2 ? 'The saved table page already includes the order.' :
          saved ? 'Recovery can replay the durable log to rebuild the missing change.' :
            wait ? 'The record was lost before the app received a confirmation.' :
              'The app promised a receipt for an order that did not survive.'}
      </div>
      <p className="mt-2 text-sm text-dim">One possible crash timeline. Assume a reply arrives as soon as the selected condition is met.</p>
    </div>
  )
}

export function ProfileCopies() {
  const [step, advance] = useState(0)
  const [route, direct] = useState(0)
  const lag = step < 3
  const applied = route === 1 || !lag
  return (
    <div className="card-demo" data-testid="profile-copies">
      <p className="font-bold">Your profile is v8 on the primary. A follower still shows v7. What will a new read see?</p>
      <ol className="my-3 grid grid-cols-3 text-sm gap-1">
        {['Received', 'Durable', 'Applied'].map((label, i) =>
          <li key={label} className={'rounded-md text-center py-2 font-bold ' +
            (step > i ? 'text-right-ink bg-right-wash' : 'bg-card text-dim')}>
            {label}<span className="block">{step > i ? 'Yes' : 'No'}</span>
          </li>)}
      </ol>
      <div className="flex gap-2">
        <button className="demo-choice grow" type="button" onClick={() => advance((step + 1) % 4)}>
          {['Deliver v8', 'Save log to disk', 'Apply the edit', 'Start over'][step]}
        </button>
        <button className="btn-text text-sm text-teal" type="button" disabled={!step} onClick={() => advance(step - 1)}>Back</button>
      </div>
      <fieldset className="my-2">
        <legend className="text-sm mb-1 font-bold">Read from</legend>
        <div className="flex flex-wrap gap-1">
          {['Follower', 'Primary', 'Wait for v8'].map((name, i) => <button type="button" key={name}
            className="demo-choice flex-auto" aria-pressed={route === i} onClick={() => direct(i)}>{name}</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card text-sm">
        <strong className="block">You see · {applied ? 'v8' : route === 2 ? 'Waiting' : 'v7'}</strong>
        {step === 2 ? 'The log can survive a restart on the follower. The query still needs replay to finish to see v8 there.' :
          lag ? 'The primary can already serve the change. The follower has not applied it yet.' :
            'Both copies can now serve the saved profile.'}
      </div>
    </div>
  )
}

export function Cheers() {
  const [own, update] = useState([0, 0])
  const [seen, sync] = useState([0, 0])
  const caughtUp = own.every((n, i) => seen[i] === n)
  return (
    <div className="card-demo" data-testid="cheer-demo">
      <p className="font-bold">Both regions start at 100. Add cheers while disconnected, then send the two regional counts twice.</p>
      <div aria-live="polite" className="my-2 grid grid-cols-2 gap-2">
        {['East', 'West'].map((side, i) => <div className="bg-card text-center rounded-xl p-2" key={side}>
          <strong className="block text-sm">{side}</strong>
          <strong className="text-2xl font-display block">{100 + own[i]! + seen[1 - i]!}</strong>
          <span className="text-sm">+{own[i]} local</span>
        </div>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {['East', 'West'].map((side, i) => <button key={side} type="button" className="demo-choice"
          onClick={() => update(own.map((n, j) => n + Number(i === j)))}>Cheer in {side}</button>)}
      </div>
      <button type="button" className="demo-choice w-full my-2" onClick={() => sync(own)}>Exchange counts</button>
      <p role="status" className="text-sm font-bold">{caughtUp ?
        'In sync · 100 + ' + own.join(' + ') + ' = ' + (100 + own[0]! + own[1]!) :
        'Each region sees its own updates. The other region still has the previous count.'}</p>
    </div>
  )
}

export function SlotLag() {
  const [hours, pause] = useState(12)
  const [rate, change] = useState(500)
  const id = useId()
  const used = hours * rate
  const budget = 30000
  return (
    <div className="card-demo" data-testid="slot-demo">
      <p className="font-bold">A subscriber is offline. Its slot can retain 30 GB before the primary runs out of spare disk.</p>
      <label className="block font-bold text-sm my-2">Log growth per hour
        <select className="field block w-full !bg-card mt-1" value={rate} onChange={e => change(Number(e.currentTarget.value))}>
          {[200, 500, 1000].map(n => <option key={n} value={n}>{n} MB</option>)}
        </select>
      </label>
      <label htmlFor={id} className="text-sm font-bold">Offline for {hours} h</label>
      <input id={id} type="range" className="sdq-range block w-full" min={0} max={160} value={hours}
        aria-valuetext={hours + ' hours'} style={{ '--fill': hours / 160 * 100 + '%' } as React.CSSProperties}
        onChange={e => pause(e.currentTarget.valueAsNumber)} />
      <div className="rounded-xl p-3 bg-card text-sm" role="status" aria-atomic="true">
        <strong>Log space needed · {used / 1000} GB</strong>
        <div className="h-4 bg-rail rounded-full my-2 overflow-hidden" aria-hidden>
          <div className={used >= budget ? 'bg-wrong-ink h-full' : 'bg-teal-shadow h-full'} style={{ width: Math.min(100, used / budget * 100) + '%' }} />
        </div>
        {used >= budget ? 'Budget exhausted at hour ' + budget / rate + '. Further writes are at risk.' :
          'At this rate the remaining space lasts ' + (budget - used) / rate + ' more hours.'}
      </div>
      <p className="mt-2 text-sm text-dim">Assume a steady rate, no retention cap and no other disk growth.</p>
    </div>
  )
}

const changes = [
  ['11:55', 'Base copy · order 41'],
  ['11:59', 'Save order 42'],
  ['12:00', 'Accidentally clear both orders'],
  ['12:05', 'Save order 43'],
] as const

export function RecoverOrder() {
  const [until, choose] = useState(3)
  const [gap, missing] = useState(false)
  const [merged, merge] = useState(false)
  const blocked = gap && until > 0
  const orders = [[41], [41, 42], [], [43]][until]!
  return (
    <div className="card-demo" data-testid="replay-demo">
      <p className="font-bold">Recover 41 and 42 in a separate copy. Keep the later order 43 when you plan a repair.</p>
      <fieldset className="mt-2">
        <legend className="font-extrabold text-sm mb-1">Replay up to and including</legend>
        <div className="grid gap-1">
          {changes.map(([time, title], i) =>
            <button key={time} type="button" className="demo-choice flex gap-2 items-center text-start" aria-pressed={until === i}
              onClick={() => { choose(i); merge(false) }}><span className="tabular-nums shrink-0">{time}</span>{title}</button>)}
        </div>
      </fieldset>
      <label className="flex gap-2 items-center min-h-11 my-1 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={gap}
          onChange={e => { missing(e.currentTarget.checked); merge(false) }} />
        Remove the 11:59 log segment
      </label>
      <div className="bg-card rounded-xl text-sm p-3" role="status" aria-atomic="true">
        <p>Live orders · 43</p>
        <p>Recovered copy · {blocked ? 'Cannot reach target' : orders.join(', ') || 'No orders'}</p>
        <strong className="block mt-2">{blocked ? 'Find the missing segment before replaying later changes.' :
          until === 1 ? merged ? 'Repair preview · 41, 42, 43. Check totals and possible conflicts before a real repair.' :
            'Both missing orders are here. A full rewind would still lose 43.' :
            until === 0 ? 'The copy predates order 42. You need one more commit.' : 'The unwanted change is already in this copy.'}</strong>
      </div>
      <button type="button" className="demo-choice w-full mt-2" disabled={blocked || until !== 1} aria-pressed={merged && !blocked && until === 1}
        onClick={() => merge(!merged)}>{merged && !blocked && until === 1 ? 'Hide repair preview' : 'Preview adding only missing IDs'}</button>
    </div>
  )
}
