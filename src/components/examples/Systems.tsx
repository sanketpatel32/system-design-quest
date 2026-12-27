import { useId, useState } from 'react'
import type { LessonCard } from '../../content/types'
import { emptySeat, fetchSegment, lookup, makeIndex, seatStep } from '../../lib/interactive/experiments'

export function FragmentRacks() {
  const [balanced, balance] = useState(false)
  const [offline, cut] = useState([true, false, false])
  const sizes = balanced ? [4, 4, 4] : [6, 3, 3]
  const left = sizes.reduce((n, size, i) => n + (offline[i] ? 0 : size), 0)
  return (
    <div className="card-demo" data-testid="fragments-demo">
      <p className="font-bold">Any eight pieces recover the file. Try a different layout during the same outage.</p>
      <div className="my-2 flex gap-2" role="group" aria-label="Pieces on racks A, B and C">
        {[false, true].map(even =>
          <button type="button" key={String(even)} className="demo-choice flex-1"
            aria-pressed={balanced === even} onClick={() => balance(even)}>{even ? '4 · 4 · 4' : '6 · 3 · 3'}</button>)}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {sizes.map((size, i) => {
          const name = ['A', 'B', 'C'][i]
          return (
            <div key={name} className="demo-rack" data-off={offline[i]}>
              <span className="text-sm">Rack {name}</span>
              <div aria-hidden className="grid grid-cols-2 content-end w-full gap-1 min-h-22">
                {Array.from({ length: size }, (_, j) => <i data-copy key={j} />)}
              </div>
              <span className="text-xs">{size} {offline[i] ? 'offline' : 'online'}</span>
              <button type="button" className="btn-text text-teal text-sm" aria-label={(offline[i] ? 'Turn on' : 'Turn off') + ' power to rack ' + name}
                onClick={() => cut(offline.map((off, n) => i === n ? !off : off))}>{offline[i] ? 'Turn on' : 'Turn off'}</button>
            </div>
          )
        })}
      </div>
      <p role="status" className="font-extrabold text-sm mt-2">
        {left} of 12 readable. {left < 8 ? `You need ${8 - left} more to recover the file.` :
          left === 8 ? 'Just enough to recover. One more lost piece would stop the read.' : 'The file is available.'}
      </p>
    </div>
  )
}

export function LiveSegments() {
  const [duration, choose] = useState(4)
  const [viewers, audience] = useState(25)
  const id = useId()
  const requests = viewers * 1_000_000 / duration
  return (
    <div className="card-demo" data-testid="live-demo">
      <p className="font-bold">Cut eight seconds of the match into downloads.</p>
      <div className="grid grid-cols-4 gap-1 my-2" role="group" aria-label="Video segment length">
        {[1, 2, 4, 8].map(n =>
          <button type="button" key={n} className="demo-choice" aria-pressed={n === duration}
            onClick={() => choose(n)}>{n} s</button>)}
      </div>
      <div className="flex gap-1 mb-3" aria-hidden>
        {Array.from({ length: 8 / duration }, (_, i) => (
          <span className="min-w-0 flex-1 grid place-items-center h-11 rounded-md bg-teal-shadow text-card font-extrabold" key={i}>{i + 1}</span>
        ))}
      </div>
      <label className="block font-bold text-sm" htmlFor={id}>Watching together · {viewers} million</label>
      <input id={id} type="range" min="1" max="50" value={viewers} aria-valuetext={viewers + ' million viewers'}
        style={{ '--fill': `${(viewers - 1) / 49 * 100}%` } as React.CSSProperties} className="sdq-range block w-full"
        onChange={e => audience(e.currentTarget.valueAsNumber)} />
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm font-bold">
        <p>{8 / duration} {duration === 8 ? 'request' : 'requests'} per viewer in eight seconds</p>
        <p className="text-base font-display text-teal-shadow">{number.format(requests)} requests/s</p>
        <p>{2 * viewers} Tbit/s of video at 2 Mbit/s each</p>
      </div>
      <p className="mt-2 font-semibold text-sm">Change the segment length. What happens to the data rate when the picture quality stays the same?</p>
    </div>
  )
}

