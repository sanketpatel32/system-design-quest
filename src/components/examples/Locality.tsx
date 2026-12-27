import { useState } from 'react'

export function CacheLines() {
  const [writes, record] = useState<string[]>([])
  const [split, pad] = useState(false)
  const writer = writes.at(-1)
  const transfers = writes.filter((w, i) => i && w !== writes[i - 1]).length
  function line(label: string, slots: string[]) {
    return <div className="p-2 bg-card rounded-lg">
      <p className="text-sm font-bold">{label} · 64 bytes</p>
      <div className="grid grid-cols-8 gap-0.5 mt-1 text-sm font-bold text-center">
        {Array.from({ length: 8 }, (_, i) => <span className={'py-1 rounded ' +
          (writer && slots[i] === writer ? 'bg-teal-shadow text-card' : 'bg-paper-2')} key={i}>{slots[i] ?? '·'}</span>)}
      </div>
    </div>
  }
  return (
    <div className="card-demo" data-testid="cache-lines">
      <p className="font-bold">Two cores write their own counters, A and B. Alternate six writes and then replay the same work with extra space.</p>
      <label className="flex items-center gap-2 my-1 font-bold text-sm min-h-11 cursor-pointer">
        <input className="size-5 accent-teal-shadow shrink-0" type="checkbox" checked={split} onChange={e => pad(e.currentTarget.checked)} />
        Put B on another line
      </label>
      <div className="space-y-1" aria-hidden>
        {line('Line 1', split ? ['A'] : ['A', 'B'])}
        {split && line('Line 2', ['B'])}
      </div>
      <div className="flex flex-wrap gap-1 mt-3">
        {['A', 'B'].map(core => <button key={core} type="button" className="demo-choice grow"
          onClick={() => record([...writes, core])}>Write {core}</button>)}
        <button type="button" className="demo-choice grow" onClick={() => record([...'ABABAB'])}>Run ABABAB</button>
      </div>
      <div className="bg-card mt-2 text-sm rounded-xl p-3" role="status" aria-atomic>
        <p>{split ? 'Two lines' : 'One line'} · {writes.length} writes</p>
        <strong>Ownership changes · {split ? 0 : transfers}</strong>
        {writer && <p className="mt-1 font-mono">{writes.length > 18 && '…'}{writes.slice(-18).join(' ')}</p>}
        <p className="mt-1">{split ? 'Each core can keep its own line.' :
          'When the writer changes, the new core needs the same line, even though it writes a different counter.'}</p>
      </div>
      <p className="text-sm mt-2 text-dim">Each slot holds 8 bytes. Count transfers between writers only. Ignore other traffic and evictions.</p>
      <button type="button" className="btn-text text-sm text-teal" disabled={!writes.length} onClick={() => record([])}>Clear writes</button>
    </div>
  )
}

