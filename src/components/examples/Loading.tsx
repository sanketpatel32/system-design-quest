import { useId, useState } from 'react'
import { fmt } from '../../lib/interactive/models'

export function Widget() {
  const [onDemand, delay] = useState(false)
  const [offline, fail] = useState(false)
  const [opened, play] = useState(false)
  const requested = !onDemand || opened
  const blocked = !onDemand && offline
  return (
    <div className="card-demo" data-testid="widget-demo">
      <p className="font-bold">Try opening a recipe while its video provider is down. These requests are simulated.</p>
      <div className="grid grid-cols-2 gap-1 mt-2" role="group" aria-label="Player loading policy">
        {['Blocking script', 'Load on Play'].map((mode, i) =>
          <button type="button" key={mode} className="demo-choice" aria-pressed={onDemand === !!i}
            onClick={() => { delay(!!i); play(false) }}>{mode}</button>)}
      </div>
      <label className="flex gap-2 items-center min-h-11 cursor-pointer font-bold text-sm">
        <input type="checkbox" checked={offline} className="size-5 shrink-0 accent-teal-shadow"
          onChange={e => { fail(e.currentTarget.checked); play(false) }} />
        Video provider offline
      </label>
      <div className="p-3 min-h-40 bg-card rounded-xl">
        {blocked ? <p className="text-sm font-semibold">Waiting for the video script to time out…</p> :
          <>
            <p className="font-display">Mango lassi</p>
            <p className="mb-2 text-sm">Blend mango with plain yoghurt, cardamom and ice. Serve cold.</p>
            {opened ? <p className="bg-paper-2 rounded-xl p-2 font-bold text-sm">{offline ? 'Video unavailable. Follow the written steps above.' : 'Player ready. The video can start.'}</p> :
              <button className="demo-choice w-full" type="button" onClick={() => play(true)}>Play recipe</button>}
          </>}
      </div>
      <div role="status" aria-atomic="true" className="mt-2 text-sm font-bold">
        <p>{requested ? '1 player request' : '0 player requests'} · {requested && !offline ? '500 KB' : '0 KB'} received</p>
        <p>{blocked ? 'The recipe waits too.' : offline && opened ? 'The written recipe still works.' :
          requested ? 'The page requested the player.' : 'No player download until someone asks.'}</p>
      </div>
      <button type="button" disabled={!opened} className="btn-text text-teal text-sm" onClick={() => play(false)}>Simulate another visit</button>
    </div>
  )
}

export function VisitDistribution() {
  const [slow, change] = useState(6)
  const id = useId()
  const quick = 20 - slow
  const mean = (quick * 2 + slow * 3) / 20
  return (
    <div className="card-demo" data-testid="visits-demo">
      <p className="font-bold">Twenty phones load a photo in either 2 or 3 seconds. The bars run from fastest to slowest. Move the slider and watch visit 15.</p>
      <div aria-hidden className="relative flex gap-0.5 items-end h-20 mt-3">
        {Array.from({ length: 20 }, (_, i) =>
          <div key={i} className={'flex-1 rounded-t ' + (i < quick ? 'bg-teal h-10' : 'bg-wrong-ink h-15')}>
            {i === 14 && <span className="block h-full outline-2 outline-offset-1 outline-chalk rounded-t" />}
          </div>)}
        <span className="absolute left-[72.5%] top-[-0.4rem] -translate-x-1/2 font-extrabold text-xs">15th</span>
      </div>
      <p className="flex justify-between gap-1 text-sm font-extrabold my-2">
        <span className="text-teal-shadow">{quick} at 2 s</span><span className="text-wrong-ink">{slow} at 3 s</span>
      </p>
      <label htmlFor={id} className="text-sm font-bold">Slower visits · {slow} of 20</label>
      <input id={id} type="range" className="sdq-range w-full block" min="0" max="20" value={slow}
        style={{ '--fill': slow * 5 + '%' } as React.CSSProperties} onChange={e => change(e.currentTarget.valueAsNumber)} />
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card text-sm font-bold">
        <p>Mean · {mean.toFixed(2)} s</p>
        <strong className={quick >= 15 ? 'text-right-ink' : 'text-wrong-ink'}>75th percentile · {quick >= 15 ? 2 : 3} s</strong>
        <p className="mt-1">{quick * 5}% meet the 2.5 s target. {quick >= 15 ? 'LCP passes.' : 'LCP misses the target.'}</p>
      </div>
    </div>
  )
}

