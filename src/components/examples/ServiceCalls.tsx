import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function TillConnections() {
  const [ten, scale] = useState(true)
  const [route, send] = useState(0)
  const count = ten ? 10 : 4
  const active = route === 0 ? 4 : route === 1 ? 1 : count
  const busiest = 2000 / active
  return (
    <div className="card-demo" data-testid="till-connections">
      <p className="font-bold">The tills send 2,000 requests per second. Keep the busiest Pod under 300 per second.</p>
      <Choice label="Split requests across" labels={['4 fixed connections', '1 connection', 'All ready Pods evenly']}
        index={route} choose={send} />
      <Toggle label="Grow from 4 to 10 Pods" on={ten} change={scale} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <div className="flex gap-1 mb-2" aria-hidden>
          {Array.from({ length: count }, (_, i) => <div key={i}
            className={'h-14 grow rounded grid place-items-center ' + (i >= active ? 'bg-paper-2 text-dim' :
              busiest > 300 ? 'bg-flame-wash-2 text-flame-ink-2' : 'bg-right-wash text-right-ink')}>
            <div className="text-center font-bold">{i + 1}<br />{i >= active ? '–' : busiest > 300 ? '!' : '✓'}</div>
          </div>)}
        </div>
        <strong>{active} busy · {count - active} idle</strong>
        <p>Busiest · {busiest} requests per second</p>
        <p className="mt-1">{route === 2 ? busiest > 300 ? 'Four Pods cannot serve this load even with an even split.' :
          'Each Pod now has room for 100 more requests per second.' :
          'Each open connection keeps its original destination. Adding Pods leaves that choice unchanged.'}</p>
      </div>
    </div>
  )
}

export function ServiceName() {
  const [headless, mode] = useState(false)
  const [match, select] = useState(false)
  const [ready, start] = useState(true)
  const found = match && ready
  return (
    <div className="card-demo" data-testid="service-name">
      <p className="font-bold">Two Pods carry app=orders. Compare a name lookup and a new connection after the cluster has updated.</p>
      <Choice label="Service type" labels={['ClusterIP', 'Headless']} index={Number(headless)} choose={i => mode(!!i)} />
      <Choice label="Selector" labels={['app=order', 'app=orders']} index={Number(match)} choose={i => select(!!i)} />
      <Toggle label="Both Pods are ready" on={ready} change={start} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>DNS · <code>{headless ? found ? '10.2.0.1, 10.2.0.2' : 'No addresses' : '10.1.0.8'}</code></p>
        <p>Ready matches · {found ? 2 : 0}</p>
        <p className="font-extrabold">Connection · {found ? 'Accepted' : 'No destination'}</p>
        <p className="mt-2">{!match ? 'The selector is missing the final s.' : !ready ? 'Labels match but the workers are still starting.' :
          headless ? 'The client picks an address from the list.' : 'The virtual address can now reach a ready member.'}</p>
      </div>
    </div>
  )
}

export function RetryDeadline() {
  const [outer, app] = useState(0)
  const [inner, proxy] = useState(2)
  const [timeout, setTimeoutIndex] = useState(2)
  const [reserve, include] = useState(false)
  const attempts = (outer + 1) * (inner + 1)
  const interval = [600, 666, 667, 1000][timeout]!
  const extra = reserve ? 200 : 0
  const total = interval * attempts + extra
  return (
    <div className="card-demo" data-testid="retry-deadline">
      <p className="font-bold">The app can wait 2,000 ms. Fit three full attempts and leave 200 ms for other work.</p>
      <Choice label="App retries" labels={['0', '1', '2']} index={outer} choose={app} />
      <Choice label="Proxy retries" labels={['0', '1', '2']} index={inner} choose={proxy} />
      <Choice label="Time per attempt (ms)" labels={['600', '666', '667', '1,000']} index={timeout} choose={setTimeoutIndex} />
      <Toggle label="Reserve 200 ms for delays and the reply" on={reserve} change={include} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <strong>{outer + 1} × {inner + 1} = {attempts} {attempts === 1 ? 'attempt' : 'attempts'} at most</strong>
        <div className="my-2 flex h-6 gap-0.5" aria-hidden>
          {Array.from({ length: attempts }, (_, i) => <span className={'rounded ' +
            ((i + 1) * interval + extra > 2000 ? 'bg-flame-deep' : 'bg-teal-shadow')} key={i} style={{ flex: interval }} />)}
          {extra > 0 && <span className="rounded bg-gold" style={{ flex: extra }} />}
          {total < 2000 && <span className="rounded bg-rail" style={{ flex: 2000 - total }} />}
        </div>
        <p>{total} ms needed · {total > 2000 ? total - 2000 + ' ms over' : 2000 - total + ' ms left'}</p>
        <p className="mt-1">{total > 2000 ? 'The full policy would exceed the deadline. Reduce the attempts or their duration.' :
          attempts !== 3 ? 'Aim for three attempts including the original.' : reserve ? 'All three fit with the reserve included.' :
            'Now include the time for delays and the reply.'}</p>
      </div>
    </div>
  )
}