// Three one-unit asks in arrival order. The recorded sequence breaks equal-price ties.
const asks = [{ id: 'A', price: 100 }, { id: 'B', price: 99 }, { id: 'C', price: 99 }]
export function OrderBook() {
  const [limit, setLimit] = useState(99)
  const [fills, match] = useState(0)
  const eligible = asks.filter(ask => ask.price <= limit).sort((a, b) => a.price - b.price)
  const filled = eligible.slice(0, fills)
  const next = eligible[fills]
  return (
    <div className="card-demo" data-testid="book-demo">
      <p className="font-bold mb-2">Buy three units. Each seller has one. Try a different price limit to start over.</p>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Maximum price per unit">
        {[98, 99, 100].map(price =>
          <button key={price} type="button" className="demo-choice" aria-pressed={price === limit}
            onClick={() => { setLimit(price); match(0) }}>₹{price}</button>)}
      </div>
      <p className="my-2 font-bold text-dim text-sm">Sellers in arrival order</p>
      <ol className="grid gap-1.5">
        {asks.map(ask => {
          const index = filled.indexOf(ask)
          return <li key={ask.id} data-match={index >= 0} className="demo-product">
            <span className="step-count">{ask.id}</span> ₹{ask.price}
            <span className="ms-auto text-sm">{index >= 0 ? 'Match ' + (index + 1) : ask.price > limit ? 'Over limit' : 'Waiting'}</span>
          </li>
        })}
      </ol>
      <p className="text-sm font-bold min-h-14 mt-3" role="status">
        {fills > 0 && 'Matched ' + filled.map(ask => ask.id).join(' → ') + '. '}
        {fills === 3 ? 'All three filled. A arrived first but had the highest price.' :
          !next ? (3 - fills) + ' still open. No eligible offers remain.' :
            fills === 0 ? 'Which offer should go first?' : fills === 1 ? 'B arrived before C at the same price.' : 'One unit left to match.'}
      </p>
      <div className="flex items-center gap-3">
        <button type="button" className="demo-choice grow aria-disabled:opacity-60" aria-disabled={!next}
          onClick={() => { if (next) match(fills + 1) }}>Match next unit</button>
        <button type="button" className="btn-text text-sm text-teal" onClick={() => match(0)}>Replay</button>
      </div>
    </div>
  )
}
const labels = [
  { name: 'Region', count: 4 },
  { name: 'Route', count: 20 },
  { name: 'Status', count: 5 },
  { name: 'User ID', count: 1000 },
]
const number = new Intl.NumberFormat('en-US')

export function MetricLabels() {
  const [active, setActive] = useState([true, true, false, true])
  const selected = labels.filter((_, i) => active[i])
  const series = selected.reduce((n, label) => n * label.count, 1)
  const over = series > 500
  return (
    <div className="card-demo" data-testid="labels-demo">
      <p className="font-bold">Keep a breakdown by region, route and status within a budget of 500 series.</p>
      <div className="grid grid-cols-2 gap-2 my-3" role="group" aria-label="Labels on the request counter">
        {labels.map(({ name, count }, i) => (
          <button type="button" className="demo-choice" key={name} aria-pressed={active[i]}
            onClick={() => setActive(active.map((v, j) => i === j ? !v : v))}>
            <span className="block">{active[i] ? '✓ ' : '+ '}{name}</span>
            <span className="text-xs">{number.format(count)} values</span>
          </button>
        ))}
      </div>
      <div role="status" className="bg-card rounded-xl p-3" aria-atomic="true">
        <p className="font-mono text-sm">
          {selected.map(label => number.format(label.count)).join(' × ') || 'No labels'}
          {' = '}<strong>{number.format(series)} series</strong>
        </p>
        <div className="rounded-full bg-rail h-2 my-2 overflow-hidden" aria-hidden>
          <div className={over ? 'bg-wrong-ink h-full' : 'bg-right-ink h-full'} style={{ width: Math.min(100, series / 5) + '%' }} />
        </div>
        <p className="font-bold text-sm">
          {over ? number.format(series - 500) + ' over budget. Which label adds the most values?' :
            active.slice(0, 3).every(Boolean) ? 'All three breakdowns fit. You have room for 100 more series.' :
              'Under budget, but you can’t separate requests by ' + labels.find((_, i) => !active[i])!.name.toLowerCase() + ' yet.'}
        </p>
      </div>
      <p className="text-sm text-dim font-semibold mt-2">This example assumes every combination occurs.</p>
    </div>
  )
}

