import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

const points = ['02:00', '14:04', '14:06', '14:10']
const orders = ['A · 01:50', 'B · 14:04', 'C · 14:10']

export function RestoreSeat() {
  const [point, replay] = useState(0)
  const [copy, replace] = useState(true)
  const hasLabels = point <= 1
  const kept = copy ? [1, 2, 2, 3][point]! : 3
  const repaired = point === 1 && !copy
  return (
    <div className="card-demo" data-testid="restore-seat">
      <p className="font-bold">A 14:05 import erased seat labels on A and B. C was sold later with its own seat. Preview a repair that preserves all three tickets.</p>
      <Choice label="Stop log replay at" labels={points} index={point} choose={replay} />
      <Choice label="Repair preview" labels={['Replace all rows', 'Merge missing labels']} index={copy ? 0 : 1}
        choose={i => replace(i === 0)} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        {orders.map((order, i) => {
          const label = i === 2 || hasLabels && (i === 0 || point >= 1)
          return <div className="flex justify-between gap-1 flex-wrap py-1" key={order}>
            <span>{order}</span>
            <strong className={i >= kept || !label ? 'text-flame-ink-2' : 'text-right-ink'}>
              {i >= kept ? 'Order lost' : label ? ['Seat 2A', 'Seat 4B', 'Seat 6C'][i] : 'Seat missing'}
            </strong>
          </div>
        })}
        <p className="font-bold mt-2">{repaired ? 'All three bookings keep their seats. Verify the result before any live repair.' :
          point >= 2 ? 'Replay includes the bad import. Stop before 14:05.' :
            point === 0 ? 'B had not yet been sold. Find a later good copy.' :
              'C is absent from the restored copy. Preserve it in the live data.'}</p>
      </div>
    </div>
  )
}

export function Rehearsal() {
  const [lost, fail] = useState(true)
  const [quick, fallback] = useState(false)
  const [reserve, expand] = useState(false)
  const slow = lost && !quick
  const pressure = lost && quick && !reserve
  const latency = slow ? 2000 : lost ? 350 : 300
  return (
    <div className="card-demo" data-testid="rehearsal">
      <p className="font-bold">A local simulation of 10,000 test checkouts. Keep at least 99.9% successful and the 99th percentile under 400 ms, including with a missing cache.</p>
      <Toggle label="One cache member unavailable" on={lost} change={fail} />
      <Toggle label="Use the fallback after 50 ms" on={quick} change={fallback} />
      <Toggle label="Give the fallback enough capacity for the burst" on={reserve} change={expand} />
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        <p>{pressure ? '9,960' : '9,995'} successful · {pressure ? '99.60% · Miss' : '99.95% · Pass'}</p>
        <p>99th percentile · {latency} ms · {slow ? 'Miss' : 'Pass'}</p>
        <p className="font-extrabold mt-2">{!lost ? 'Baseline measured. Try the cache loss.' :
          slow ? 'Success held up, but some people waited two seconds.' :
            pressure ? 'The earlier fallback is quicker. It now refuses 40 orders under the burst.' :
              'Both targets hold during this simulated loss.'}</p>
      </div>
      <p className="text-xs mt-2 text-dim">These are example observations. No requests leave this page.</p>
    </div>
  )
}
