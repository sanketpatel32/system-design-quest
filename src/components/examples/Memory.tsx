import { useState } from 'react'

export function FilePages() {
  const [pages, map] = useState<number[]>([])
  const [cached, warm] = useState(false)
  const [message, report] = useState('Choose a reader. Neither process has this page present yet.')
  // Both processes have mapped the file, but may lack a present page table entry.
  function read(id: number) {
    const name = id === 1 ? 'Editor' : 'Viewer'
    report(name + ' · ' + (pages.includes(id) ? 'No fault. The process can already read this page.' :
      cached ? 'Minor fault. Map the cached page without a storage read.' : 'Major fault. Fetch the page from storage, then map it.'))
    warm(true)
    if (!pages.includes(id)) map([...pages, id])
  }
  return (
    <div className="card-demo" data-testid="file-pages">
      <p className="font-bold">An editor and a viewer both open the same photo read-only. Touch its first page in each process.</p>
      <div className="my-3 grid grid-cols-2 gap-2">
        {['Editor', 'Viewer'].map((name, i) =>
          <button key={name} type="button" className="demo-choice" onClick={() => read(i + 1)}>
            Read in {name}
            <span className="block text-sm font-semibold">{pages.includes(i + 1) ? 'Page present' : 'Page absent'}</span>
          </button>)}
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <strong className="block mb-1">Shared file cache · {cached ? '1 page' : 'Empty'}</strong>
        {message}
      </div>
      <button type="button" className="btn-text text-teal text-sm mt-1" disabled={!cached} onClick={() => {
        warm(false)
        map([])
        report('The kernel reclaimed the clean page. Both readers need it from storage again.')
      }}>Reclaim the cached page</button>
    </div>
  )
}

export function Holes() {
  const [pinned, keep] = useState([3, 6])
  const [size, need] = useState(3)
  const slots = Array.from({ length: 8 }, (_, i) => i + 1)
  const start = slots.find(i => i + size - 1 <= slots.length && !pinned.some(n => n >= i && n < i + size))
  const free = slots.length - pinned.length
  return (
    <div className="card-demo" data-testid="free-blocks">
      <p className="font-bold">A thumbnail needs neighbouring slots. Change its size or close a picture to see where the allocator could put it.</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-extrabold mb-1">Slots needed together</legend>
        <div className="grid grid-cols-3 gap-1">
          {[2, 3, 6].map(n => <button className="demo-choice" key={n} type="button" aria-pressed={n === size} onClick={() => need(n)}>{n}</button>)}
        </div>
      </fieldset>
      <ol className="flex gap-0.5 mt-3 mb-1" aria-label="Proposed placement in memory">
        {slots.map(n => {
          const busy = pinned.includes(n)
          const proposed = start && n >= start && n < start + size
          return <li key={n} className={'flex-1 text-center py-1 rounded-md text-sm font-bold ' +
            (busy ? 'bg-teal-shadow text-card' : proposed ? 'bg-right-wash text-right-ink' : 'bg-card')}>
            {n}<span className="block">{busy ? n === 3 ? 'A' : 'B' : proposed ? '+' : '·'}</span>
          </li>
        })}
      </ol>
      <p className="text-sm text-dim">A and B are open pictures. A plus shows a proposed slot.</p>
      <div className="grid grid-cols-2 gap-1 my-2">
        {[3, 6].map(n => <button type="button" className="demo-choice" key={n}
          onClick={() => keep(pinned.includes(n) ? pinned.filter(i => i !== n) : [...pinned, n])}>
          {pinned.includes(n) ? 'Close ' : 'Reopen '}{n === 3 ? 'A' : 'B'}
        </button>)}
      </div>
      <p className="bg-card rounded-xl p-3 text-sm font-bold" role="status">
        {free} free · {start ? 'Fits in slots ' + start + '–' + (start + size - 1) :
          'No run of ' + size + ' free slots. The gaps are too small.'}
      </p>
    </div>
  )
}