const requests = [
  { query: 'p', items: ['Potatoes', 'Peas'] },
  { query: 'pa', items: ['Papaya', 'Pasta'] },
  { query: 'pan', items: ['Paneer', 'Pancake mix'] },
]

export function Suggestions() {
  const [order, reply] = useState<number[]>([])
  const [guarded, guard] = useState(false)
  const current = requests.length - 1
  const used = order.filter(i => !guarded || i === current).at(-1)
  const result = used === undefined ? undefined : requests[used]
  const ignored = guarded && order.length > 0 && order.at(-1) !== current
  return (
    <div className="card-demo" data-testid="suggest-demo">
      <p className="font-bold">Three searches are in flight. Return “pan” first, then an older reply.</p>
      <div className="grid grid-cols-3 gap-2 my-3" role="group" aria-label="Deliver a response">
        {requests.map(({ query }, i) => {
          const done = order.indexOf(i)
          return (
            <button key={query} type="button" className="demo-choice aria-disabled:opacity-60" aria-disabled={done !== -1}
              onClick={() => { if (done === -1) reply([...order, i]) }}>
              <span className="block text-xs">{done < 0 ? 'Return' : 'Reply ' + (done + 1)}</span>{query}
            </button>
          )
        })}
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic="true">
        <p className="font-mono font-bold text-base border-b border-rail pb-2">Search · {requests[current]!.query}</p>
        <div className="min-h-16 grid gap-1 py-2 font-bold">
          {result ? result.items.map(item => <p key={item}>{item}</p>) : <p className="text-dim">Waiting for suggestions…</p>}
        </div>
        <p className="text-dim font-semibold min-h-11">
          {ignored && 'Ignored an older reply. '}
          {result ? used === current ? 'The suggestions match “pan”.' :
            'Showing “' + result.query + '” under “pan”. A late reply changed the list.' :
            order.length === 0 ? 'No replies yet.' : 'Still waiting for “pan”.'}
        </p>
      </div>
      <label className="flex gap-2 min-h-11 mt-1 items-center font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={guarded}
          onChange={event => guard(event.currentTarget.checked)} />
        Only use the latest request
      </label>
      <div className="flex flex-wrap justify-between items-center gap-1 text-sm font-bold">
        <span>{order.length}/3 replies received</span>
        <button type="button" className="btn-text text-teal" disabled={!order.length} onClick={() => reply([])}>Send again</button>
      </div>
    </div>
  )
}