const assets = [
  { title: 'Lesson data', full: 7800, reduced: 1000, change: 'Start with the index' },
  { title: 'Code', full: 900, reduced: 350, change: 'Split by page' },
  { title: 'Photos', full: 1300, reduced: 150, change: 'Size for the phone' },
]

export function LoadBudget() {
  const [active, select] = useState([false, false, false])
  const [rate, choose] = useState(5)
  const sizes = assets.map((a, i) => active[i] ? a.reduced : a.full)
  const total = sizes.reduce((n, size) => n + size, 0)
  return (
    <div className="card-demo" data-testid="budget-demo">
      <p className="font-bold">A sample course downloads 10 MB before the first exercise. Get transfer time under three seconds at 5 Mbit/s.</p>
      <div className="my-2 grid gap-2">
        {assets.map((item, i) =>
          <label key={item.title} className="block p-2 bg-card rounded-xl cursor-pointer">
            <span className="flex items-center font-extrabold text-sm justify-between">
              {item.title} <span>{fmt(sizes[i]!)} KB</span>
            </span>
            <span className="block h-2.5 my-1.5 rounded bg-rail" aria-hidden>
              <span className="block h-full rounded bg-teal-shadow" style={{ width: sizes[i]! / 78 + '%' }} />
            </span>
            <span className="flex items-center gap-2 font-bold text-sm">
              <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={active[i]}
                onChange={() => select(active.map((on, k) => i === k ? !on : on))} />
              {item.change}
            </span>
          </label>)}
      </div>
      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Download rate">
        {[2, 5, 10].map(n =>
          <button key={n} type="button" className="demo-choice" aria-pressed={rate === n}
            onClick={() => choose(n)}>{n} Mbit/s</button>)}
      </div>
      <p className="font-extrabold mt-2" role="status">
        {fmt(total)} KB · {fmt(total * 8 / (rate * 1000), 2)} s
        <span className="block text-sm">{total * 8 < 3 * rate * 1000 ? 'Under three seconds.' : 'Three seconds or more.'} Excludes request delays and processing.</span>
      </p>
    </div>
  )
}

const moments = ['First frame', 'Reading', 'Font arrives']
const modes = ['block', 'swap', 'optional']

export function FontTiming() {
  const [moment, jump] = useState(1)
  const [mode, choose] = useState(0)
  const blocked = (mode === 0 && moment < 2) || (mode === 2 && moment === 0)
  const brand = moment === 2 && mode !== 2
  return (
    <div className="card-demo" data-testid="font-demo">
      <p className="font-bold">Simulate a font that arrives late. Compare the same announcement at three moments.</p>
      <div className="grid grid-cols-3 my-2 gap-1" role="group" aria-label="font-display">
        {modes.map((label, i) =>
          <button key={label} type="button" className="demo-choice !px-0.5" aria-pressed={mode === i} onClick={() => choose(i)}>{label}</button>)}
      </div>
      <div className="rounded-xl bg-card p-3">
        <span className="text-xs font-extrabold text-dim">Station notice</span>
        <p className="text-xl leading-tight my-1 min-h-20" data-testid="notice"
          style={{ fontFamily: brand ? 'var(--font-display)' : 'Georgia, serif', fontWeight: brand ? 900 : 400, opacity: blocked ? 0 : 1 }}>
          The coastal train now leaves from platform 6.
        </p>
      </div>
      <div className="grid grid-cols-3 my-2 gap-1" role="group" aria-label="Loading stage">
        {moments.map((text, i) =>
          <button key={text} type="button" className="demo-choice" aria-pressed={moment === i} onClick={() => jump(i)}>{text}</button>)}
      </div>
      <p className="text-sm font-bold" role="status">
        {blocked ? 'The notice has a place but the text is invisible.' :
          brand ? 'Brand font. The letter shapes and line breaks may change.' :
          mode === 2 ? 'Local font. The web font missed the short deadline for this visit.' :
          'Local font. People can read the notice while the web font loads.'}
      </p>
      <p className="text-sm text-dim mt-2">Timing varies. Here the file arrives after the optional deadline and before the longer block period ends.</p>
    </div>
  )
}
