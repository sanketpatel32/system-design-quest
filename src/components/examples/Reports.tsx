import { useId, useState } from 'react'
import type { LessonCard } from '../../content/types'

function time(seconds: number) {
  const two = (value: number) => String(value).padStart(2, '0')
  return [12 + Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(two).join(':')
}

export function RefreshAge() {
  const [interval, schedule] = useState(10)
  const [now, move] = useState(11 * 60 + 59)
  const id = useId()
  // Refreshes start on the hour, read one snapshot and take two minutes.
  const period = interval * 60
  const read = Math.floor((now - 120) / period) * period
  const inProgress = now >= read + period
  const refund = 3 * 60
  return (
    <div className="card-demo" data-testid="refresh-demo">
      <p className="font-bold">A ₹200 refund arrives at 12:03. A refresh takes two minutes. When does the chart catch up?</p>
      <fieldset className="my-2">
        <legend className="text-sm font-extrabold mb-1">Start a refresh every</legend>
        <div className="grid grid-cols-3 gap-1">
          {[5, 10, 15].map(n => <button key={n} type="button" className="demo-choice"
            aria-pressed={interval === n} onClick={() => schedule(n)}>{n} min</button>)}
        </div>
      </fieldset>
      <label htmlFor={id} className="text-sm font-bold tabular-nums">Check the chart at {time(now)}</label>
      <input id={id} type="range" min={120} max={1200} className="sdq-range block w-full" value={now}
        aria-valuetext={time(now)} style={{ '--fill': (now - 120) / 1080 * 100 + '%' } as React.CSSProperties}
        onChange={event => move(event.currentTarget.valueAsNumber)} />
      <div role="status" className="bg-card p-3 rounded-xl text-sm tabular-nums" aria-atomic="true">
        <div className="grid grid-cols-2 gap-2 mb-2">
          {['Sales ledger', 'Chart'].map((name, i) => <p key={name} className="font-bold">{name}
            <strong className="block font-display text-lg">{(i ? read : now) < refund ? '₹900' : '₹700'}</strong>
          </p>)}
        </div>
        <p>Chart data as of {time(read)}</p>
        <p>Age · {Math.floor((now - read) / 60)} min {(now - read) % 60} s</p>
        <p className="mt-2 font-bold">{inProgress ? 'Refresh running. Readers see the previous result.' :
          now < refund ? 'The original sale is still in both.' :
          read < refund ? 'The refund missed the last snapshot.' : 'The chart now includes the refund.'}</p>
      </div>
      <div className="flex flex-wrap gap-2 mt-2">
        <button type="button" className="demo-choice grow" onClick={() => move(period + 119)}>Just before publishing</button>
        <button type="button" className="demo-choice grow" onClick={() => move(period + 120)}>At publication</button>
      </div>
    </div>
  )
}

export function DiskBudget() {
  const [indexes, choose] = useState(3)
  const [fill, setFill] = useState(90)
  const [copies, replicate] = useState(1)
  const id = useId()
  const table = 50
  const leaves = indexes * 10 / (fill / 100)
  const total = (table + leaves) * copies
  return (
    <div className="card-demo" data-testid="disk-demo">
      <p className="font-bold">500 million orders at 100 bytes each. Can you keep two copies with three indexes under 180 GB?</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        <label className="text-sm font-bold">Indexes
          <select className="field block min-h-11 w-full !bg-card" value={indexes} onChange={e => choose(Number(e.currentTarget.value))}>
            {[0, 1, 2, 3, 4].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Copies in total
          <select className="field block min-h-11 w-full !bg-card" value={copies} onChange={e => replicate(Number(e.currentTarget.value))}>
            {[1, 2, 3].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <label className="text-sm font-bold" htmlFor={id}>Leaf pages filled to {fill}%</label>
      <input type="range" id={id} className="sdq-range block w-full" value={fill} min={50} max={100} step={5}
        aria-valuetext={fill + '%'} onChange={e => setFill(e.currentTarget.valueAsNumber)}
        style={{ '--fill': 2 * (fill - 50) + '%' } as React.CSSProperties} />
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card font-bold text-sm tabular-nums">
        <p>One copy · 50 GB table + {leaves.toFixed(1)} GB indexes</p>
        <div className="my-2 space-y-1" aria-hidden>
          {Array.from({ length: copies }, (_, i) => <div className="rounded-md overflow-hidden bg-rail h-4 flex" key={i}>
            <div className="bg-teal-shadow" style={{ width: table / 130 * 100 + '%' }} />
            <div className="bg-flame-ink" style={{ width: leaves / 130 * 100 + '%' }} />
          </div>)}
        </div>
        <p className="font-extrabold">{total.toFixed(1)} GB total · {total < 180 ? 'Under 180 GB' : 'At or above 180 GB'}</p>
        {copies !== 2 || indexes !== 3 ? 'Try two copies with three indexes each.' :
          total < 180 ? 'The estimate fits. How far can page occupancy fall?' : 'Less room used per page means more pages for the same entries.'}
      </div>
      <p className="mt-2 text-sm text-dim">Assume 20 bytes per index entry. This estimate leaves out internal pages, logs, backups and spare capacity.</p>
    </div>
  )
}

export function RecentPages({ card }: { card: LessonCard }) {
  const albums = card.id === 't17-c3'
  const [history, request] = useState<string[]>([])
  const [isolate, protect] = useState(false)
  const cache = ['A', 'B', 'C']
  let result = 'A is most recent. Open C and then D. Which entry disappears?'
  let misses = 0
  for (const key of history) {
    if (key === 'Scan' && isolate) {
      misses += 3
      result = 'Read D, E and F in a separate slot. The three regular pages stay in memory.'
      continue
    }
    for (const page of key === 'Scan' ? ['D', 'E', 'F'] : [key]) {
      const pos = cache.indexOf(page)
      const evicted = cache.splice(pos < 0 ? 2 : pos, 1)[0]
      cache.unshift(page)
      if (pos < 0) misses++
      result = pos < 0 ? 'Miss · ' + page + ' replaces ' + evicted + '.' :
        'Hit · ' + page + ' is now the most recent.'
    }
    if (key === 'Scan') result = 'The report filled the cache. Try reading A again.'
  }
  return (
    <div className="card-demo" data-testid="recent-pages">
      <p className="font-bold">{albums ? 'Open a cover. Watch the most recently used one move left.' :
        'A, B and C are the busy pages. A report needs D, E and F once. What happens on the next request for A?'}</p>
      {!albums && <label className="my-1 flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={isolate}
          onChange={e => protect(e.currentTarget.checked)} />
        Replay with a separate slot for the report
      </label>}
      <div className="rounded-xl bg-card p-3 my-2 text-sm" role="status" aria-atomic="true">
        <div className="flex justify-between text-dim font-bold"><span>Most recent</span><span>First to go</span></div>
        <ol className="my-2 grid grid-cols-3 gap-2">
          {cache.map((key, i) => <li key={key} className={'text-center font-display p-2 rounded-lg ' +
            (i === 0 ? 'bg-teal-shadow text-card' : 'bg-paper-2')}>{key}</li>)}
        </ol>
        <p className="font-bold">{history.length || albums ? result : 'Run the report and check which pages stayed.'}</p>
        <p className="mt-1">Misses since start · {misses}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(albums ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'Scan']).map(key => <button type="button" key={key}
          className="demo-choice min-w-11 grow"
          onClick={() => request([...history, key])}>{key === 'Scan' ? 'Run report' : key}</button>)}
      </div>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <button type="button" className="btn-text text-teal" disabled={!history.length} onClick={() => request(history.slice(0, -1))}>Undo</button>
        <button type="button" className="btn-text text-teal" onClick={() => request([])}>Start again</button>
      </div>
    </div>
  )
}
