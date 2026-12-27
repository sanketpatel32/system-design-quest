import { useId, useState } from 'react'

function Costs({ a, b, names, unit }: { a: number; b: number; names: [string, string]; unit: string }) {
  return (
    <div className="mb-2 space-y-2 tabular-nums">
      {[a, b].map((n, i) =>
        <div key={i}>
          <p className="flex flex-wrap justify-between gap-x-2">{names[i]}<strong>{n.toLocaleString('en-GB')} {unit}</strong></p>
          <div className="mt-1 rounded-lg bg-rail overflow-hidden h-3" aria-hidden>
            <div className={'h-full ' + (i ? 'bg-flame-ink' : 'bg-teal-shadow')} style={{ width: n / Math.max(a, b, 1) * 100 + '%' }} />
          </div>
        </div>)}
    </div>
  )
}

export function ColumnPair() {
  const [state, size] = useState(10)
  const [linked, setLinked] = useState(false)
  const id = useId()
  const city = 1000
  const prediction = linked ? city : city * state / 100
  return (
    <div className="card-demo" data-testid="column-pair">
      <p className="font-bold">1,000 of 100,000 addresses are in Mysuru. All 1,000 list Karnataka. How many match both filters?</p>
      <label className="block text-sm font-bold mt-3" htmlFor={id}>Share of all addresses in Karnataka · {state}%</label>
      <input type="range" id={id} min={1} max={100} value={state} className="sdq-range block w-full" aria-valuetext={state + '%'}
        style={{ '--fill': (state - 1) / 99 * 100 + '%' } as React.CSSProperties} onChange={e => size(e.currentTarget.valueAsNumber)} />
      <label className="flex gap-2 min-h-11 mb-2 items-center cursor-pointer text-sm font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={linked}
          onChange={e => setLinked(e.currentTarget.checked)} />
        Use the known city and state relationship
      </label>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm">
        <Costs a={prediction} b={city} names={['Estimate', 'Actual']} unit="rows" />
        {linked ? 'In these records Mysuru already implies Karnataka. The second filter excludes no additional rows.' :
          'Assuming independence gives 1,000 × ' + state + '%. Changing the rest of the state’s addresses affects this estimate even when the city stays the same.'}
      </div>
      <p className="text-sm text-dim mt-2">This model assumes a perfect dependency. Real statistics come from a sample.</p>
    </div>
  )
}

export function ReusePlan() {
  const [small, mix] = useState(70)
  const [scan, choose] = useState(true)
  const id = useId()
  const same = scan ? 100 * 40 : small + (100 - small) * 120
  const custom = small + (100 - small) * 40 + 100 * 2
  return (
    <div className="card-demo" data-testid="reuse-plan">
      <p className="font-bold">100 reports. A scan costs 40 ms. The index costs 1 ms for a small region and 120 ms for a large one.</p>
      <label className="block text-sm font-bold mt-3" htmlFor={id}>Small-region reports · {small} of 100</label>
      <input type="range" id={id} min={0} max={100} value={small} className="sdq-range block w-full"
        style={{ '--fill': small + '%' } as React.CSSProperties} onChange={e => mix(e.currentTarget.valueAsNumber)} />
      <fieldset className="mb-3">
        <legend className="text-sm font-bold mb-1">Plan to reuse</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="demo-choice" aria-pressed={scan} onClick={() => choose(true)}>Scan</button>
          <button type="button" className="demo-choice" aria-pressed={!scan} onClick={() => choose(false)}>Index</button>
        </div>
      </fieldset>
      <div role="status" aria-atomic="true" className="bg-card p-3 rounded-xl text-sm">
        <Costs a={same} b={custom} names={['Reuse one plan', 'Plan per region']} unit="ms" />
        <strong>{same === custom ? 'Same total' : (same > custom ? 'Custom plans save ' : 'Reuse saves ') +
          Math.abs(same - custom).toLocaleString('en-GB') + ' ms'}</strong>
        <p>Custom planning adds 2 ms each time and picks the faster method for each region. Reuse starts with a cached plan.</p>
      </div>
    </div>
  )
}

export function FixedPlan() {
  const [percent, set] = useState(1)
  const [pinned, pin] = useState(true)
  const id = useId()
  // 2,000,000 rows × fraction × 0.1 ms per match, in seconds.
  const index = percent * 2
  const scan = 10
  const useIndex = pinned || index <= scan
  return (
    <div className="card-demo" data-testid="fixed-plan">
      <p className="font-bold">Two million rows. Replaying the report costs 0.1 ms per match through the index, or 10 seconds for a scan.</p>
      <label className="block text-sm font-bold mt-3" htmlFor={id}>Rows in the report · {percent}%</label>
      <input type="range" id={id} min={1} max={20} value={percent} className="sdq-range block w-full" aria-valuetext={percent + '%'}
        style={{ '--fill': (percent - 1) / 19 * 100 + '%' } as React.CSSProperties} onChange={e => set(e.currentTarget.valueAsNumber)} />
      <label className="flex gap-2 min-h-11 mb-2 items-center cursor-pointer text-sm font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={pinned}
          onChange={e => pin(e.currentTarget.checked)} />
        Keep the original index plan
      </label>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm">
        <Costs a={index} b={scan} names={['Index', 'Table scan']} unit="s" />
        <strong>Report · {useIndex ? index + ' s with the index' : scan + ' s with the scan'}</strong>
        <p>{pinned && index > scan ? 'The fixed plan adds ' + (index - scan) + ' seconds. Release it and compare.' :
          index === scan ? 'Both methods cost the same here.' : 'The cheaper option is in use. Try changing the share of rows.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">An illustrative model with accurate estimates and no overlapping reads.</p>
    </div>
  )
}
