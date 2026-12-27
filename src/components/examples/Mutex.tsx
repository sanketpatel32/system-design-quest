import { useState } from 'react'

/** A is reading until time 2. Each new reader arrives one second apart. */
export function ReaderGate() {
  const [priority, prefer] = useState(false)
  const [arrivals, setArrivals] = useState(2)
  const readers = Array.from({ length: arrivals + 1 }, (_, i) => i)
  const writeAt = priority ? 2 : 2 + arrivals
  return (
    <div className="card-demo" data-testid="reader-gate">
      <p className="font-bold">Reader A starts at 0 s. A writer queues just afterwards. Another reader arrives each second. When does the writer get a turn?</p>
      <label className="my-2 flex gap-2 items-center text-sm font-bold min-h-11 cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={priority}
          onChange={e => prefer(e.currentTarget.checked)} />
        Hold new readers behind the writer
      </label>
      <div className="rounded-xl p-3 text-sm bg-card font-bold" role="status" aria-atomic>
        {[...readers, -1].map(i => {
          const writer = i === -1
          const start = writer ? writeAt : priority && i > 0 ? Math.max(3, i) : i
          return (
            <div key={i} className="flex items-center gap-2 mb-1">
              <span className="w-5">{writer ? 'W' : String.fromCharCode(65 + i)}</span>
              <div className="grow rounded-md bg-paper-2">
                <div className={'rounded-md py-1 text-center text-xs tabular-nums ' + (writer ? 'bg-gold-soft-2 text-gold-ink-2' : 'bg-teal-shadow text-card')}
                  style={{ width: (writer ? 1 : 2) * 100 / 7 + '%', marginInlineStart: start * 100 / 7 + '%' }}>
                  {start}–{start + (writer ? 1 : 2)}
                </div>
              </div>
            </div>
          )
        })}
        <p className="mt-3">Writer starts at {writeAt} s</p>
        <p className="font-semibold">{priority ? 'A finishes first. Readers arriving while W waits or writes start after W.' :
          'As long as new reads overlap, there is no gap for W.'}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="demo-choice grow" disabled={!arrivals} onClick={() => setArrivals(arrivals - 1)}>Remove a reader</button>
        <button type="button" className="demo-choice grow" disabled={arrivals >= 4} onClick={() => setArrivals(arrivals + 1)}>Add a reader</button>
      </div>
      <p className="mt-2 text-dim text-sm">Each read takes 2 s. The write takes 1 s. Assume enough CPUs for concurrent readers.</p>
    </div>
  )
}

export function Futex() {
  const [trace, append] = useState<string[]>([])
  const released = trace.includes('release')
  const checked = trace.includes('check')
  const sleeping = checked && !released
  const taken = trace.includes('take')
  const early = checked && released && trace.indexOf('release') < trace.indexOf('check')
  const step = (label: string) => append([...trace, label])
  return (
    <div className="card-demo" data-testid="futex-demo">
      <p className="font-bold">B saw A holding the mutex. Let A release it just before or just after B asks the kernel to wait.</p>
      <div className="grid gap-1 my-3">
        <button type="button" className="demo-choice" disabled={released} onClick={() => step('release')}>A releases the lock</button>
        <button type="button" className="demo-choice" disabled={checked} onClick={() => step('check')}>B asks to wait if still locked</button>
        <button type="button" className="demo-choice" disabled={!checked || !released || taken} onClick={() => step('take')}>B retries the lock</button>
      </div>
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        <strong>Owner · {taken ? 'B' : released ? 'None' : 'A'}</strong>
        <p>{taken ? 'B acquired the lock on its retry.' : sleeping ? 'B is asleep. Release the lock to wake B.' :
          early ? 'The value changed before the check. B skips sleep and can retry.' :
            checked ? 'B wakes up. The wake alone gives B no ownership.' :
              released ? 'No waiter was asleep. Try asking the kernel to wait now.' : 'B is about to request a conditional wait.'}</p>
      </div>
      <button type="button" className="btn-text text-teal text-sm mt-1" onClick={() => append([])}>Try the other order</button>
    </div>
  )
}

export function CompareMax() {
  const [other, rival] = useState(52)
  const [step, advance] = useState(0)
  const write = other < 57
  const complete = step >= (write ? 2 : 1)
  const value = complete && write ? 57 : other
  return (
    <div className="card-demo" data-testid="compare-max">
      <p className="font-bold">A saw the record at 40 and wants to save 57. B changes the record first. Try both competing scores.</p>
      <div className="grid grid-cols-2 gap-2 my-3">
        {[52, 60].map(score => <button className="demo-choice" type="button" key={score} aria-pressed={score === other}
          onClick={() => { rival(score); advance(0) }}>B sets {score}</button>)}
      </div>
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <strong className="block text-lg">Record · {value}</strong>
        <p>{!step ? 'A still expects 40. Can that update succeed?' :
          complete ? write ? 'The second check matched 52. The new record is 57.' :
            'The first check failed. The record is already higher than 57, so A stops without writing.' :
            'The first check failed. 57 still beats 52, so A can try again using 52 as the expected value.'}</p>
      </div>
      <button className="demo-choice w-full mt-2" type="button" onClick={() => advance(complete ? 0 : step + 1)}>
        {complete ? 'Replay' : step ? 'Change 52 to 57 if still 52' : 'Change 40 to 57 if still 40'}
      </button>
      <p className="mt-2 text-sm text-dim">A second update could also race. This trace gives B one turn.</p>
    </div>
  )
}
