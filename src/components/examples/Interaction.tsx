import { useEffect, useId, useRef, useState } from 'react'
import { fmt } from '../../lib/interactive/models'

export function ReserveSpace() {
  const [reserved, reserve] = useState(false)
  const [loaded, show] = useState(false)
  return (
    <div className="card-demo" data-testid="reserve-demo">
      <p className="font-bold">Keep the line marked “Next train” level with the arrow when the notice arrives.</p>
      <label className="flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={reserved}
          onChange={e => { reserve(e.currentTarget.checked); show(false) }} />
        Reserve 56 px and replay
      </label>
      <div className="relative rounded-xl bg-card p-3 ps-8 text-sm min-h-40 font-extrabold">
        <span className="absolute left-2 text-teal-shadow text-lg leading-10" aria-hidden
          style={{ top: reserved ? 'calc(0.75rem + 56px)' : '0.75rem' }}>→</span>
        {(loaded || reserved) && <div className={`grid place-items-center rounded-lg text-center h-[56px] ${loaded ?
          'text-gold-ink-2 bg-gold-soft' : 'text-dim border-2 border-dashed border-rail'}`}>
          {loaded ? 'Platform 4 closed' : 'Reserved'}
        </div>}
        <p className="leading-10 border-b border-rail">Next train</p>
        <p className="mt-2 text-teal-shadow">08:45 · Thane</p>
      </div>
      <p role="status" className="text-sm font-bold mt-2">{loaded ? `Movement · ${reserved ? '0' : '56'} px` : 'Waiting for the notice'}</p>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => show(!loaded)}>{loaded ? 'Replay' : 'Show notice'}</button>
    </div>
  )
}

type Matches = { prefix: string; count: number; sample: string[] }

export function WorkerFilter() {
  const worker = useRef<Worker | null>(null)
  const [prefix, enter] = useState('32')
  const [result, reply] = useState<Matches>()
  const [failed, fail] = useState(false)
  const id = useId()
  useEffect(() => {
    // Construction errors go to the card's error boundary. Errors after
    // startup are delivered by the worker and can be shown in place.
    const thread = new Worker(new URL('./orders.worker.ts', import.meta.url), { type: 'module' })
    worker.current = thread
    thread.onmessage = (event: MessageEvent<Matches>) => { fail(false); reply(event.data) }
    thread.onerror = () => fail(true)
    return () => { thread.terminate(); worker.current = null }
  }, [])
  useEffect(() => { worker.current?.postMessage(prefix) }, [prefix])
  return (
    <div className="card-demo" data-testid="worker-demo">
      <label htmlFor={id} className="font-bold">Search 50,000 order numbers</label>
      <p className="text-sm mb-2">Numbers run from 10000 to 59999. Enter up to five starting digits.</p>
      <input type="text" inputMode="numeric" autoComplete="off" id={id} maxLength={5} className="field w-full" value={prefix}
        onChange={e => enter(e.currentTarget.value.replace(/\D/g, ''))} />
      <p className="my-2 text-sm font-bold">Page → Worker · {prefix || 'Empty prefix'}</p>
      <div className="p-3 bg-card rounded-xl text-sm font-semibold min-h-24" role="status" aria-atomic="true">
        {failed ? 'The worker couldn’t start. It normally sends the count and up to three order numbers back to this page.' :
          result?.prefix === prefix ? <>
            <strong>Worker → Page · {fmt(result.count)} {result.count === 1 ? 'match' : 'matches'}</strong>
            <p className="my-1 font-mono">{result.sample.join(' · ') || 'No examples'}</p>
            <p>Only the count and a short preview need to come back.</p>
          </> : 'Waiting for the worker…'}
      </div>
    </div>
  )
}

export function LayerCost() {
  const [density, choose] = useState(2)
  const [cards, change] = useState(400)
  const one = 300 * 200 * density ** 2 * 4
  return (
    <div className="card-demo" data-testid="layers-demo">
      <p className="font-bold">Each card is 300 × 200 CSS pixels. Estimate one full bitmap per layer at four bytes per device pixel.</p>
      <p className="mt-2 text-sm font-bold">Screen density</p>
      <div className="grid grid-cols-3 gap-1 my-1" role="group" aria-label="Device pixel ratio">
        {[1, 2, 3].map(n =>
          <button type="button" className="demo-choice" key={n} aria-pressed={density === n} onClick={() => choose(n)}>{n}×</button>)}
      </div>
      <p className="mt-2 text-sm font-bold">Cards with separate layers</p>
      <div className="grid grid-cols-3 gap-1 my-1" role="group" aria-label="Layers">
        {[1, 20, 400].map(n =>
          <button type="button" className="demo-choice" key={n} aria-pressed={cards === n} onClick={() => change(n)}>{n}</button>)}
      </div>
      <div className="bg-card rounded-xl mt-3 p-3 text-sm font-semibold" role="status">
        <p>{300 * density} × {200 * density} pixels per bitmap</p>
        <div className="grid grid-cols-[repeat(20,1fr)] gap-0.5 my-2" aria-hidden>
          {Array.from({ length: 20 }, (_, i) =>
            <span key={i} className="block rounded-sm bg-rail h-5 overflow-hidden">
              <span className="block bg-teal-shadow h-full" style={{ height: Math.max(0, Math.min(20, cards - 20 * i)) * 5 + '%' }} />
            </span>)}
        </div>
        <p>{cards} × {fmt(one / 1e6, 2)} MB = <strong>{fmt(cards * one / 1e6, 2)} MB</strong></p>
      </div>
      <p className="mt-2 text-sm">This is a size estimate. No layers are allocated by this calculation.</p>
    </div>
  )
}

const keepers = [
  ['Resize listener', 'Remove listener'],
  ['Refresh timer', 'Stop timer'],
  ['Cache entry', 'Evict entry'],
] as const

export function Retainers() {
  const [paths, setPaths] = useState([true, true, true])
  const count = paths.filter(Boolean).length
  return (
    <div className="card-demo" data-testid="retainers-demo">
      <p className="font-bold">You closed the order panel. Trace the three references still keeping its 3 MB of data alive.</p>
      <div className="my-2 grid gap-2">
        {keepers.map(([name, action], i) =>
          <div key={name} className="flex items-center flex-wrap gap-1 justify-between rounded-xl p-2 bg-card">
            <p className="text-sm font-extrabold">{name}<span className="block text-dim">{paths[i] ? '→ Panel' : 'Released'}</span></p>
            <button type="button" className="demo-choice" disabled={!paths[i]}
              onClick={() => setPaths(paths.map((v, k) => i === k ? false : v))}>{action}</button>
          </div>)}
      </div>
      <p className="text-sm font-bold" role="status">
        {count ? count + (count === 1 ? ' path remains. ' : ' paths remain. ') + 'The same 3 MB is still reachable.' :
          'No paths remain. The data is eligible for collection. The browser chooses when to reclaim it.'}
      </p>
      <button type="button" className="btn-text text-teal text-sm" disabled={count === 3} onClick={() => setPaths([true, true, true])}>Reset the model</button>
    </div>
  )
}
