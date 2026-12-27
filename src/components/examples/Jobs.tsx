import { useId, useState } from 'react'

/** Schedule operations yourself. Each worker reads once and then writes its saved value plus one. */
export function CounterRace() {
  const [locked, lock] = useState(false)
  const [trace, change] = useState<number[]>([])
  const reads: (number | undefined)[] = []
  const done = new Set<number>()
  let value = 5
  const rows: string[] = []
  for (const worker of trace) {
    const seen = reads[worker]
    if (seen === undefined) {
      reads[worker] = value
      rows.push('read ' + value)
    } else {
      done.add(worker)
      value = seen + 1
      rows.push('wrote ' + value)
    }
  }
  return (
    <div className="card-demo" data-testid="counter-demo">
      <p className="font-bold">Start at 5. Give two threads one increment each. Can you end up at 6?</p>
      <label className="flex gap-2 items-center min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={locked}
          onChange={e => { change([]); lock(e.currentTarget.checked) }} />
        Restart with a lock
      </label>
      <div className="grid grid-cols-2 gap-2 mb-2">
        {['A', 'B'].map((name, i) => {
          const waiting = locked && reads[1 - i] !== undefined && !done.has(1 - i)
          const read = reads[i]
          const disabled = done.has(i) || waiting
          return <button type="button" key={i} className="demo-choice aria-disabled:opacity-70" aria-disabled={disabled}
            onClick={() => { if (!disabled) change([...trace, i]) }}>
            {name} · {done.has(i) ? 'Done' : waiting ? 'Waiting' : read === undefined ? 'Read' : 'Write ' + (read + 1)}
          </button>
        })}
      </div>
      <div className="bg-card p-3 rounded-xl font-bold text-sm" role="status" aria-atomic="true">
        <strong className="text-base">Counter · {value}</strong>
        <ol className="grid grid-cols-2 gap-x-2 mt-1 mb-2 tabular-nums">
          {rows.map((step, i) => <li key={i}>{i + 1}. {trace[i] ? 'B' : 'A'} {step}</li>)}
        </ol>
        {done.size === 2 ? value === 7 ? 'Both updates counted. The second read saw 6.' :
          'One update lost. Both threads started from the same 5.' :
          locked && trace.length % 2 ? 'The reader holds the lock until it writes.' :
            'Choose a thread to run its next step.'}
      </div>
      <div className="mt-1 flex justify-between">
        <button type="button" className="btn-text text-teal min-h-11" onClick={() => change(trace.slice(0, -1))} disabled={!trace.length}>Undo</button>
        <button type="button" className="btn-text text-teal min-h-11" onClick={() => change([])}>Start again</button>
      </div>
    </div>
  )
}

export function Lease() {
  const [seconds, limit] = useState(60)
  const [crashed, fail] = useState(false)
  const id = useId()
  const work = crashed ? 30 : 90
  return (
    <div className="card-demo" data-testid="lease-demo">
      <p className="font-extrabold">A worker needs 90 seconds. When can another worker claim the same job?</p>
      <label className="mt-2 block font-bold text-sm" htmlFor={id}>Hide the job for {seconds} s</label>
      <input id={id} type="range" min="30" max="150" step="10" value={seconds}
        className="sdq-range block w-full" onChange={e => limit(e.currentTarget.valueAsNumber)}
        aria-valuetext={seconds + ' seconds'} style={{ '--fill': (seconds - 30) / 1.2 + '%' } as React.CSSProperties} />
      <label className="flex gap-2 items-center min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={crashed}
          onChange={e => fail(e.currentTarget.checked)} />
        Stop the worker at 30 s
      </label>
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        {[work, seconds].map((n, i) =>
          <div key={i}>
            <p>{i ? 'Lease' : crashed ? 'Work before crash' : 'Work'} · {n} s</p>
            <div className="bg-rail rounded-lg overflow-hidden my-1 h-4" aria-hidden>
              <div className={'h-full ' + (i ? 'bg-teal-shadow' : 'bg-teal')} style={{ width: n / 1.5 + '%' }} />
            </div>
          </div>)}
        <div aria-hidden className="flex justify-between text-xs text-dim mb-3"><span>0 s</span><span>150 s</span></div>
        {crashed ? seconds === work ? 'Another worker can claim it immediately after the crash.' :
          'The queue waits ' + (seconds - work) + ' s after the crash before another worker can claim the job.' :
          seconds < work ? 'The job can reappear ' + (work - seconds) + ' s before the first worker finishes.' :
            seconds === work ? 'The lease expires just as work finishes. There is no time to acknowledge.' :
              'The worker has ' + (seconds - work) + ' s to acknowledge after finishing.'}
      </div>
    </div>
  )
}

