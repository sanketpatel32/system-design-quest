import { useState } from 'react'

export function Carriers() {
  const [park, choose] = useState([false, false])
  const free = park.filter(Boolean).length
  return (
    <div className="card-demo" data-testid="carrier-demo">
      <p className="font-bold">Two lookups need five seconds. A chat reply needs 1 ms of CPU. Free a carrier so the reply can leave now.</p>
      <div className="grid gap-2 my-3">
        {park.map((paused, i) =>
          <fieldset key={i} className="min-w-0">
            <legend className="text-sm mb-1 font-bold">Lookup {i + 1}</legend>
            <div className="grid grid-cols-2 gap-1">
              {['Block the thread', 'Suspend the task'].map((label, j) =>
                <button type="button" key={j} className="demo-choice" aria-pressed={paused === !!j}
                  onClick={() => choose(park.map((p, k) => k === i ? !!j : p))}>{label}</button>)}
            </div>
          </fieldset>)}
      </div>
      <div className="text-sm bg-card p-3 rounded-xl" role="status" aria-atomic>
        <p>Carriers available · {free} of 2</p>
        <strong className="block my-1">Reply at {free ? '1' : '5,001'} ms</strong>
        {free ? 'The runtime can put the chat task on a free thread while both lookups wait.' :
          'The chat task is ready, but the runtime has no thread to run it on.'}
      </div>
      <p className="mt-2 text-sm text-dim">Both lookups start together. Ignore scheduling costs. This runtime cannot create a replacement thread.</p>
    </div>
  )
}

export function PoolWait() {
  const [limit, resize] = useState(2)
  const [reports, queue] = useState(2)
  const [separate, route] = useState(false)
  const waiting = Math.min(limit, reports)
  const spare = limit - waiting
  return (
    <div className="card-demo" data-testid="pool-wait">
      <p className="font-bold">Each running report waits for one chart. The chart needs a worker too. Can any report finish?</p>
      {[{ label: 'Report workers', value: limit, set: resize }, { label: 'Reports submitted first', value: reports, set: queue }].map(row =>
        <fieldset key={row.label} className="mt-2">
          <legend className="text-sm font-bold mb-1">{row.label}</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4].map(n => <button key={n} type="button" className="demo-choice grow" aria-pressed={row.value === n}
              onClick={() => row.set(n)}>{n}</button>)}
          </div>
        </fieldset>)}
      <label className="min-h-11 my-1 text-sm font-bold cursor-pointer flex gap-2 items-center">
        <input type="checkbox" className="size-5 accent-teal-shadow shrink-0" checked={separate}
          onChange={e => route(e.currentTarget.checked)} />
        Give charts a separate worker
      </label>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>Waiting for charts · {waiting} of {limit} workers</p>
        <p>Reports still queued · {reports - waiting}</p>
        <strong className="block mt-2">{separate ? 'The chart worker can unblock one report at a time.' :
          spare ? 'A spare worker can take a chart. Try another report.' :
            'Deadlock. The charts cannot start until a worker is free.'}</strong>
      </div>
    </div>
  )
}

const pieces = [5, 3, 2, 1]
export function Steal() {
  const [taken, steal] = useState(false)
  const [expensive, overhead] = useState(false)
  const left = pieces.slice(Number(taken))
  const local = left.reduce((a, b) => a + b, 0)
  const other = taken ? pieces[0]! + (expensive ? 8 : 1) : 0
  const finish = Math.max(local, other)
  return (
    <div className="card-demo" data-testid="steal-demo">
      <p className="font-bold">A has four tiles waiting, oldest first. B is idle. Let B take a tile before the next turn, then raise the cost of moving it.</p>
      <div className="rounded-xl bg-card p-3 my-2 text-sm" role="status" aria-atomic>
        {[local, other].map((duration, i) => <div key={i} className="mb-2">
          <p className="font-bold">{i ? 'B' : 'A'} · {duration} ms</p>
          <div className="flex gap-0.5 mt-1 h-9 text-xs font-extrabold">
            {i === 1 && taken && <span className="grid place-items-center rounded-md bg-gold-soft-2 text-gold-ink-2"
              style={{ width: (expensive ? 8 : 1) / 14 * 100 + '%' }}>{expensive ? 8 : 1}</span>}
            {(i ? taken ? [pieces[0]!] : [] : left).map(n => <span key={n} style={{ width: n / 14 * 100 + '%' }}
              className="bg-teal-shadow text-card grid place-items-center rounded-md">{n}</span>)}
            {i === 1 && !taken && <span className="text-dim pt-1">Idle</span>}
          </div>
        </div>)}
        <strong className="block">Both done at {finish} ms</strong>
        {taken ? 'B spends ' + (expensive ? 8 : 1) + ' ms on the transfer and 5 ms on the oldest tile.' :
          'A will start at the newest end, with the 1 ms tile.'}
      </div>
      <button type="button" className="demo-choice w-full" onClick={() => steal(!taken)}>
        {taken ? 'Return the tile to A' : 'B takes the oldest tile'}
      </button>
      <label className="min-h-11 mt-1 text-sm font-bold cursor-pointer flex gap-2 items-center">
        <input type="checkbox" className="size-5 accent-teal-shadow shrink-0" checked={expensive}
          onChange={e => overhead(e.currentTarget.checked)} />
        Raise transfer cost from 1 ms to 8 ms
      </label>
    </div>
  )
}

const files = ['Cover', 'Poster', 'Map']
export function Completions() {
  const [order, finish] = useState<number[]>([])
  const [tags, pair] = useState(false)
  const done = order.length === files.length
  const mismatch = order.some((n, i) => n !== i) && !tags
  return (
    <div className="card-demo" data-testid="completion-demo">
      <p className="font-bold">The app submitted Cover, Poster and Map. Choose the order in which the reads finish. Try Map first.</p>
      <div className="flex gap-1 my-2 flex-wrap" role="group" aria-label="Complete a read">
        {files.map((name, i) => <button key={name} type="button" className="demo-choice grow" disabled={order.includes(i)}
          onClick={() => finish([...order, i])}>{name} · {i + 1}</button>)}
      </div>
      <label className="min-h-11 text-sm font-bold cursor-pointer flex gap-2 items-center">
        <input type="checkbox" className="size-5 accent-teal-shadow shrink-0" checked={tags}
          onChange={e => pair(e.currentTarget.checked)} />
        Match by tag instead of arrival order
      </label>
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        <p className="text-dim">Finished · {order.map(i => i + 1).join(' → ') || 'None yet'}</p>
        <ol className="my-2 border-y border-rail divide-y divide-rail">
          {files.map((name, i) => {
            const file = tags ? order.find(n => n === i) : order[i]
            return <li className="flex flex-wrap justify-between gap-1 py-1" key={name}>
              <span>{i + 1} · {name}</span>
              <strong className={file === undefined ? 'text-dim' : file === i ? 'text-right-ink' : 'text-wrong-ink'}>
                {file === undefined ? 'Waiting' : (file === i ? '✓ ' : '✗ ') + files[file]}
              </strong>
            </li>
          })}
        </ol>
        {mismatch ? 'Wrong file. The next reply can belong to a later request.' : tags ?
          'Each result goes to the request that supplied its tag.' : done ?
            'This order happened to match. Try finishing Map first.' : 'The app is filling slots from the top.'}
      </div>
      <button type="button" className="btn-text text-teal text-sm mt-1" disabled={!order.length} onClick={() => finish([])}>Submit again</button>
    </div>
  )
}