export function SeatHold() {
  const [seat, update] = useState(emptySeat)
  const time = (n: number) => String((19 + Math.floor(n / 60)) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
  const status = seat.booked ? `Booked by ${seat.booked}` : seat.hold
    ? `${seat.hold.buyer} until ${time(seat.hold.until)}` : 'Available'
  return (
    <div className="card-demo" data-testid="seat-demo">
      <svg viewBox="0 0 312 68" aria-hidden className="block mx-auto w-full max-w-96">
        {[1, 2, 3, 4, 5, 6].map(n =>
          <g key={n} transform={`translate(${(n - 1) * 52 + 26} 27)`}>
            <rect x="-18" y="-20" width="36" height="35" rx="8" fill={n !== 4 ? 'var(--color-rail)' : seat.booked
              ? 'var(--color-lilac-shadow)' : seat.hold ? 'var(--color-gold-ink-2)' : 'var(--color-right-ink)'} />
            <path d="M-19-3V12Q-19 19-12 19H12Q19 19 19 12V-3"
              fill="none" stroke={n === 4 ? 'var(--color-chalk)' : 'var(--color-dim)'} strokeWidth="4" strokeLinecap="round" />
            <text textAnchor="middle" y="4" fontSize="16" fontWeight="900" fill={n === 4 ? 'var(--color-card)' : 'var(--color-dim)'}>B{n}</text>
          </g>)}
        <path d="M182 51l-7 11h14Z" fill="var(--color-teal-shadow)" />
      </svg>
      <div role="status" aria-atomic="true">
        <div className="flex flex-wrap items-center justify-between gap-1 font-display">
          <span>B4 · {status}</span><span className="tabular-nums">{time(seat.minute)}</span>
        </div>
        <p className="mt-1 text-sm min-h-16 font-semibold">{seat.message}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {(['Meera', 'Jay'] as const).map(buyer =>
          <div key={buyer} className="grid gap-2">
            <button className="demo-choice" type="button" disabled={!!seat.booked}
              onClick={() => update(seatStep(seat, { type: 'hold', buyer }))}>Hold for {buyer}</button>
            <button className="demo-choice" type="button" disabled={!seat.pending[buyer]}
              onClick={() => update(seatStep(seat, { type: 'paid', buyer }))}>{buyer} pays</button>
          </div>)}
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        {[1, 10].map(minutes =>
          <button type="button" key={minutes} className="demo-choice grow"
            onClick={() => update(seatStep(seat, { type: 'wait', minutes }))}>+{minutes} min</button>)}
        <button type="button" className="btn-text text-sm text-teal" onClick={() => update(emptySeat)}>Restart</button>
      </div>
    </div>
  )
}

const network = [6, 2, 1, 4, 8]
const seconds = (s: number) => Number(s.toFixed(1)) + ' s'

export function PlayerBuffer() {
  const [rates, setRates] = useState<number[]>([])
  let buffer = 4
  let paused = 0
  let last
  for (const [i, rate] of rates.entries()) {
    last = fetchSegment(buffer, rate, network[i]!, 4)
    buffer = last.buffer
    paused += last.stall
  }
  const speed = network[rates.length]
  return (
    <div className="card-demo" data-testid="buffer-demo">
      <p className="font-extrabold">Keep playback going for five segments</p>
      <div className="my-3 grid grid-cols-5 gap-1.5" aria-hidden>
        {network.map((n, i) =>
          <div key={i} className="flex flex-col items-center justify-end gap-1">
            <span className="font-extrabold text-sm">{n}</span>
            <div className={`w-full rounded-md ${i === rates.length ? 'bg-teal-shadow' : i < rates.length ? 'bg-sky-edge' : 'bg-sky-edge-soft'}`}
              style={{ height: 8 * n }} />
            <span className="font-mono text-xs">{rates[i] ?? (i === rates.length ? '↑' : '·')}</span>
          </div>)}
      </div>
      <p className="text-sm text-dim font-bold">Network above · Your choice below · Mbit/s</p>
      <span className="sr-only">Network speeds for the five segments are {network.join(', ')} Mbit/s.</span>
      <div className="my-3 space-y-2 font-semibold" role="status" aria-atomic="true">
        <div className="flex justify-between flex-wrap text-sm font-extrabold">
          <span>Buffer {seconds(buffer)}</span>
          <span>Paused {seconds(paused)} in total</span>
        </div>
        {last ? <p className="min-h-11 text-sm">
          {rates.at(-1)} Mbit/s took {seconds(last.download)} to load.
          {last.stall > 0 ? ` Playback stopped for ${seconds(last.stall)}.` : ' The buffer lasted.'}
        </p> : <p className="min-h-11 text-sm">Pick a bitrate for the next four seconds. A higher value brings more detail.</p>}
        <p>{speed ? `Segment ${rates.length + 1} · Network at ${speed} Mbit/s` :
          paused ? 'Try a smaller download when the network slows.' : 'No pauses. Can you keep more detail without a stall?'}</p>
      </div>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Bitrate of the next four seconds">
        {[1, 2, 6].map(n =>
          <button key={n} type="button" className="demo-choice aria-disabled:opacity-60" aria-disabled={!speed}
            onClick={() => { if (speed) setRates([...rates, n]) }}>{n} Mbit/s</button>)}
      </div>
      <div className="mt-1 flex justify-between flex-wrap gap-2 text-sm">
        <button type="button" className="btn-text text-teal" disabled={!rates.length}
          onClick={() => setRates(rates.slice(0, -1))}>Undo</button>
        <button type="button" className="btn-text text-teal" disabled={!rates.length} onClick={() => setRates([])}>Restart</button>
      </div>
    </div>
  )
}

const products = ['Fresh paneer', 'Fresh milk', 'Paneer, fresh', 'Malai paneer']
const index = makeIndex(products)
const sample = 'fresh paneer'

export function GroceryIndex() {
  const [query, setQuery] = useState(sample)
  const [every, setEvery] = useState(true)
  const { lists, matches } = lookup(index, query, every)
  const id = useId()
  return (
    <div className="card-demo" data-testid="index-demo">
      <label className="font-extrabold" htmlFor={id}>Search four titles</label>
      <div className="flex gap-2 mb-2 items-center">
        <input id={id} type="search" autoComplete="off" maxLength={60} value={query}
          className="min-w-0 flex-1 min-h-11 rounded-xl bg-card px-3 py-1 border-2 border-sky-edge"
          onChange={e => setQuery(e.currentTarget.value)} />
        <button type="button" className="btn-text text-teal" onClick={() => { setQuery(sample); setEvery(true) }}>Reset</button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Match titles containing">
        <button type="button" className="demo-choice flex-1" aria-pressed={every} onClick={() => setEvery(true)}>Every word</button>
        <button type="button" className="demo-choice flex-1" aria-pressed={!every} onClick={() => setEvery(false)}>Any word</button>
      </div>
      <div className="my-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm">
        {lists.length ? lists.map(({ term, ids }) =>
          <span key={term}>{term} → [{ids.join(', ')}]</span>) : <span>Type a word from a title.</span>}
      </div>
      <div className="grid gap-1">
        {products.map((name, i) =>
          <div key={name} className="demo-product" data-match={matches.has(i + 1)}>
            <span className="step-count">{i + 1}</span>
            {name}
            {matches.has(i + 1) && <span className="ms-auto text-sm">Match</span>}
          </div>)}
      </div>
      <p className="mt-2 font-extrabold text-sm" role="status">
        {matches.size ? `${matches.size} of ${products.length} titles match.` : lists.length
          ? 'No matches. Try a word from the list or change the rule.' : 'Waiting for a search.'}
        <span className="sr-only"> {products.filter((_, i) => matches.has(i + 1)).join('. ')}</span>
      </p>
    </div>
  )
}

export function RackPower() {
  const [a, moveToA] = useState(3)
  const [out, cut] = useState<string>()
  const available = out === 'A' ? 3 - a : out === 'B' ? a : 3
  return (
    <div className="card-demo" data-testid="rack-demo">
      <p className="font-extrabold">Place three copies, then cut power to one rack.</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        {['A', 'B'].map((rack, i) => {
          const count = i ? 3 - a : a
          const off = out === rack
          return (
            <div key={rack} className="demo-rack" data-off={off}>
              <span>Rack {rack}</span>
              <span className="text-sm">{count} {count === 1 ? 'copy' : 'copies'}</span>
              <div className="grid gap-1 w-full" aria-hidden>
                {[0, 1, 2].map(n => <i key={n} data-copy={n < count} />)}
              </div>
              <button type="button" className="demo-choice w-full" disabled={count === 0}
                aria-label={`Move one copy from ${rack} to ${i ? 'A' : 'B'}`}
                onClick={() => { moveToA(a + (i ? 1 : -1)); cut(undefined) }}>
                Move to {i ? 'A' : 'B'}
              </button>
              <button type="button" className="btn-text text-teal text-sm" aria-label={`${off ? 'Restore' : 'Cut'} power to rack ${rack}`}
                onClick={() => cut(off ? undefined : rack)}>{off ? 'Restore power' : 'Cut power'}</button>
            </div>
          )
        })}
      </div>
      <p role="status" className="text-sm font-extrabold">
        {out ? `Rack ${out} is off. ${available} of 3 copies readable. ` : `A holds ${a}, B holds ${3 - a}. `}
        {available === 0 ? 'The file is unavailable.' : out ? 'The job can still read the log.'
          : 'Changing placement restores power before the next test.'}
      </p>
    </div>
  )
}

const phases = [
  [5, '“Can a ticket admit the same fan twice? What should the gate do if it loses its connection?”'],
  [5, '“If 30,000 people arrive in 10 minutes, that’s 50 scans per second on average. How busy is the busiest minute?”'],
  [5, '“The gate sends a ticket ID and a scan ID. It needs one clear reply, either admit or refuse.”'],
  [10, '“I’ll follow one scan from the gate through the service to the ticket record, then back to the gate.”'],
  [15, '“Suppose two gates scan at once. Only one can change the record from unused to used. Now let’s lose that reply.”'],
  [5, '“We chose to wait for confirmation. Next I’d test how long fans wait when the venue connection drops.”'],
] as const

export function InterviewClock({ card }: { card: LessonCard }) {
  const steps = card.steps!
  const [stage, setStage] = useState(0)
  const elapsed = phases.slice(0, stage).reduce((sum, [duration]) => sum + duration, 0)
  return (
    <div className="card-demo" data-testid="interview-clock">
      <div className="flex justify-between gap-2 flex-wrap font-extrabold">
        <span>Try a stage</span><span>{45 - elapsed} min left at the start</span>
      </div>
      <div className="flex gap-1 my-2" aria-hidden>
        {phases.map(([duration], i) =>
          <span key={i} style={{ flex: duration }} className={`h-3 rounded ${i === stage ? 'bg-teal-shadow' : i < stage ? 'bg-teal' : 'bg-sky-edge-soft'}`} />)}
      </div>
      <ol className="grid gap-1 sm:grid-cols-2" aria-label="Steps">
        {steps.map((title, i) =>
          <li key={title}>
            <button type="button" className="demo-choice w-full h-full" aria-pressed={i === stage} onClick={() => setStage(i)}>
              {title}
            </button>
          </li>)}
      </ol>
      <p role="status" className="mt-3 font-bold">
        <span className="sr-only">{45 - elapsed} minutes left. </span>{phases[stage]![1]}
      </p>
    </div>
  )
}
const cafes = [
  { name: 'Mint', x: 130 },
  { name: 'Rain', x: 230 },
  { name: 'Lake', x: 360 },
]

export function Nearby({ card }: { card: LessonCard }) {
  const compare = card.demo === 'nearest'
  const id = useId()
  const [x, move] = useState(190)
  const [wide, cover] = useState(compare)
  const cell = x < 200 ? 0 : 200
  const found = cafes.filter(stop => Math.abs(stop.x - x) <= 100 && (wide || (stop.x < 200) === (x < 200)))
  const missed = cafes.find(stop => Math.abs(stop.x - x) <= 100 && !found.includes(stop))
  const nearest = [...found].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]!
  const person = compare && x === 150 ? 'Jay' : 'Asha'
  const position = x === 200 ? 'On the boundary in the east cell' : `${Math.abs(x - 200)} m ${x < 200 ? 'west' : 'east'} of the boundary`
  return (
    <div className="card-demo" data-testid="nearby-demo">
      {compare ? <div className="grid grid-cols-2 gap-1" role="group" aria-label="Search from">
        <button type="button" className="demo-choice" aria-pressed={x === 190} onClick={() => move(190)}>Asha · 10 m west</button>
        <button type="button" className="demo-choice" aria-pressed={x === 150} onClick={() => move(150)}>Jay · 50 m west</button>
      </div> : <div className="flex flex-wrap gap-1" role="group" aria-label="Cells to search">
        <button type="button" className="demo-choice flex-1" aria-pressed={!wide} onClick={() => cover(false)}>One cell</button>
        <button type="button" className="demo-choice flex-1" aria-pressed={wide} onClick={() => cover(true)}>Cover the circle</button>
      </div>}
      <svg viewBox="0 0 400 200" className="my-2 w-full rounded-xl bg-card" aria-hidden>
        <rect width={wide ? 400 : 200} height="200" x={wide ? 0 : cell} fill="var(--color-right-soft)" />
        <path fill="none" d="M0 100H400 M62 0V200 M315 0V200 M0 34H400 M0 169H400" stroke="var(--color-rail)" strokeWidth="13" />
        <circle cx={x} cy="100" r="99" stroke="var(--color-teal)" strokeWidth="3" fill="var(--color-sky)" fillOpacity="0.55" />
        <path d="M200 0V200" stroke="var(--color-chalk)" strokeDasharray="7 5" strokeWidth="2" />
        {cafes.map(stop =>
          <g key={stop.x} transform={`translate(${stop.x} 100)`}>
            <rect x="-16" y="-16" width="32" height="32" rx="8" stroke="var(--color-card)" strokeWidth="3"
              fill={found.includes(stop) ? 'var(--color-right-ink)' : 'var(--color-dim)'} />
            <path d="M-9 -6H5V3Q5 9-2 9Q-9 9-9 3ZM6-4Q14-4 10 1Q9 3 6 3" stroke="var(--color-card)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
            <text fontSize="21" y="-26" fontWeight="900" textAnchor="middle" fill="var(--color-chalk)">{stop.name}</text>
          </g>)}
        <g transform={`translate(${x} 100)`}>
          <path d="M0 1l-14 21a17 17 0 1 0 28 0Z" fill="var(--color-teal-shadow)" stroke="var(--color-card)" strokeWidth="2" />
          <circle cy="31" r="6" fill="var(--color-card)" />
          <text y="76" fontSize="22" textAnchor="middle" fontWeight="900" fill="var(--color-chalk)">{person}</text>
        </g>
      </svg>
      {compare ? <p className="font-bold text-sm">Both searches cover the same two cells.</p> : <>
        <label className="block font-bold text-sm" htmlFor={id}>Move Asha · {position}</label>
        <input type="range" className="sdq-range block w-full" min="100" max="300" step="10" id={id}
          style={{ '--fill': `${(x - 100) / 2}%` } as React.CSSProperties}
          value={x} aria-valuetext={position} onChange={e => move(e.currentTarget.valueAsNumber)} />
      </>}
      <p className="font-extrabold text-sm" role="status">
        {compare && <span className="block text-base text-teal-shadow">{person} is closest to {nearest.name}.</span>}
        Found {found.map(c => `${c.name} (${Math.abs(c.x - x)} m)`).join(' and ')}.
        {!compare && (missed ? ` Missed ${missed.name} (${Math.abs(missed.x - x)} m) across the line.` : ' All cafés within 100 m are visible.')}
      </p>
    </div>
  )
}

