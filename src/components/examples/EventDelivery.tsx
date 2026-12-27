import { useState } from 'react'
import { Choice, Range, Toggle } from './LabControls'
import { fmt } from '../../lib/interactive/models'

const orders = [42, 43, 44, 45]

export function OrderOffsets() {
  const [next, move] = useState([0, 0])
  const [event, note] = useState('Start with email. Watch whether analytics moves too.')
  function read(i: number) {
    const offset = next[i]!
    move(next.map((n, k) => i === k ? n + 1 : n))
    note((i ? 'Analytics' : 'Email') + ' read order ' + orders[offset] + ' at offset ' + offset +
      '. The other group kept its place.')
  }
  return (
    <div className="card-demo" data-testid="order-offsets">
      <p className="font-bold">One partition, four orders. Let email get two orders ahead. Can analytics still read 42?</p>
      {next.map((offset, i) => (
        <div className="bg-card rounded-xl p-2 mt-2" key={i}>
          <div className="flex justify-between gap-1 text-sm font-bold">
            <span>{i ? 'Analytics' : 'Email'}</span>
            <span>Next offset · {offset}</span>
          </div>
          <div className="flex gap-1 my-2 font-extrabold" aria-hidden>
            {orders.map((order, k) => <span className={'demo-post grow ' + (offset === k ? 'outline-2 outline-teal' : '')}
              data-read={k < offset} key={order}>{order}</span>)}
          </div>
          <button type="button" className="demo-choice w-full" disabled={offset >= orders.length}
            onClick={() => read(i)}>{(i ? 'Analytics' : 'Email') + (offset < orders.length ? ' · Read next' : ' · Caught up')}</button>
        </div>
      ))}
      <p className="text-sm mt-2 font-bold" role="status">{event}</p>
    </div>
  )
}

export function TimelinePost() {
  const [size, change] = useState(2)
  const [route, pick] = useState(0)
  const followers = [100, 100000, 10000000][size]!
  const push = !route || (route === 2 && followers <= 100000)
  const copies = push ? followers : 0
  return (
    <div className="card-demo" data-testid="timeline-post">
      <p className="font-bold">Give a small author a ready-made timeline. Leave at least half of the workers’ first second free.</p>
      <Choice label="Followers" labels={['100', '100,000', '10 million']} index={size} choose={change} />
      <Choice label="Build the feed" labels={['Push', 'Pull', 'Push up to 100,000']} index={route} choose={pick} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-extrabold">{fmt(copies)} timeline inserts · {copies / 200000} s</p>
        <p className="mt-2">First second · {fmt(Math.max(0, 200000 - copies))} writes left</p>
        <div className="my-2 bg-right-soft rounded h-3 relative" aria-hidden>
          <div className="rounded h-full bg-teal" style={{ width: Math.min(100, copies / 2000) + '%' }} />
          <span className="absolute inset-y-[-0.25rem] left-1/2 border-l-2 border-chalk" />
        </div>
        <p>{copies > 100000 ? 'This post alone keeps every worker busy for 50 seconds.' :
          push ? 'A prepared feed is ready for readers. Try the same rule for a much larger audience.' :
          'The post stays on the author’s list. Readers must fetch and merge it when they open the feed.'}</p>
      </div>
    </div>
  )
}

export function CancelTrip() {
  const [decision, choose] = useState(0)
  const [room, releaseRoom] = useState(false)
  const [flight, releaseFlight] = useState(false)
  const [note, report] = useState('')
  const act = (hotel: boolean) => {
    if (!decision) return report('The bank has not confirmed a decline. Check the payment reference before cancelling.')
    if (!hotel && !room) return report('The room depends on this flight. Release the room first.')
    if (hotel) {
      releaseRoom(true)
      report('Room released. The airline still holds a seat.')
    } else {
      releaseFlight(true)
      report('Both suppliers confirmed. It’s safe to tell the traveller the trip is cancelled.')
    }
  }
  return (
    <div className="card-demo" data-testid="cancel-trip">
      <p className="font-bold">The hotel needs a valid flight booking. Unwind the trip after a confirmed decline.</p>
      <Choice label="Payment lookup" labels={['No reply yet', 'Declined']} index={decision}
        choose={i => { choose(i); releaseRoom(false); releaseFlight(false); report('') }} />
      <div className="flex gap-1">
        <button type="button" className="demo-choice grow" disabled={flight} onClick={() => act(false)}>Release flight</button>
        <button type="button" className="demo-choice grow" disabled={room} onClick={() => act(true)}>Release room</button>
      </div>
      <div className="bg-card mt-2 rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">{flight ? 'Cancelled' : decision ? 'Cancelling reservations' : 'Checking payment'}</p>
        <p>Flight · {flight ? 'Released' : 'Held'} · Hotel · {room ? 'Released' : 'Held'}</p>
        <p className="mt-1">{note}</p>
      </div>
    </div>
  )
}

export function RotaLease() {
  const [pause, wait] = useState(12)
  const [check, fence] = useState(false)
  const taken = pause >= 10
  const safe = check && taken
  return (
    <div className="card-demo" data-testid="rota-lease">
      <p className="font-bold">A has grant 33. At ten seconds, B can take over and immediately save with 34. A tries to save on waking.</p>
      <Range label="Pause A" value={pause} min={1} max={20} unit=" s" change={wait} />
      <Toggle label="Reject lower grants at the store" on={check} change={fence} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <div className="flex h-7 rounded-lg text-center items-stretch overflow-hidden text-card font-extrabold" aria-hidden>
          <span className="w-1/2 bg-teal-shadow content-center">A · 33</span>
          <span className="w-1/2 bg-lilac-shadow content-center">B · 34</span>
        </div>
        <p className="flex justify-between tabular-nums text-xs text-dim mb-3 relative pt-2" aria-hidden>
          <span className="absolute -top-1.5 w-0.5 h-3 bg-chalk" style={{ left: pause * 5 + '%' }} />
          <span>0</span><span>10 s</span><span>20 s</span>
        </p>
        <p className="font-extrabold">Schedule on file · {safe ? 'B' : 'A'}</p>
        <p>{!taken ? 'A woke up with time left. Try a pause longer than the lease.' :
          safe ? 'The store has already seen 34. It rejects 33 even though A still thinks it owns the job.' :
          'B saved first. The late write from A just overwrote the newer schedule.'}</p>
      </div>
    </div>
  )
}
