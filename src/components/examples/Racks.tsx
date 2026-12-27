import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const spines = [1, 2, 3, 4]
export function Uplinks() {
  const [offline, disable] = useState<number[]>([])
  const [rate, change] = useState(280)
  const active = spines.length - offline.length
  const capacity = active * 100
  const utilisation = capacity ? rate / capacity * 100 : 0
  return (
    <div className="card-demo" data-testid="uplinks-demo">
      <p className="font-bold">Turn spines off or on. Can the backup keep moving between racks?</p>
      <div className="mt-3 bg-card rounded-xl px-2 py-3 text-center font-bold text-sm">
        <p>Spines · 100 Gbit/s each</p>
        <div className="grid grid-cols-4 gap-1 mt-2" role="group" aria-label="Active spines">
          {spines.map(n => (
            <button key={n} type="button" className="demo-choice !px-1" aria-label={'Spine ' + n}
              aria-pressed={!offline.includes(n)}
              onClick={() => disable(offline.includes(n) ? offline.filter(i => i !== n) : [...offline, n])}>
              S{n}<span className="block text-xs">{offline.includes(n) ? 'Off' : 'On'}</span>
            </button>
          ))}
        </div>
        <svg viewBox="0 0 320 75" className="w-full h-[74px]" preserveAspectRatio="none" aria-hidden>
          {spines.map(n => <path key={n} d={'M80 75L' + (n * 80 - 40) + ' 0L240 75'}
            stroke={offline.includes(n) ? 'var(--color-rail)' : 'var(--color-teal-shadow)'}
            strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke" strokeDasharray={offline.includes(n) ? '3 5' : undefined} />)}
        </svg>
        <div className="grid grid-cols-2 gap-1.5 text-teal-shadow mb-1">
          <p className="bg-sky-wash p-2 rounded-lg">Leaf 3</p>
          <p className="bg-sky-wash p-2 rounded-lg">Leaf 17</p>
        </div>
      </div>
      <label className="font-bold text-sm block mt-2">Traffic leaving rack 3 · {rate} Gbit/s
        <input type="range" className="sdq-range block w-full" min={40} max={400} step={10}
          value={rate} aria-valuetext={rate + ' gigabits per second'} style={{ '--fill': (rate - 40) / 3.6 + '%' } as React.CSSProperties}
          onChange={e => change(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        <p>{active} active · {capacity} Gbit/s available</p>
        <p>{!active ? 'No route between the racks.' : rate > capacity ? (rate - capacity) + ' Gbit/s over capacity.' :
          fmt(utilisation, 1) + '% used with evenly spread traffic.'}</p>
      </div>
    </div>
  )
}

const cities = ['Pune', 'Surat', 'Delhi']
export function EdgeCopies() {
  const [shield, enable] = useState(true)
  const [{ site, locations, count, hit }, record] = useState({
    site: undefined as number | undefined, locations: new Set<number>(), count: 0, hit: false,
  })
  const via = !hit && shield && count > 1
  const reads = shield ? Math.min(1, count) : locations.size
  function ask(i: number) {
    record({ site: i, locations: new Set(locations).add(i), count: count + 1, hit: locations.has(i) })
  }
  return (
    <div className="card-demo" data-testid="edge-copies">
      <p className="font-bold">Ask for the same public banner twice in Pune, then from a new city.</p>
      <div className="grid grid-cols-3 gap-1 mt-2" role="group" aria-label="Request from city">
        {cities.map((city, i) =>
          <button type="button" className="demo-choice !px-1" key={city} onClick={() => ask(i)}>{city}</button>)}
      </div>
      <label className="min-h-11 flex gap-2 items-center font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={shield}
          onChange={e => enable(e.currentTarget.checked)} /> Share an origin shield
      </label>
      <div className="bg-card rounded-xl p-3 text-sm font-bold" role="status" aria-atomic="true">
        {site !== undefined ? <p className="mb-2 text-teal-shadow">Request {count} · {cities[site]} edge {hit ? 'hit' : 'miss'}</p> :
          <p className="mb-2 text-dim">No requests yet. Caches are empty.</p>}
        <ul aria-label="Edge copies" className="grid grid-cols-3 gap-1">
          {cities.map((city, i) =>
            <li key={city} className={'p-1 text-center rounded-lg ' + (locations.has(i) ? 'bg-teal-shadow text-card' : 'bg-paper-2 text-dim')}>
              <span className="block text-xs">{city}</span>{locations.has(i) ? 'Saved' : '—'}
            </li>)}
        </ul>
        <p className="mt-3">{shield ? 'Shield · ' + (count ? 'Saved' : 'Empty') : 'No shield'}</p>
        <p>Origin fetches · {reads}</p>
        {site !== undefined && <p className="mt-2">{hit ? 'The edge already had this banner.' : via ?
          'The shield supplies its copy to another edge.' : 'The origin supplies a new copy.'}</p>}
      </div>
      <p className="text-sm text-dim mt-2">Changing the shield replays the visits in order. The banner stays fresh throughout.</p>
    </div>
  )
}
