import { useState } from 'react'

export function TwoViews() {
  const [host, change] = useState(false)
  const [user, select] = useState(0)
  return (
    <div className="card-demo" data-testid="two-views">
      <p className="font-bold">A web server writes an upload. Find the file owner on the host, then switch back to the server.</p>
      <fieldset className="my-2">
        <legend className="text-sm font-bold">Run the server as user</legend>
        <div className="flex flex-wrap gap-1 mt-1">
          {[0, 12, 1000].map(n => <button key={n} type="button" aria-pressed={user === n} className="demo-choice grow"
            onClick={() => select(n)}>{n}</button>)}
        </div>
      </fieldset>
      <fieldset className="mb-3">
        <legend className="text-sm font-bold">Look from</legend>
        <div className="flex flex-wrap gap-1 mt-1">
          {['Inside the container', 'The host'].map((label, i) =>
            <button key={i} type="button" className="demo-choice grow" aria-pressed={host === !!i}
              onClick={() => change(!!i)}>{label}</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <dl className="grid gap-1">
          {[['Web server PID', host ? 48213 : 1], ['File owner', host ? 100000 + user : user],
            ['Port 8080', host ? 'No listener' : 'Web server'], ['Kernel', 'Linux · same host']].map(([name, value]) =>
            <div className="flex flex-wrap justify-between gap-x-2" key={name}><dt>{name}</dt><dd className="font-extrabold">{value}</dd></div>)}
        </dl>
        <p className="mt-2">{host ? 'This host adds 100000 to the internal user ID. The server’s private port is not published here.' :
          'The image starts the server as process 1. The upload belongs to its internal user.'}</p>
      </div>
    </div>
  )
}

export function CpuBudget() {
  const [quota, allocate] = useState(200)
  const [short, halve] = useState(false)
  const period = short ? 50 : 100
  const budget = quota * period / 100
  const run = budget / 20
  const periods = Math.ceil(15 / run)
  const wait = (periods - 1) * (period - run)
  return (
    <div className="card-demo" data-testid="cpu-budget">
      <p className="font-bold">Run 20 threads for 15 ms each on 20 free cores. Can you get rid of the pauses?</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-extrabold">CPU time per 100 ms</legend>
        <div className="flex flex-wrap gap-1 mt-1">
          {[100, 200, 300].map(n => <button key={n} type="button" className="demo-choice grow"
            aria-pressed={quota === n} onClick={() => allocate(n)}>{n} ms</button>)}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 my-1 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 accent-teal-shadow shrink-0" checked={short}
          onChange={e => halve(e.currentTarget.checked)} />
        Refill half as much twice as often
      </label>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>{budget} ms ÷ 20 threads = {run} ms of work per thread in each {period} ms period.</p>
        <div aria-hidden className="flex bg-paper-2 rounded-md overflow-hidden h-7 my-2">
          {Array.from({ length: periods }, (_, i) => <div key={i} className="flex"
            style={{ width: ((i < periods - 1 ? period : 15 - run * i) / (15 + wait)) * 100 + '%' }}>
            <i className="bg-teal-shadow" style={{ width: i < periods - 1 ? run / period * 100 + '%' : '100%' }} />
            {i < periods - 1 && <i className="grow bg-gold-ink-2 opacity-20" />}
          </div>)}
        </div>
        <p>{periods} {periods === 1 ? 'run' : 'runs'} · 15 ms working · {wait} ms waiting</p>
        <strong>Finished at {15 + wait} ms</strong>
        <p className="mt-1">{wait ? 'The group runs out of time at ' + run + ' ms and first resumes at ' + period + ' ms.' :
          'All 300 ms of CPU work fit before the first refill.'}</p>
      </div>
      <p className="mt-2 text-dim text-sm">Solid bars mark work. Gaps mark waits. Each run starts with a full budget. Ignore scheduling overhead.</p>
    </div>
  )
}

export function MemoryPeak() {
  const [size, resize] = useState(4)
  const [overlap, change] = useState(false)
  const peak = 1 + size * (overlap ? 2 : 1)
  return (
    <div className="card-demo" data-testid="memory-peak">
      <p className="font-bold">Fit the import under a 4 GB limit. The worker holds 1 GB between batches.</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-bold">Data per batch</legend>
        <div className="flex gap-1 mt-1 flex-wrap">
          {[1, 2, 4].map(n => <button key={n} type="button" className="demo-choice grow"
            aria-pressed={size === n} onClick={() => resize(n)}>{n} GB</button>)}
        </div>
      </fieldset>
      <label className="min-h-11 flex gap-2 items-center cursor-pointer my-1 text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={overlap}
          onChange={e => change(e.currentTarget.checked)} />
        Start the next batch before releasing this one
      </label>
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <div className="grid grid-cols-9 gap-1 mb-2" aria-hidden>
          {Array.from({ length: 9 }, (_, i) => <i key={i} className={'flex items-center justify-center h-8 rounded font-black ' +
            (i >= peak ? 'bg-paper-2' : i >= 4 ? 'bg-wrong-wash text-wrong-ink' : 'bg-teal-shadow text-card')}>
            {i >= peak ? '' : i >= 4 ? '×' : i === 0 ? '1' : i <= size ? 'A' : 'B'}
          </i>)}
        </div>
        <p>Worker 1 GB + A {size} GB{overlap && ' + B ' + size + ' GB'}</p>
        <strong className="block my-1">Peak demand · {peak} GB · {peak > 4 ? peak - 4 + ' GB over' : 4 - peak + ' GB spare'}</strong>
        {peak > 4 ? 'The crossed blocks won’t fit. There’s no swap or reclaimable memory in this example.' :
          'It fits in the group. Check whether the spare space covers any other buffers.'}
      </div>
    </div>
  )
}
