import { useId, useState } from 'react'
import type { LessonCard } from '../../content/types'

export function ChatBuckets({ card }: { card: LessonCard }) {
  const take = card.id === 't22-c3' ? 50 : 20
  const [today, receive] = useState(2)
  const [previous, search] = useState(false)
  const id = useId()
  const now = Math.min(take, today)
  const earlier = previous ? take - now : 0
  return (
    <div className="card-demo" data-testid="chat-buckets">
      <p className="font-bold">It’s 1 June. Fetch the latest {take} messages in room 7, even if some came in last month.</p>
      <label htmlFor={id} className="block mt-3 text-sm font-bold">Messages today · {today}</label>
      <input type="range" min={0} max={take + 10} value={today} className="sdq-range w-full block" id={id}
        onChange={e => receive(e.currentTarget.valueAsNumber)} style={{ '--fill': today / (take + 10) * 100 + '%' } as React.CSSProperties} />
      <label className="flex gap-2 items-center min-h-11 cursor-pointer text-sm font-bold">
        <input type="checkbox" checked={previous} className="size-5 shrink-0 accent-teal-shadow"
          onChange={e => search(e.currentTarget.checked)} />
        Read May if June falls short
      </label>
      <div role="status" aria-atomic="true" className="mt-2 rounded-xl bg-card p-3 text-sm font-bold">
        <p>June · {now} {now === 1 ? 'message' : 'messages'}</p>
        <p>May · {earlier ? earlier + (earlier === 1 ? ' message' : ' messages') : 'skipped'}</p>
        <div className="flex bg-rail w-full h-5 rounded-lg my-2 overflow-hidden" aria-hidden>
          <span className="bg-teal-shadow" style={{ width: now / take * 100 + '%' }} />
          <span className="bg-flame-ink" style={{ width: earlier / take * 100 + '%' }} />
        </div>
        <strong>{now + earlier} of {take} · {earlier ? '2 partitions read' : '1 partition read'}</strong>
        <p className="mt-1">{earlier ? 'May has enough history to fill the gap.' : now === take ?
          'The first partition fills the page. No older lookup needed.' :
          'The screen is missing ' + (take - now) + '. Earlier messages are in the May partition.'}</p>
      </div>
    </div>
  )
}

export function RestaurantBatch() {
  const [size, choose] = useState(1)
  const [unique, combine] = useState(false)
  const [delay, move] = useState(2)
  const id = useId()
  const lookups = unique ? 10 : 50
  const batches = Math.ceil(lookups / size)
  const trips = 1 + batches
  return (
    <div className="card-demo" data-testid="batch-demo">
      <p className="font-bold">50 orders from 10 restaurants. Can you fetch all the names in three trips or fewer?</p>
      <fieldset className="mt-3">
        <legend className="font-bold text-sm">IDs per restaurant query</legend>
        <div className="grid grid-cols-4 gap-1.5 mt-1">
          {[1, 5, 10, 50].map(n => <button className="demo-choice" type="button" key={n}
            aria-pressed={size === n} onClick={() => choose(n)}>{n}</button>)}
        </div>
      </fieldset>
      <label className="my-1 flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={unique}
          onChange={e => combine(e.currentTarget.checked)} />
        Send each restaurant ID only once
      </label>
      <label htmlFor={id} className="text-sm font-bold block">One round trip · {delay} ms</label>
      <input type="range" className="sdq-range w-full block" id={id} min={1} max={40} step={1}
        value={delay} onChange={e => move(e.currentTarget.valueAsNumber)} aria-valuetext={delay + ' milliseconds'}
        style={{ '--fill': (delay - 1) / 39 * 100 + '%' } as React.CSSProperties} />
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card tabular-nums text-sm">
        <p className="font-bold">1 list + {batches} {batches === 1 ? 'batch' : 'batches'} · {trips} trips</p>
        <div className="my-2 flex flex-wrap gap-1" aria-hidden>
          {Array.from({ length: trips }, (_, i) =>
            <span key={i} className={'size-2.5 rounded-sm ' + (i ? 'bg-teal-shadow' : 'bg-flame-ink')} />)}
        </div>
        <p className="font-extrabold text-base">{trips * delay} ms waiting · {trips <= 3 ? 'Within budget' : 'Over budget'}</p>
        {trips === 2 && !unique ? 'One batch fits all 50 IDs. Can you get the same result with fewer IDs?' :
          'The app sends ' + lookups + ' IDs in groups of up to ' + size + '. The order list is a separate trip.'}
      </div>
      <p className="mt-2 text-sm text-dim">This counts network time only. Each query waits for the previous one.</p>
    </div>
  )
}

export function FolderMove() {
  const [target, move] = useState('Home')
  const [blocked, reject] = useState(false)
  const path = target === 'Music' ? 'Home / Music / Photos' : 'Home / Photos'
  return (
    <div className="card-demo" data-testid="folder-demo">
      <p className="font-bold">Move Photos and both of its subfolders. Which move would make a loop?</p>
      <fieldset className="my-3">
        <legend className="mb-1 text-sm font-extrabold">Put Photos inside</legend>
        <div className="grid grid-cols-3 gap-1">
          {['Home', 'Music', 'Kochi'].map(label => <button key={label} type="button" className="demo-choice"
            aria-pressed={label === (blocked ? 'Kochi' : target)} onClick={() => {
              reject(label === 'Kochi')
              if (label !== 'Kochi') move(label)
            }}>{label}</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm">
        <strong className="text-base">{blocked ? 'Move refused' : target === 'Home' ? 'Original tree' : 'Moved under Music'}</strong>
        <ol className="my-2 space-y-1 font-bold">
          {['', ' / Trips', ' / Trips / Kochi'].map(s => <li key={s} className="bg-paper-2 rounded-lg px-2 py-1">{path}{s}</li>)}
        </ol>
        <p>{blocked ? 'Kochi is already below Photos. A move would give us Photos → Trips → Kochi → Photos.' :
          target === 'Home' ? 'Photos points to Home. Trips and Kochi point to their own parents.' :
            'Only the parent ID of Photos changed. Storing full paths would require three edits.'}</p>
      </div>
    </div>
  )
}
