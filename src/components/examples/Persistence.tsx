import { useState } from 'react'

type Run = { price: number | null }
const sample: Run[] = [{ price: 80 }, { price: 90 }]

export function SortedFiles() {
  const [files, put] = useState(sample)
  const [writes, count] = useState(sample.length)
  const full = files.length >= 6
  const live = files[0]?.price ?? null
  const [message, describe] = useState('The newest price wins. The earlier price is still on disk.')
  const flush = (price: number | null) => {
    put([{ price }, ...files])
    count(writes + 1)
    describe(price === null ? 'The newest file hides all older prices with a deletion marker.' :
      'The newest price is visible. Older files are unchanged.')
  }
  return (
    <div className="card-demo" data-testid="files-demo">
      <p className="font-bold">Track one item across sorted files. Each update fills a new file in this tiny store.</p>
      <div className="my-2 flex gap-1">
        <button type="button" className="demo-choice grow" disabled={full} onClick={() => flush(live === null ? 90 : live + 5)}>
          {live === null ? 'Set ₹90' : 'Add ₹5'}
        </button>
        <button type="button" className="demo-choice grow" disabled={full || live === null} onClick={() => flush(null)}>Delete</button>
      </div>
      <div role="status" aria-atomic="true" className="p-3 rounded-xl bg-card font-bold text-sm">
        <p>Files · newest first</p>
        <ol className="grid grid-cols-3 gap-1 mt-1 mb-2">
          {files.map(({ price }, i) => <li key={i} className={'rounded-lg p-1 text-center ' + (i === 0 ? 'bg-teal-shadow text-card' : 'bg-sky-wash')}>
            {price === null ? 'Deleted' : '₹' + price}
          </li>)}
        </ol>
        <p>Lookup · {live === null ? 'not found' : '₹' + live}</p>
        <p>{files.length} {files.length === 1 ? 'file' : 'files'} · {writes} records written so far</p>
        <p className="mt-2">{full ? 'All six slots are full. Compact to keep writing.' : message}</p>
      </div>
      <div className="flex gap-2 mt-2">
        <button type="button" className="demo-choice grow" disabled={files.length === 0 || (files.length === 1 && live !== null)}
          onClick={() => {
            put(live === null ? [] : [{ price: live }])
            count(writes + Number(live !== null))
            describe(live === null ? 'The merge covered all older files. The marker can go too.' :
              'One price remains. Rewriting it added a write, even though the price stayed the same.')
          }}>Compact all files</button>
        <button type="button" className="btn-text text-teal" onClick={() => {
          put(sample); count(sample.length); describe('Both files are back. Try a deletion.')
        }}>Reset</button>
      </div>
      <p className="text-sm text-dim mt-1">One key, no snapshots or replicas. The count includes rewrites but excludes log entries.</p>
    </div>
  )
}

const failures = [
  { title: 'Before publishing', event: false, packed: false },
  { title: 'After publishing', event: true, packed: false },
  { title: 'After packing', event: true, packed: true },
]

export function RelayCrash() {
  const [stage, fail] = useState(0)
  const [outbox, store] = useState(true)
  const [inbox, remember] = useState(false)
  const point = failures[stage]!
  // The relay never recorded publication. Restart consumes both an earlier delivery and any repeat.
  const sent = Number(point.event) + Number(outbox)
  const jobs = inbox && sent ? 1 : sent
  return (
    <div className="card-demo" data-testid="relay-demo">
      <p className="font-extrabold">Order 123 was saved. Stop the relay before it records success.</p>
      <div role="group" aria-label="Point of failure" className="grid gap-1 mt-2">
        {failures.map((step, i) => <button key={step.title} type="button" className="demo-choice"
          aria-pressed={stage === i} onClick={() => fail(i)}>{step.title}</button>)}
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={outbox} onChange={e => store(e.currentTarget.checked)} />
        Save E7 with the order
      </label>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={inbox} onChange={e => remember(e.currentTarget.checked)} />
        Count E7 once at the warehouse
      </label>
      <div className="rounded-xl p-3 bg-card font-bold text-sm" role="status" aria-atomic="true">
        <p>At the crash · {point.packed ? '1 packing job' : point.event ? 'E7 on broker' : 'no event published'}</p>
        <p>On restart · {outbox ? 'publish E7' : 'nothing saved to send'}</p>
        <p className="mt-2 text-base text-teal-shadow">{sent} {sent === 1 ? 'delivery' : 'deliveries'} · {jobs} packing {jobs === 1 ? 'job' : 'jobs'}</p>
        <p>{!sent ? 'The warehouse has no way to find this order.' :
          jobs > 1 ? 'E7 arrived twice. Both copies created a job.' :
          sent > 1 ? 'The warehouse recognised the retry and skipped the second job.' :
            'One copy reached the warehouse. Try a different crash point.'}</p>
      </div>
    </div>
  )
}

export function LastSeat() {
  const [guard, enforce] = useState(false)
  const [history, run] = useState<string[]>([])
  const bookings = guard ? history.slice(0, 1) : history
  return (
    <div className="card-demo" data-testid="booking-demo">
      <p className="font-bold">Both buyers saw 12A free. Commit their bookings in either order.</p>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={guard}
          onChange={e => enforce(e.currentTarget.checked)} /> Replay with a unique seat key
      </label>
      <div className="grid grid-cols-2 gap-1">
        {['Mira', 'Dev'].map(name => <button type="button" key={name} className="demo-choice" aria-disabled={history.includes(name)}
          onClick={() => { if (!history.includes(name)) run([...history, name]) }}>
          {history.includes(name) ? name + ' · sent' : 'Book for ' + name}
        </button>)}
      </div>
      <div className="bg-card p-3 rounded-xl mt-2 font-bold text-sm" role="status" aria-atomic="true">
        <p>Flight 84 · seat 12A</p>
        {history.map(name => <p key={name}>{name} · {bookings.includes(name) ? 'Confirmed' : 'Seat just taken'}</p>)}
        <p className="mt-2 text-teal-shadow">{bookings.length === 0 ? 'No bookings yet' : bookings.length === 2 ?
          'Double booking. Two confirmations for one seat.' :
          history.length === 2 ? 'One confirmation. Let the other buyer choose again.' : 'One confirmation. Now try the other buyer.'}</p>
      </div>
      <button type="button" className="btn-text text-teal min-h-11" onClick={() => run([])}>Clear bookings</button>
    </div>
  )
}
