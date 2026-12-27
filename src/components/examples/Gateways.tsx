import { useState } from 'react'

export function ProxyNotes() {
  const [edge, include] = useState(true)
  const [shared, office] = useState(false)
  const [who, select] = useState(0)
  const customer = shared ? '192.0.2.40' : ['203.0.113.50', '203.0.113.62'][who]!
  return (
    <div className="card-demo" data-testid="proxy-notes">
      <p className="font-bold">Two customers send a request. Which addresses can the app tell apart?</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        {['Ravi', 'Zoya'].map((name, i) => <button type="button" className="demo-choice"
          key={name} aria-pressed={who === i} onClick={() => select(i)}>{name}</button>)}
      </div>
      <label className="min-h-11 flex items-center gap-2 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={shared} onChange={e => office(e.currentTarget.checked)} />
        Use one office forward proxy
      </label>
      <label className="min-h-11 flex items-center gap-2 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={edge} onChange={e => include(e.currentTarget.checked)} />
        Add a shop edge before the balancer
      </label>
      <div className="mt-2 rounded-xl bg-card p-3 text-sm font-bold" role="status" aria-atomic="true">
        <ol className="space-y-1">
          <li className="rounded-lg text-lilac-shadow bg-paper-2 p-2">
            {shared ? 'Office proxy' : who === 0 ? 'Ravi’s network' : 'Zoya’s network'} · {customer}
          </li>
          {edge && <li className="rounded-lg bg-sky-wash text-teal-shadow p-2">Shop edge · 192.0.2.10</li>}
          <li className="rounded-lg bg-sky-wash text-teal-shadow p-2">Balancer · 10.0.0.5</li>
        </ol>
        <p className="mt-2">App’s direct peer · 10.0.0.5</p>
        <p className="mt-1">X-Forwarded-For</p>
        <code className="text-xs">{customer}{edge && ', 192.0.2.10'}</code>
        <p className="mt-2">{shared ? 'Both visits show the office. An address cannot tell these people apart.' :
          'The shop sees a different network address for each visit here.'}</p>
      </div>
      <p className="text-sm mt-2 text-dim">The shop’s first trusted proxy replaces any previous address list. The next one adds its own peer.</p>
    </div>
  )
}

export function FlowBalance() {
  const [http, split] = useState(false)
  const [calls, add] = useState(8)
  const [extra, extend] = useState(false)
  const backends = extra ? 3 : 2
  const perNode = Array.from({ length: backends }, (_, i) =>
    http ? Math.floor((calls + backends - i - 1) / backends) : i === 0 ? calls : 0)
  return (
    <div className="card-demo" data-testid="flow-balance">
      <p className="font-bold">One client sends {calls} requests on one HTTP/2 connection. Compare where they go.</p>
      <div role="group" aria-label="Balance by" className="grid grid-cols-2 gap-1 mt-2">
        <button type="button" className="demo-choice" aria-pressed={!http} onClick={() => split(false)}>Connection</button>
        <button type="button" className="demo-choice" aria-pressed={http} onClick={() => split(true)}>Request</button>
      </div>
      <label className="flex gap-2 items-center min-h-11 text-sm font-bold cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={extra} onChange={e => extend(e.currentTarget.checked)} />
        Include server C
      </label>
      <div className="rounded-xl bg-card p-3 font-bold text-sm" role="status" aria-atomic="true">
        <ul className="mb-3 space-y-2">
          {perNode.map((n, i) => (
            <li key={i}>
              <p>Server {'ABC'[i]} · {n}</p>
              <div aria-hidden className="grid grid-cols-12 gap-0.5 mt-1">
                {Array.from({ length: 12 }, (_, j) => <span key={j} className={'rounded h-6 ' +
                  (j >= n ? 'bg-rail' : ['bg-teal-shadow', 'bg-lilac-shadow', 'bg-right-ink'][i])} />)}
              </div>
            </li>
          ))}
        </ul>
        <p>{http ? 'The HTTP proxy takes turns assigning individual requests.' :
          'Server A owns the open connection. Extra servers can take new connections.'}</p>
      </div>
      <label className="block mt-2 text-sm font-bold">Requests in the batch · {calls}
        <input type="range" min={1} max={12} value={calls} className="sdq-range w-full block"
          style={{ '--fill': (calls - 1) / 11 * 100 + '%' } as React.CSSProperties}
          onChange={e => add(e.currentTarget.valueAsNumber)} />
      </label>
    </div>
  )
}

export function ReuseRace() {
  const [caller, change] = useState(60)
  const [gap, wait] = useState(5005)
  const retired = caller * 1000 <= gap
  const closed = gap >= 5000
  const informed = gap >= 5010
  const raced = closed && !retired && !informed
  return (
    <div className="card-demo" data-testid="reuse-race">
      <p className="font-bold">The backend starts closing after 5 s. The notice takes 10 ms to reach the balancer.</p>
      <p className="mt-2 font-bold text-sm">Balancer retires idle sockets after</p>
      <div className="grid grid-cols-3 gap-1 mt-1 mb-3" role="group" aria-label="Retire idle sockets after">
        {[4, 5, 60].map(n => (
          <button type="button" className="demo-choice" key={n} aria-pressed={caller === n} onClick={() => change(n)}>{n} s</button>
        ))}
      </div>
      <label className="font-bold text-sm">Next request at · {(gap / 1000).toFixed(3)} s
        <input type="range" min={4980} max={5020} value={gap} step={5}
          aria-valuetext={(gap / 1000).toFixed(3) + ' seconds'} className="sdq-range w-full block"
          style={{ '--fill': (gap - 4980) * 2.5 + '%' } as React.CSSProperties} onChange={e => wait(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="bg-card rounded-xl p-3 font-bold text-sm" role="status" aria-atomic="true">
        <div className="flex relative h-7 rounded-md bg-rail my-2 overflow-hidden" aria-hidden>
          <div className="w-1/2 bg-teal-shadow" />
          {caller > 5 && <div className="w-1/4 bg-gold-ink-2" />}
          <span className="absolute inset-y-0 bg-card w-1 border-x border-chalk" style={{ left: 'clamp(0px, calc(' + (gap - 4980) * 2.5 + '% - 2px), 100% - 4px)' }} />
        </div>
        <p className="text-gold-ink-2">{caller > 5 ? 'Close notice in transit · 5.000–5.010 s' :
          'Balancer retirement · ' + caller + '.000 s'}</p>
        <p className="mt-2">{retired ? 'New connection. The balancer already retired its copy.' :
          informed ? 'New connection. The close notice has arrived.' :
          raced ? 'Risk of a reset. The backend closed, but the balancer still sees an idle connection.' :
          gap + 10 >= 5000 ? 'The request could reach the backend after it closes.' :
          'Reuse works here. The request arrives before the backend closes.'}</p>
        {caller === 5 && <p className="mt-1">Equal timers leave no margin for differences in when clocks start.</p>}
      </div>
      <p className="mt-2 text-dim text-sm">This replay assumes both idle clocks started together and each direction takes 10 ms.</p>
    </div>
  )
}
