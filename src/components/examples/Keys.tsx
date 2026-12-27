import { useId, useState } from 'react'

/** A root with four children, then five leaves of five entries per branch. */
export function IndexPath() {
  const [target, setTarget] = useState(42)
  const [depth, reach] = useState(0)
  const [miss, reject] = useState('')
  const widths = [25, 5, 1]
  const id = useId()
  function restart(order: number) {
    setTarget(order)
    reach(0)
    reject('')
  }
  return (
    <div className="card-demo @container" data-testid="index-path">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <label className="font-extrabold" htmlFor={id}>Find order</label>
        <select id={id} value={target} className="field !bg-card min-h-11" onChange={e => restart(Number(e.currentTarget.value))}>
          {[42, 1, 75, 100].map(n => <option key={n} value={n}>#{n}</option>)}
        </select>
      </div>
      {widths.slice(0, depth + 1).map((size, i) => {
        const parent = widths[i - 1] ?? 100
        const first = Math.floor((target - 1) / parent) * parent + 1
        return (
          <fieldset key={i} className="mt-3">
            <legend className="font-bold text-sm mb-1">{i + 1} · {['Root page', 'Branch page', 'Leaf page'][i]}</legend>
            <div className={size === 25 ? 'grid grid-cols-2 @[18rem]:grid-cols-4 gap-1' :
              size === 5 ? 'flex gap-1 flex-wrap' : 'grid grid-cols-5 gap-1'}>
              {Array.from({ length: parent / size }, (_, j) => {
                const start = first + j * size, end = start + size - 1
                const label = size > 1 ? start + '–' + end : '#' + start
                const match = start <= target && target <= end
                return (
                  <button type="button" key={start} className="demo-choice grow tabular-nums !px-1"
                    aria-pressed={i < depth && match} onClick={() => {
                      if (match) { reach(Math.max(i + 1, depth)); reject('') }
                      else { reach(i); reject(label + (target < start ? ' comes after ' : ' comes before ') + target + '. Try another entry.') }
                    }}>{label}</button>
                )
              })}
            </div>
          </fieldset>
        )
      })}
      <p className="mt-3 rounded-xl bg-card p-3 text-sm font-bold" role="status">{miss ||
        (depth === 3 ? 'Found order ' + target + ' in three index pages. Follow its row pointer for the full receipt.' :
          depth === 2 ? 'You’ve reached a leaf. Pick the exact entry for order ' + target + '.' :
            'Choose the range that contains ' + target + '. Only that branch needs another read.')}</p>
    </div>
  )
}

const inserts = {
  Ordered: [7, 7, 7, 7, 8, 8, 8, 8],
  Scattered: [7, 2, 5, 8, 2, 4, 5, 7],
}

export function LeafCache() {
  const [order, change] = useState<keyof typeof inserts>('Scattered')
  const [capacity, setSize] = useState(2)
  const [step, advance] = useState(0)
  const pattern = inserts[order]
  const cache: number[] = []
  const hits = pattern.slice(0, step).map(page => {
    const index = cache.indexOf(page)
    if (index >= 0) cache.splice(index, 1)
    cache.unshift(page)
    cache.splice(capacity)
    return index >= 0
  })
  return (
    <div className="card-demo" data-testid="leaf-cache">
      <p className="font-bold">Eight inserts. Which leaf pages can stay in memory?</p>
      <div className="grid grid-cols-2 gap-2 mt-2" role="group" aria-label="Insert order">
        {Object.keys(inserts).map(key => <button key={key} type="button" className="demo-choice"
          aria-pressed={order === key} onClick={() => change(key as keyof typeof inserts)}>{key}</button>)}
      </div>
      <fieldset className="mt-2">
        <legend className="text-sm font-bold">Space for leaf pages</legend>
        <div className="grid grid-cols-4 gap-1 mt-1">
          {[1, 2, 4, 8].map(n => <button className="demo-choice" key={n} type="button" aria-pressed={n === capacity}
            onClick={() => setSize(n)}>{n}</button>)}
        </div>
      </fieldset>
      <p className="mt-3 text-sm font-bold">Leaf page per insert</p>
      <ol className="grid grid-cols-8 gap-1 my-2 tabular-nums">
        {pattern.map((n, i) => <li key={i} className={'rounded-md text-center font-extrabold py-1 ' +
          (hits[i] === undefined ? 'bg-card' : hits[i] ? 'bg-right-wash text-right-ink' : 'bg-teal-shadow text-card')}>
          {n}
          <span className="block text-xs">{hits[i] === undefined ? '·' : hits[i] ? 'Hit' : 'I/O'}</span>
        </li>)}
      </ol>
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p>In memory · {cache.join(', ') || 'empty'}</p>
        <p>{step - hits.filter(Boolean).length} storage reads · {hits.filter(Boolean).length} cache hits</p>
        <p className="mt-1 text-dim">{step < 8 ? 'Next insert uses page ' + pattern[step] + '.' :
          'Switch the order or capacity to replay all eight.'}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <button className="demo-choice" type="button" onClick={() => advance((step + 1) % 9)}>{step === 8 ? 'Start again' : 'Next insert'}</button>
        <button className="demo-choice" type="button" onClick={() => advance(8)}>Run all eight</button>
      </div>
      <p className="mt-2 text-sm text-dim">These sample traces start cold and evict the least recently used page. I/O means the page had to come from storage.</p>
    </div>
  )
}

export function WorkerIds() {
  const [worker, setWorker] = useState(7)
  const [ms, setMs] = useState(1200)
  const [sequence, increment] = useState(0)
  const same = worker === 7 && ms === 1200 && sequence === 0
  return (
    <div className="card-demo" data-testid="worker-ids">
      <p className="font-bold">A worker issued one ID. Its clock steps back and its counter restarts. Can you spot a repeat?</p>
      <div className="grid grid-cols-3 gap-1 mt-3">
        {[
          { name: 'Time (ms)', value: ms, set: setMs, options: [1199, 1200, 1201] },
          { name: 'Worker', value: worker, set: setWorker, options: [7, 8] },
          { name: 'Counter', value: sequence, set: increment, options: [0, 1] },
        ].map(({ name, value, set, options }) => <label key={name} className="text-sm font-bold">{name}
          <select className="field !bg-card block min-h-11 !px-1 w-full mt-1" value={value} onChange={e => set(Number(e.currentTarget.value))}>
            {options.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>)}
      </div>
      <div className="mt-3 bg-card rounded-xl p-3 text-sm font-bold" role="status" aria-atomic="true">
        <p>Issued · <code>1200 / 7 / 0</code></p>
        <p>Candidate · <code>{ms} / {worker} / {sequence}</code></p>
        <p className="mt-2">{same ? 'Duplicate. All three fields match.' : ms < 1200 ?
          'Different ID, but it sorts before the earlier event.' :
            'Different from the first ID. Each worker must still track which counters it has already used.'}</p>
      </div>
    </div>
  )
}

export function HeapVisits() {
  const [include, cover] = useState(false)
  const [total, request] = useState(true)
  const [fresh, touched] = useState([1, 3])
  const covered = include || !total
  const reads = covered ? fresh.length : 5
  return (
    <div className="card-demo" data-testid="heap-demo">
      <p className="font-bold">One customer, five rows on five table pages. Get the page visits down to zero.</p>
      <div className="grid gap-1 mt-2">
        <label className="text-sm min-h-11 flex gap-2 items-center cursor-pointer font-bold">
          <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={total}
            onChange={e => request(e.currentTarget.checked)} />
          Show the order total alongside its date
        </label>
        <label className="text-sm min-h-11 flex gap-2 items-center cursor-pointer font-bold">
          <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={include}
            onChange={e => cover(e.currentTarget.checked)} />
          Add total to the index with INCLUDE
        </label>
      </div>
      <p className="my-2 text-sm">Toggle a page between recently written and all-visible.</p>
      <div className="grid grid-cols-5 gap-1" role="group" aria-label="Recently written pages">
        {[0, 1, 2, 3, 4].map(i => {
          const dirty = fresh.includes(i)
          return <button type="button" key={i} className="demo-choice !px-0.5" aria-pressed={dirty}
            aria-label={'Recent write on page ' + (i + 1)}
            onClick={() => touched(dirty ? fresh.filter(n => i !== n) : [...fresh, i])}>
            {i + 1}<span className="block text-xs">{dirty ? 'New' : 'Set'}</span>
          </button>
        })}
      </div>
      <div className="bg-card rounded-xl p-3 mt-3 text-sm" role="status" aria-atomic="true">
        <strong className="block">{covered ? 'Covered' : 'Total missing'} · {reads} heap {reads === 1 ? 'visit' : 'visits'}</strong>
        {!covered ? 'Read the table for each total. The visibility map cannot provide a missing value.' :
          reads ? 'Read the recently changed pages to check which rows are visible.' :
            'All the values are in the index. The map lets this scan skip the table.'}
      </div>
      <button type="button" className="btn-text text-teal text-sm !px-0 mt-1" onClick={() => touched([])}>
        Mark all pages visible after vacuum
      </button>
    </div>
  )
}

export function BlockRange() {
  const [mixed, scatter] = useState(false)
  const [day, find] = useState(4)
  const blocks = mixed ? [[1, 6, 9], [2, 4, 8], [3, 5, 7]] : [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
  const overlaps = blocks.map(b => day >= b[0]! && day <= b[2]!)
  const reads = overlaps.filter(Boolean).length
  return (
    <div className="card-demo" data-testid="block-range">
      <p className="font-bold">Keep the same nine events. Change where the rows sit on disk.</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        <button type="button" className="demo-choice" aria-pressed={!mixed} onClick={() => scatter(false)}>In date order</button>
        <button type="button" className="demo-choice" aria-pressed={mixed} onClick={() => scatter(true)}>Mixed dates</button>
      </div>
      <label className="block font-bold text-sm">Find events on day {day}
        <input type="range" className="sdq-range block w-full" min={1} max={9} value={day} onChange={e => find(e.currentTarget.valueAsNumber)}
          style={{ '--fill': (day - 1) / 8 * 100 + '%' } as React.CSSProperties} />
      </label>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm tabular-nums">
        {blocks.map((range, i) => <div className="flex flex-wrap items-center gap-1.5 mb-1.5" key={i}>
          <strong className="me-auto">Days {range[0]}–{range[2]}</strong>
          {range.map(n => <span className={'rounded-md size-6 grid place-items-center ' +
            (n === day ? 'bg-teal-shadow text-card' : 'bg-paper-2')} key={n}>{n}</span>)}
          <strong className="ms-1 w-10">{overlaps[i] ? 'Read' : 'Skip'}</strong>
        </div>)}
        <strong>{reads} of 3 ranges read · 1 match</strong>
        <p className="mt-1">{reads === 1 ? 'Two summaries rule out day ' + day + ' before reading their rows.' :
          'The low and high dates overlap. Several ranges might contain the day, so the scan checks their rows.'}</p>
      </div>
    </div>
  )
}