export function Feed() {
  const [added, add] = useState(1)
  const posts = Array.from({ length: 5 + added }, (_, i) => 5 + added - i)
  const offset = posts.slice(2, 4)
  const cursor = posts.filter(id => id < 4).slice(0, 2)
  const repeats = offset.filter(id => id === 5 || id === 4)
  return (
    <div className="card-demo" data-testid="feed-demo">
      <div className="flex items-center flex-wrap gap-x-4 gap-y-2 mb-2">
        <span className="font-extrabold me-auto">New posts</span>
        <div className="flex gap-1" role="group" aria-label="New posts since page one">
          {[0, 1, 2].map(n =>
            <button type="button" key={n} aria-pressed={n === added} className="demo-choice min-w-11" onClick={() => add(n)}>{n}</button>)}
        </div>
      </div>
      <div className="font-bold text-sm mb-2">Newest first · You’ve read 5 and 4</div>
      <ol className="flex gap-1.5 mb-4" aria-label="Current feed">
        {posts.map(id => <li key={id} className="demo-post flex-1" data-read={id === 4 || id === 5}>
          <span className="sr-only">{id > 5 ? 'New post ' : id > 3 ? 'Read post ' : 'Post '}</span>{id}
        </li>)}
      </ol>
      <div role="status" aria-atomic="true">
        {[offset, cursor].map((ids, i) =>
          <div key={i} className="flex items-center gap-1.5 mb-2 text-sm font-extrabold">
            <span className="me-auto">{i ? 'Cursor · Older than 4' : 'Offset · Skip two'}</span>
            {ids.map(id => <span key={id} className="demo-post" data-read={id === 4 || id === 5}>{id}</span>)}
          </div>)}
        <p className="text-sm font-bold mt-3">
          {repeats.length > 0 ? `Offset repeats ${repeats.join(' and ')}. The cursor still finds the next two unread posts.` :
            'Both give you 3 and 2. Add a new post to see where the results diverge.'}
        </p>
      </div>
    </div>
  )
}
