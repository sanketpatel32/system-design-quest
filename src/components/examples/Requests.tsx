import { useId, useState } from 'react'

export function RequestTiming() {
  const [batch, group] = useState(1)
  const [duration, cost] = useState(35)
  const queries = Math.ceil(12 / batch)
  const segments = [20, ...Array<number>(queries).fill(duration), 40]
  const total = 60 + duration * queries
  const id = useId()
  return (
    <div className="card-demo" data-testid="timing-demo">
      <p className="font-bold">Get all 12 order lines back in 200 ms. The lookups run one after another.</p>
      <div className="my-2 rounded-xl bg-card p-3 text-sm font-bold" role="status" aria-atomic="true">
        <div className="flex justify-between items-center gap-2">
          <strong className="text-lg">{total} ms</strong>
          <span className={total > 200 ? 'text-wrong-ink' : 'text-right-ink'}>
            {total > 200 ? total - 200 + ' ms over' : total === 200 ? 'At the limit' : 200 - total + ' ms spare'}
          </span>
        </div>
        <div className="flex gap-px my-2 h-8 rounded-lg overflow-hidden" aria-hidden>
          {segments.map((ms, i) =>
            <span key={i} style={{ flex: ms }} className={i === 0 ? 'bg-lilac-shadow' :
              i === segments.length - 1 ? 'bg-gold-ink-2' : 'bg-teal-shadow'} />)}
        </div>
        <p className="text-lilac-shadow">Proxy and session · 20 ms</p>
        <p className="text-teal-shadow">Database · {queries} × {duration} = {queries * duration} ms</p>
        <p className="text-gold-ink-2">Build response · 40 ms</p>
      </div>
      <p className="text-sm font-extrabold">Lines per lookup</p>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 mt-1 mb-3" role="group" aria-label="Lines per lookup">
        {[1, 2, 3, 4, 6, 12].map(n =>
          <button type="button" className="demo-choice" key={n} aria-pressed={batch === n} onClick={() => group(n)}>{n}</button>)}
      </div>
      <label className="block text-sm font-bold" htmlFor={id}>One lookup · {duration} ms</label>
      <input id={id} type="range" className="sdq-range block w-full" min="5" max="150" step="5" value={duration}
        style={{ '--fill': (duration - 5) * 100 / 145 + '%' } as React.CSSProperties} aria-valuetext={duration + ' milliseconds'}
        onChange={e => cost(e.currentTarget.valueAsNumber)} />
      <p className="text-sm text-dim">The strip shows the share of time in each stage. Increase lookup time to model a more expensive batch.</p>
    </div>
  )
}

const calls = [
  { method: 'POST', path: '/notes', start: 0, action: 'Create a new note each time' },
  { method: 'PUT', path: '/notes/7', start: 0, action: 'Put the same note at a known address' },
  { method: 'DELETE', path: '/notes/7', start: 1, action: 'Remove the note at that address' },
] as const

export function MethodRepeat() {
  const [choice, choose] = useState(0)
  const [count, send] = useState(0)
  const current = calls[choice]!
  const remove = current.method === 'DELETE'
  const records = !count ? current.start : remove ? 0 : current.method === 'PUT' ? 1 : count
  return (
    <div className="card-demo" data-testid="method-demo">
      <p className="font-bold">Send one operation twice. Compare the response codes with what stays in the notebook.</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="HTTP method">
        {calls.map((call, index) =>
          <button type="button" key={call.method} className="demo-choice" aria-pressed={choice === index}
            onClick={() => { choose(index); send(0) }}>{call.method}</button>)}
      </div>
      <div className="p-3 rounded-xl bg-card text-sm font-bold" role="status" aria-atomic="true">
        <p className="font-mono text-base">{current.method} {current.path}</p>
        <p className="text-dim min-h-11">{current.action}</p>
        <p>First reply · {count ? remove ? '204' : '201' : '—'}</p>
        <p>Second reply · {count === 2 ? remove ? '404' : current.method === 'POST' ? '201' : '200' : '—'}</p>
        <p className="font-extrabold text-base text-teal-shadow mt-2">{records} {records === 1 ? 'note' : 'notes'} stored</p>
        {count === 2 && <p>{records === 2 ? 'The repeat created another note.' : 'Different reply, same final state.'}</p>}
      </div>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => send((count + 1) % 3)}>
        {count === 0 ? 'Send request' : count === 1 ? 'Repeat the same request' : 'Reset notebook'}
      </button>
      <p className="mt-2 text-sm">These are example responses from a simulated service. Choosing a method starts a fresh run.</p>
    </div>
  )
}