/** Run exactly the same reference string after changing the size or mapping. */
function Walk({ translation }: { translation: boolean }) {
  const [steps, advance] = useState(0)
  const [larger, switchTo] = useState(false)
  const names = translation ? ['0', '1', '2', '3', '4', '5'] : ['A', 'B', 'C', 'D']
  const capacity = translation || !larger ? 3 : 4
  const sequence = [...names, ...names]
  const cache: string[] = []
  const ticks: boolean[] = []
  for (const address of sequence.slice(0, steps)) {
    const key = translation && larger ? ['0–1', '2–3', '4–5'][Math.floor(Number(address) / 2)]! : address
    const location = cache.indexOf(key)
    ticks.push(location >= 0)
    if (location >= 0) cache.splice(location, 1)
    cache.unshift(key)
    if (cache.length > capacity) cache.pop()
  }
  const misses = ticks.filter(hit => !hit).length
  const done = steps === sequence.length
  return (
    <div className="card-demo" data-testid={translation ? 'tlb-demo' : 'reclaim-demo'}>
      <p className="font-bold">{translation ?
        'Read one byte at each MiB boundary from 0 to 5 twice. A tiny TLB remembers three page translations.' :
        'An animation reads four frames in order, twice. Can you keep the second loop entirely in memory?'}</p>
      <label className="flex gap-2 items-center cursor-pointer text-sm font-bold my-1 min-h-11">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={larger} onChange={e => switchTo(e.currentTarget.checked)} />
        {translation ? 'Map 2 MiB pages instead of 4 KiB pages' : 'Allow four pages in RAM instead of three'}
      </label>
      <div className="text-sm rounded-xl p-3 bg-card" role="status" aria-atomic>
        <p className="font-bold">{translation ? 'MiB offsets covered' : 'Pages in RAM'} · newest first</p>
        <ol className="flex gap-1 my-2">
          {Array.from({ length: capacity }, (_, i) =>
            <li key={i} className="grow text-center py-2 bg-sky-wash font-display rounded-lg">{cache[i] ?? '–'}</li>)}
        </ol>
        <p>{steps} reads · {misses} {translation ? 'page-table lookups' : 'loads from disk'}</p>
        <ol className={'mt-2 gap-1 grid ' + (translation ? 'grid-cols-6' : 'grid-cols-4')}>
          {sequence.map((name, i) => <li key={i} className={'py-1 rounded text-center text-sm font-bold ' +
            (i >= steps ? 'text-dim bg-paper-2' : ticks[i] ? 'text-right-ink bg-right-wash' : 'text-gold-ink-2 bg-gold-soft-2')}>
            {name}
            <span className="block">{i >= steps ? '·' : ticks[i] ? '✓' : '↻'}</span>
          </li>)}
        </ol>
        <p className="font-bold mt-2">✓ Hit · ↻ {translation ? 'Look up' : 'Load'}</p>
        {done && <p className="mt-1">{larger ? 'The entire second pass hits.' :
          'Each entry leaves just before you need it again. Replay with the other setting.'}</p>}
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        <button type="button" className="demo-choice grow" onClick={() => advance(steps + 1)} disabled={done}>
          {done ? 'Done' : 'Read ' + sequence[steps] + (translation ? ' MiB' : '')}
        </button>
        <button type="button" className="demo-choice grow" onClick={() => advance(done ? 0 : sequence.length)}>{done ? 'Start again' : 'Finish both passes'}</button>
      </div>
      <p className="text-sm text-dim mt-2">{translation ? 'Data stays in RAM. Each 2 MiB page covers two adjacent offsets in this trace.' :
        'Each frame takes one clean file page. The model evicts the least recently used page and ignores prefetching.'}</p>
    </div>
  )
}

export function Translation() { return <Walk translation /> }
export function Reclaim() { return <Walk translation={false} /> }

export function Placement() {
  const [cpu, move] = useState(0)
  const [pages, place] = useState(0)
  const remote = pages === 2 ? 50 : cpu === pages ? 0 : 100
  return (
    <div className="card-demo" data-testid="numa-demo">
      <p className="font-bold">One worker reads four pages equally often. Move the worker and see which reads cross the link between nodes.</p>
      <div className="grid grid-cols-[1fr_auto_1fr] gap-1 items-center my-3">
        {[0, 1].map(n => <div key={n} className={'rounded-xl bg-card text-center text-sm p-2 ' + (n ? 'col-start-3 row-start-1' : '')}>
          <strong>Node {n}</strong>
          <div className={'my-1 rounded-md py-2 font-extrabold ' + (n === cpu ? 'bg-teal-shadow text-card' : 'bg-paper-2 text-dim')}>
            {n === cpu ? 'Worker' : 'Idle'}
          </div>
          <div className="grid grid-cols-4 gap-0.5">
            {['A', 'B', 'C', 'D'].map((p, i) => <span key={p} className="bg-paper-2 rounded py-1 font-bold">
              {(pages === 2 ? i % 2 : pages) === n ? p : '·'}
            </span>)}
          </div>
        </div>)}
        <span aria-hidden className="row-start-1 col-start-2 font-bold text-teal-shadow">{!remote ? '·' : cpu ? '←' : '→'}</span>
      </div>
      <div className="flex gap-1 flex-wrap">
        <button type="button" className="demo-choice grow" onClick={() => move(1 - cpu)}>Move worker</button>
        <button type="button" className="demo-choice grow" onClick={() => place(cpu)}>Rebuild locally</button>
        <button type="button" className="demo-choice grow" onClick={() => place(2)}>Interleave</button>
      </div>
      <div role="status" aria-atomic className="bg-card rounded-xl text-sm p-3 mt-2">
        <strong className="block">Remote reads · {remote}%</strong>
        Worker on node {cpu} · average {90 + remote * 0.8} ns per read.
      </div>
      <p className="text-sm text-dim mt-2">Each read needs RAM. Assume 90 ns locally and 170 ns across the link. Only rebuilding or interleaving moves pages here.</p>
    </div>
  )
}
