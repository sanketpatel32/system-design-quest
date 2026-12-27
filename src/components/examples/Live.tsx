import { useId, useMemo, useRef, useState } from 'react'
import { rng } from '../../lib/fun/fun'

const fmt = new Intl.NumberFormat('en-US')
const limit = 3000

export function RetrySpread() {
  const [span, setSpan] = useState(1)
  const [seed, repeat] = useState(1)
  // Bin one independently chosen delay per client. The mean is not a guarantee about the peak.
  const arrivals = useMemo(() => {
    const rand = rng('reconnect-' + seed)
    const bins = Array<number>(20).fill(0)
    for (let i = 0; i < 50000; i++) {
      const index = Math.floor(rand() * span)
      bins[index] = bins[index]! + 1
    }
    return bins
  }, [span, seed])
  const peak = Math.max(...arrivals)
  const scale = Math.max(peak, limit * 1.2)
  return (
    <div className="card-demo" data-testid="spread-demo">
      <p className="font-bold">50,000 clients lose the feed. Keep each second below 3,000 reconnects.</p>
      <div className="grid grid-cols-4 gap-1 my-2" role="group" aria-label="Spread delays over">
        {[1, 10, 17, 20].map(n =>
          <button key={n} type="button" className="demo-choice" aria-pressed={span === n} onClick={() => setSpan(n)}>{n} s</button>)}
      </div>
      <div className="bg-card p-2 rounded-xl text-sm font-bold">
        <div className="flex justify-between text-dim"><span>First second</span><span>20th second</span></div>
        <div className="flex gap-0.5 relative items-end h-24 my-1 border-b-2 border-rail" aria-hidden>
          {arrivals.map((n, i) =>
            <span key={i} className={'flex-1 rounded-t-sm ' + (n > limit ? 'bg-wrong-ink' : 'bg-teal')}
              style={{ height: n * 100 / scale + '%' }} />)}
          <span className="absolute inset-x-0 border-t-2 border-chalk border-dashed" style={{ bottom: limit * 100 / scale + '%' }} />
        </div>
        <p role="status" aria-atomic="true">
          Mean · {fmt.format(Math.round(50000 / span))}/s over {span} s
          <strong className={'block ' + (peak > limit ? 'text-wrong-ink' : 'text-right-ink')}>Peak · {fmt.format(peak)}/s</strong>
          {peak > limit ? 'Over the dashed limit in ' + arrivals.filter(n => n > limit).length + ' of 20 seconds.' :
            'Every second fits in this run.'}
        </p>
      </div>
      <div className="flex justify-between gap-2 items-center text-sm">
        <span>Run {seed}</span>
        <button type="button" className="btn-text text-teal" onClick={() => repeat(seed + 1)}>Draw new delays</button>
      </div>
      <p className="text-sm">One retry per client. Each draws a delay independently. The chart rescales for the busiest second.</p>
    </div>
  )
}

const first = { version: 7, title: 'Launch' }
const other = { version: 8, title: 'Launch plan' }