export function Reachable() {
  const [windowOpen, toggle] = useState(true)
  const [recent, bookmark] = useState(true)
  const [trace, collect] = useState(false)
  const alive = windowOpen || recent
  return (
    <div className="card-demo" data-testid="gc-roots">
      <p className="font-bold">A photo points to its preview, which points back. Can you make both eligible for collection?</p>
      <fieldset className="my-2">
        <legend className="text-sm font-extrabold">References from the app</legend>
        <label className="flex gap-2 items-center font-bold text-sm min-h-11 cursor-pointer">
          <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={windowOpen}
            onChange={e => { toggle(e.currentTarget.checked); collect(false) }} />
          Open tab → photo
        </label>
        <label className="flex gap-2 items-center font-bold text-sm min-h-11 cursor-pointer">
          <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={recent}
            onChange={e => { bookmark(e.currentTarget.checked); collect(false) }} />
          Recent files → preview
        </label>
      </fieldset>
      <div className="bg-card rounded-xl p-3">
        <div aria-hidden className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 font-bold text-center text-sm">
          {['Photo', '⇄', 'Preview'].map((s, i) => i === 1 ? <span key={s} className="text-xl">{s}</span> :
            <span key={s} className={'p-2 rounded-lg ' + (trace ? alive ? 'bg-teal-shadow text-card' : 'bg-paper-3 text-dim line-through' : 'bg-sky-wash')}>
              {s}
            </span>)}
        </div>
        <p className="mt-2 text-sm" role="status">{!trace ? 'Trace references from the app to see which objects it can still reach.' :
          !alive ? 'Both can be reclaimed. Their cycle has no path from a root.' :
            windowOpen && recent ? 'Both are reachable directly. Try closing the tab.' :
              windowOpen ? 'The tab keeps the photo, which keeps the preview.' : 'The recent files list keeps the preview, which keeps the photo.'}</p>
      </div>
      <button className="demo-choice w-full mt-2" type="button" onClick={() => collect(!trace)}>
        {trace ? 'Hide trace' : 'Trace from roots'}
      </button>
    </div>
  )
}

export function GcBudget() {
  const [heap, reserve] = useState(2000)
  const [live, retain] = useState(1000)
  const space = heap - live
  return (
    <div className="card-demo" data-testid="gc-budget">
      <p className="font-bold">The app creates 500 MB of objects per second. Give it four seconds between collections while keeping the total within 4,000 MB.</p>
      {[{ name: 'Heap limit', value: heap, change: reserve, max: 4000 },
        { name: 'Live after collection', value: live, change: retain, max: 2000 }].map(row => (
        <label key={row.name} className="block font-bold text-sm mt-2">{row.name} · {row.value} MB
          <input type="range" className="sdq-range w-full block" min={500} max={row.max} step={250} value={row.value}
            aria-valuetext={row.value + ' MB'} onChange={e => row.change(e.currentTarget.valueAsNumber)}
            style={{ '--fill': (row.value - 500) / (row.max - 500) * 100 + '%' } as React.CSSProperties} />
        </label>
      ))}
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        <p>Heap + 500 MB outside it · {heap + 500} MB</p>
        <div className="rounded-full overflow-hidden h-4 my-2 bg-rail flex *:shrink-0" aria-hidden>
          <span className="bg-teal-shadow" style={{ width: Math.min(heap, live) / 40 + '%' }} />
          <span className="bg-sky-edge" style={{ width: Math.max(0, space) / 40 + '%' }} />
          <span className="bg-gold-ink-2" style={{ width: '12.5%' }} />
        </div>
        <p>{space > 0 ? space + ' MB to fill · ' + space / 500 + ' s between collections' : 'Live data leaves no space for the next object.'}</p>
        <strong>{heap > 3500 ? 'The container budget is too small for this plan.' :
          space >= 2000 ? 'Both targets met in this model.' : 'Leave at least 2,000 MB above live data.'}</strong>
      </div>
      <p className="mt-2 text-sm text-dim">Simple model with no collection time. Each collection starts when the heap fills.</p>
    </div>
  )
}
