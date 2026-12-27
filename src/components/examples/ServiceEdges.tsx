import { useState } from 'react'
import { Choice, Range, Toggle } from './LabControls'

const names = ['Pear', 'Plum', 'Mango']
const positions = [[3, 5, 14], [1, 7, 9], [3, 7, 14]]

export function FruitBits() {
  const [present, add] = useState([false, false, false])
  const lit = new Set(positions.flatMap((bits, i) => present[i] ? bits : []))
  const missing = positions[2]!.filter(n => !lit.has(n))
  return (
    <div className="card-demo" data-testid="fruit-bits">
      <p className="font-bold">Can you light up all of Mango’s positions without adding Mango?</p>
      <div className="flex gap-1 my-2">
        {names.map((name, i) => <button key={name} className="demo-choice grow" type="button" disabled={present[i]}
          onClick={() => add(present.map((on, k) => on || i === k))}>
          {present[i] ? name + ' added' : 'Add ' + name}
          <span className="block text-xs">{positions[i]!.join(', ')}</span>
        </button>)}
      </div>
      <div className="grid grid-cols-7 gap-1 justify-items-center my-3" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className={'demo-post !w-full ' + (positions[2]!.includes(i + 1) ? 'outline-2 outline-chalk' : '')}
            data-read={lit.has(i + 1)}>{i + 1}</span>
        ))}
      </div>
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-extrabold">Mango · {missing.length ? 'absent' : 'possibly present'}</p>
        <p>{missing.length ? 'Still off · ' + missing.join(', ') + '. Even one unlit position rules it out.' :
          present[2] ? 'The registry confirms Mango is taken. Try adding only the two other names.' :
          'False alarm. Pear and Plum lit all three positions. The registry still has no Mango.'}</p>
      </div>
      <button type="button" className="btn-text text-sm text-teal" onClick={() => add([false, false, false])}>Clear all positions</button>
    </div>
  )
}

export function ModuleCalls() {
  const [remote, move] = useState(true)
  const [slow, delay] = useState(false)
  const [count, change] = useState(6)
  const times = Array.from({ length: count }, (_, i) => remote ? slow && i === count - 1 ? 20 : 2 : 0.01)
  return (
    <div className="card-demo" data-testid="module-calls">
      <p className="font-bold">A product page needs several answers in sequence. What would moving this code cost per page?</p>
      <Range label="Calls in sequence" min={1} max={10} value={count} change={change} />
      <Toggle label="Call a separate service" on={remote} change={move} />
      {remote && <Toggle label="Last network call takes 20 ms" on={slow} change={delay} />}
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <div className="flex h-5 gap-px mb-2 rounded overflow-hidden" aria-hidden>
          {times.map((cost, i) => <span key={i} className={cost === 20 ? 'bg-lilac-shadow' : 'bg-teal'} style={{ flex: cost }} />)}
        </div>
        <p className="font-extrabold">{Number(times.reduce((a, b) => a + b, 0).toFixed(2))} ms of call overhead</p>
        <p>{times.join(' + ')} ms</p>
        <p className="mt-1">{remote ? 'Each call adds a network wait. Could a single request carry several questions?' :
          'A clear module boundary can still use ordinary function calls at 0.01 ms each in this example.'}</p>
      </div>
    </div>
  )
}

export function OrderBanner() {
  const [mode, pick] = useState(1)
  const [slow, delay] = useState(true)
  const offers = slow ? 900 : 50
  const time = (mode === 0 ? 30 + 80 + offers : mode === 1 ? Math.max(80, offers) : 80) + 3
  return (
    <div className="card-demo" data-testid="order-banner">
      <p className="font-bold">Can the phone show a real order within 100 ms? The gateway takes 3 ms after the calls finish.</p>
      <Choice label="Schedule the calls" labels={['One at a time', 'Wait for all', 'Return with order']} index={mode} choose={pick} />
      <Toggle label="Offers take 900 ms" on={slow} change={delay} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        {[30, 80, offers].map((ms, i) => {
          const start = mode ? 0 : [0, 30, 110][i]!
          const scale = mode ? Math.max(100, offers) : time
          return <div key={i}>
            <p>{['Profile', 'Order', 'Offers'][i]} · {start} to {start + ms} ms</p>
            <div className="my-1 mb-2 bg-rail rounded h-2" aria-hidden>
              <div className={'h-full rounded ' + (i === 2 && slow ? 'bg-lilac-shadow' : 'bg-teal')} style={{ marginLeft: start / scale * 100 + '%', width: ms / scale * 100 + '%' }} />
            </div>
          </div>
        })}
        <p className="font-extrabold">Page · {time} ms · {time > 100 ? 'late' : 'on time'}</p>
        <p>{mode === 2 && slow ? 'The optional banner missed the cutoff. Stop waiting for it and cancel the call if possible.' :
          mode === 0 ? 'These calls can start together.' : 'Both the order and the banner made it onto this page.'}</p>
      </div>
    </div>
  )
}

export function PaymentRegistry() {
  const [source, change] = useState(0)
  const [step, move] = useState(1)
  const addresses = [['.8'], ['.8'], ['.8', '.12'], ['.12']][step]!
  const address = source ? addresses.at(-1) : '.8'
  return (
    <div className="card-demo" data-testid="payment-registry">
      <p className="font-bold">Replace the payment server. This router picks the newest ready destination for a new connection.</p>
      <Choice label="Checkout calls" labels={['Fixed address .8', 'Service name']} index={source} choose={change} />
      <Choice label="Rollout" labels={['Original', 'Start .12', 'Mark .12 ready', 'Retire .8']} index={step} choose={move} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p>Ready list · {addresses.join(', ')}</p>
        <p className="font-extrabold">Checkout → {address} · {addresses.includes(address!) ? 'connected' : 'unreachable'}</p>
        <p>{!source ? 'A fixed address keeps working only until .8 retires.' : step === 1 ?
          'The new process exists but cannot take payments yet.' : 'The service name stays the same as the list changes.'}</p>
      </div>
    </div>
  )
}

export function RecoveryClocks() {
  const [gap, restore] = useState(2)
  const [time, recover] = useState(12)
  return (
    <div className="card-demo" data-testid="recovery-clocks">
      <p className="font-bold">The outage starts at 10:00. Lose at most one minute of orders and resume within 15 minutes.</p>
      <Range label="Data gap" min={0} max={10} value={gap} unit=" min" change={restore} />
      <Range label="Downtime" min={1} max={30} value={time} unit=" min" change={recover} />
      <div className="rounded-xl bg-card p-3 text-sm tabular-nums" role="status" aria-atomic>
        <p>Last saved order · {gap ? '09:' + (60 - gap) : '10:00'}</p>
        <p>First new order · 10:{String(time).padStart(2, '0')}</p>
        <p className="font-extrabold mt-1">{gap > 1 ? 'Data loss exceeds the RPO. ' : 'Data loss meets the RPO. '}
          {time > 15 ? 'Recovery exceeds the RTO.' : 'Recovery meets the RTO.'}</p>
      </div>
    </div>
  )
}
