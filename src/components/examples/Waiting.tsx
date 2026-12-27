import { useState } from 'react'

export function Permits() {
  const [waiting, queue] = useState<number[]>([])
  const [busy, run] = useState<number[]>([])
  const [next, count] = useState(1)
  const [report, say] = useState('Submit five pictures in a row. Where will the fifth go?')
  const admit = () => {
    if (busy.length === 2 && waiting.length === 2) {
      say('Queue full. Picture ' + next + ' stays with the caller. Finish a job and try again.')
      return
    }
    if (busy.length < 2) {
      run([...busy, next])
      say('Picture ' + next + ' takes a permit and starts.')
    } else {
      queue([...waiting, next])
      say('Picture ' + next + ' has a queue slot. It still needs a permit.')
    }
    count(next + 1)
  }
  const finish = (n: number) => {
    const first = waiting[0]
    run(busy.filter(i => i !== n).concat(waiting.slice(0, 1)))
    queue(waiting.slice(1))
    say('Picture ' + n + ' returned its permit. ' + (first ? 'Picture ' + first + ' starts.' : 'No pictures are waiting.'))
  }
  return (
    <div className="card-demo" data-testid="permit-demo">
      <p className="font-bold">The converter has two permits for active jobs and room for two more pictures in its queue.</p>
      <button type="button" className="demo-choice w-full my-3" onClick={admit}>Submit picture {next}</button>
      <div className="bg-card rounded-xl p-3 font-bold text-sm" role="status" aria-atomic>
        <p>Running · {busy.join(', ') || 'None'} ({2 - busy.length} permits free)</p>
        <p>Waiting · {waiting.join(', ') || 'None'} ({2 - waiting.length} slots free)</p>
        <p className="mt-2 font-semibold">{report}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {busy.map(n => <button type="button" className="demo-choice" onClick={() => finish(n)} key={n}>Finish {n}</button>)}
      </div>
    </div>
  )
}

export function Priority() {
  const [boost, inherit] = useState(false)
  const [duration, run] = useState(50)
  const delay = 1 + (boost ? 0 : duration)
  const segments = [
    { job: 'Medium', length: duration, style: 'bg-gold-soft-2 text-gold-ink-2' },
    { job: boost ? 'Low · boosted' : 'Low', length: 1, style: 'bg-sky-wash text-teal-shadow' },
    { job: 'High', length: 2, style: 'bg-teal-shadow text-card' },
  ]
  const order = boost ? [1, 2, 0] : [0, 1, 2]
  return (
    <div className="card-demo" data-testid="priority-demo">
      <p className="font-bold">Low needs 1 ms to unlock. High needs the lock and 2 ms to draw a frame. Can it finish within 10 ms?</p>
      <fieldset className="mt-2">
        <legend className="text-sm mb-1 font-bold">Unrelated work from Medium</legend>
        <div className="flex flex-wrap gap-1">
          {[5, 10, 50].map(n => <button key={n} type="button" className="demo-choice grow" aria-pressed={n === duration}
            onClick={() => run(n)}>{n} ms</button>)}
        </div>
      </fieldset>
      <label className="my-1 flex gap-2 items-center cursor-pointer min-h-11 text-sm font-bold">
        <input type="checkbox" className="size-5 accent-teal-shadow shrink-0" checked={boost} onChange={e => inherit(e.currentTarget.checked)} />
        Let Low inherit High’s priority
      </label>
      <div className="rounded-xl p-3 bg-card text-sm" role="status" aria-atomic>
        <ol className="grid gap-1 mb-2 font-bold">
          {order.map((id, i) => {
            const job = segments[id]!
            const start = order.slice(0, i).reduce((sum, key) => sum + segments[key]!.length, 0)
            return <li key={id} className={'flex justify-between gap-x-2 gap-y-0.5 flex-wrap p-2 rounded-lg ' + job.style}>
              <span>{job.job}</span><span className="tabular-nums">{start}–{start + job.length} ms</span>
            </li>
          })}
        </ol>
        <p>High waits {delay} ms for the lock.</p>
        <strong>Frame ready at {delay + 2} ms · {delay + 2 <= 10 ? 'On time' : 'Late'}</strong>
      </div>
      <p className="mt-2 text-sm text-dim">One CPU with fixed priorities. Medium is ready just as High blocks. Assume no other waits.</p>
    </div>
  )
}