export function ExportPolling() {
  const [duration, finish] = useState(237)
  const [delay, choose] = useState(10)
  const checks = Math.ceil(duration / delay)
  const last = checks * delay
  const id = useId()
  return (
    <div className="card-demo" data-testid="poll-demo">
      <p className="font-bold">The app checks at regular intervals until the file is ready. Aim for 20 checks or fewer and under five seconds of extra waiting.</p>
      <div role="group" aria-label="Polling interval" className="grid grid-cols-4 gap-1 my-2">
        {[1, 10, 15, 30].map(n => <button key={n} type="button" className="demo-choice" aria-pressed={delay === n}
          onClick={() => choose(n)}>{n} s</button>)}
      </div>
      <label htmlFor={id} className="text-sm font-bold">File ready at {duration} s</label>
      <input id={id} type="range" className="sdq-range block w-full" min={120} max={300} step={1} value={duration}
        aria-valuetext={duration + ' seconds'} onChange={e => finish(e.currentTarget.valueAsNumber)}
        style={{ '--fill': (duration - 120) / 1.8 + '%' } as React.CSSProperties} />
      <div role="status" aria-atomic="true" className="p-3 bg-card rounded-xl font-bold text-sm">
        <p>{checks} status checks · first at {delay} s</p>
        <p>App notices at {last} s</p>
        <p>Extra wait · {last - duration} s</p>
        <strong className="block mt-2 text-teal-shadow">{checks > 20 ? 'Too many checks' :
          last - duration >= 5 ? 'The file sits ready too long' : 'Both targets met'}</strong>
      </div>
      <p className="text-sm text-dim mt-2">Change the finishing time. A fixed interval can work for one file and miss the target for another.</p>
    </div>
  )
}

export function ParkedJob() {
  const [repaired, repair] = useState(false)
  const [fixed, fix] = useState(false)
  const [active, setActive] = useState(true)
  const [attempts, count] = useState(0)
  return (
    <div className="card-demo" data-testid="parked-demo">
      <p className="font-extrabold">Receipt 42 is missing an order ID. The order ledger still has it.</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        <button type="button" className="demo-choice" aria-pressed={fixed} onClick={() => fix(!fixed)}>Fix new receipts</button>
        <button type="button" className="demo-choice" aria-pressed={repaired} disabled={!active} onClick={() => repair(!repaired)}>Repair 42 from ledger</button>
      </div>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 font-bold text-sm">
        <p>New receipts · {fixed ? 'valid' : 'missing order ID'}</p>
        <p>Receipt 42 · {!active ? 'sent' : repaired ? 'ready to retry' : 'parked'}</p>
        <p>Replay attempts · {attempts}</p>
        <p className="mt-2 text-teal-shadow">{!active ? fixed ? 'The backlog is clear and new receipts pass validation.' :
          'Receipt 42 went through. The next receipt will still fail.' :
          repaired ? 'The stored copy now has the order ID. Send it through the worker.' :
          attempts ? 'Validation failed again. A new producer cannot rewrite a saved message.' :
            'What needs to change before you replay the saved copy?'}</p>
      </div>
      <div className="flex gap-2 mt-2">
        <button type="button" className="demo-choice grow" aria-disabled={!active} onClick={() => {
          if (active) { count(attempts + 1); setActive(!repaired) }
        }}>{active ? 'Replay receipt 42' : 'Sent once'}</button>
        <button type="button" className="btn-text text-teal" onClick={() => { repair(false); fix(false); setActive(true); count(0) }}>Reset</button>
      </div>
    </div>
  )
}