export function EditRace() {
  const [server, write] = useState(first)
  const [draft, edit] = useState('July launch')
  const [stage, setStage] = useState<'editing' | 'pending' | 'conflict' | 'done'>('editing')
  const input = useId()
  const title = draft.trim()
  const editing = stage === 'editing'
  const pending = stage === 'pending'
  const conflict = stage === 'conflict'
  const enabled = title && title !== first.title && title !== other.title
  return (
    <div className="card-demo" data-testid="edit-race-demo">
      <p className="font-bold">Both editors opened “Launch” at version 7. Change the title, then decide whose request arrives first.</p>
      <label className="block text-sm mt-2 font-bold" htmlFor={input}>Your draft</label>
      <input id={input} className="field w-full" autoComplete="off" maxLength={50} value={draft}
        readOnly={!editing} onChange={e => edit(e.currentTarget.value)} />
      <div role="status" aria-atomic="true" className="my-2 bg-card p-3 rounded-xl text-sm">
        <p>Your screen · <strong>{pending ? title + ' (saving)' : server.title}</strong></p>
        <p>Server · <strong>v{server.version} · {server.title}</strong></p>
        <p className="mt-2 font-bold">{editing ? enabled ? 'Ready to save with If-Match: "v7".' : 'Enter a distinct title for your edit.' :
          pending ? server === first ? 'The draft is visible before the server has seen it.' : 'Asha saved first. Now deliver your request.' :
          conflict ? '412 · The saved title changed. Your draft is still here. Which title should stay?' :
          server === other ? 'Kept Asha’s title. No second write.' :
          server.version === 9 ? 'You chose to reapply your edit against v8. Saved as v9.' : 'Your version matched. Saved as v8.'}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {editing && <button type="button" className="demo-choice grow" disabled={!enabled} onClick={() => setStage('pending')}>Show my edit</button>}
        {pending && <>
          <button type="button" className="demo-choice grow" disabled={server !== first} onClick={() => write(other)}>Let Asha save first</button>
          <button type="button" className="demo-choice grow" onClick={() => {
            if (server.version === first.version) { write({ version: 8, title }); setStage('done') }
            else setStage('conflict')
          }}>Deliver my request</button>
        </>}
        {conflict && <>
          <button type="button" className="demo-choice grow" onClick={() => setStage('done')}>Keep Asha’s</button>
          <button type="button" className="demo-choice grow" onClick={() => { write({ version: 9, title }); setStage('done') }}>Reapply mine</button>
        </>}
        <button type="button" className="btn-text text-teal text-sm" onClick={() => { write(first); setStage('editing') }}>Restart</button>
      </div>
    </div>
  )
}

const rowHeight = 48
const total = 10000
const visible = 4
const height = visible * rowHeight

export function WindowedList() {
  const viewport = useRef<HTMLDivElement>(null)
  const [offset, scroll] = useState(0)
  const [extra, overscan] = useState(true)
  const before = Math.floor(offset / rowHeight)
  const after = Math.ceil((offset + height) / rowHeight)
  const start = Math.max(0, before - (extra ? 2 : 0))
  const end = Math.min(total, after + (extra ? 2 : 0))
  return (
    <div className="card-demo" data-testid="window-demo">
      <p className="font-bold">Scroll the order list. How many rows are actually in this page?</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Jump to order">
        {[1, 5000, total].map(n =>
          <button type="button" className="demo-choice" key={n} onClick={() => {
            viewport.current?.scrollTo({ top: (n - 1) * rowHeight, behavior: 'instant' })
          }}>{fmt.format(n)}</button>)}
      </div>
      <div ref={viewport} role="region" tabIndex={0} aria-label="Scroll through 10,000 orders" className="bg-card overflow-y-auto rounded-xl"
        style={{ height }} onScroll={e => scroll(Math.min((total - visible) * rowHeight, Math.max(0, e.currentTarget.scrollTop)))}>
        <ol style={{ height: rowHeight * total, position: 'relative' }} role="list">
          {Array.from({ length: end - start }, (_, i) => {
            const row = i + start
            return (
              <li className="absolute inset-x-0 flex items-center justify-between gap-2 px-2 text-sm border-b border-rail"
                style={{ height: rowHeight, top: row * rowHeight }} key={row} aria-posinset={row + 1} aria-setsize={total}>
                <strong>Order {fmt.format(row + 1)}</strong>
                <span className="font-bold text-teal-shadow">₹{100 + row % 90 * 5}</span>
              </li>
            )
          })}
        </ol>
      </div>
      <label className="flex gap-2 items-center cursor-pointer text-sm font-bold min-h-11">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={extra} onChange={e => overscan(e.currentTarget.checked)} />
        Add two rows on each side
      </label>
      <div className="text-sm font-semibold" role="status" aria-atomic="true">
        <p>Visible · {fmt.format(before + 1)}–{fmt.format(after)}</p>
        <p>In the document · {fmt.format(start + 1)}–{fmt.format(end)}</p>
        <strong>{end - start} rows mounted out of 10,000</strong>
      </div>
    </div>
  )
}
