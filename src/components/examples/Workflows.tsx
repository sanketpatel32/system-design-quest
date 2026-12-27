import { useState } from 'react'

const start = { done: 0, lag: 0, message: 'Start a batch. The replica can copy two rows per second.' }
const length = 12

export function Checkpoint() {
  const [chunk, pick] = useState(4)
  const [{ done, lag, message }, update] = useState(start)
  const size = Math.min(chunk, length - done)
  const remaining = Math.max(0, lag - 2)
  const guarded = lag > 2
  const write = (fail: boolean) => {
    if (guarded || !size) return
    if (fail) {
      update({ done, lag: remaining, message: 'The batch rolled back. Resume from row ' + (done + 1) + '.' })
    } else {
      const next = done + size
      update({ done: next, lag: remaining + size, message: 'Rows ' + (done + 1) + '–' + next + ' and their checkpoint committed together.' })
    }
  }
  return (
    <div className="card-demo" data-testid="batch-demo">
      <p className="font-bold">Fill 12 rows. Each batch takes one second and commits at the end. Pause when the replica is over a second behind.</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Batch size">
        {[2, 4, 6].map(n => <button type="button" key={n} className="demo-choice" aria-pressed={chunk === n}
          onClick={() => pick(n)}>{n} rows</button>)}
      </div>
      <div className="bg-card p-3 rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        {[done, done - lag].map((n, i) => <div key={i}>
          <p>{i ? 'Replica' : 'Primary'} · {n} of {length}</p>
          <div className="flex gap-1 mt-1 mb-2" aria-hidden>
            {Array.from({ length }, (_, j) => <span key={j} className={'flex-1 h-6 rounded-sm ' + (j < n ? 'bg-teal-shadow' : 'bg-rail')} />)}
          </div>
        </div>)}
        <p>Checkpoint · {done ? 'row ' + done : 'none'}</p>
        <p>Time to catch up · {lag / 2} s</p>
        <p className="mt-2">{message}</p>
        <strong className="block mt-1 text-teal-shadow">{done === length ? lag ? 'All written. Let the replica finish.' : 'Both copies complete.' :
          guarded ? 'Paused until the replica catches up.' : 'Next batch starts at row ' + (done + 1) + '.'}</strong>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1">
        <button type="button" className="demo-choice" onClick={() => write(false)} disabled={guarded || !size}>Commit batch</button>
        <button type="button" className="demo-choice" onClick={() => write(true)} disabled={guarded || !size}>Crash mid-batch</button>
        <button type="button" className="demo-choice" disabled={!lag} onClick={() => update({
          done, lag: remaining, message: 'Waited one second without adding work.',
        })}>Wait 1 s</button>
        <button type="button" className="btn-text text-teal" onClick={() => update(start)}>Reset</button>
      </div>
    </div>
  )
}

export function DeletedNote() {
  const [marker, keep] = useState(false)
  const [removed, remove] = useState(false)
  const [sync, reconnect] = useState(false)
  const stale = removed && !sync
  const gone = removed && (!sync || marker)
  return (
    <div className="card-demo" data-testid="deletion-demo">
      <p className="font-bold">A phone goes offline with a copy of the shopping list. This simulation accepts an old copy unless it sees a delete marker.</p>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={marker} onChange={e => keep(e.currentTarget.checked)} />
        Replay with a delete marker
      </label>
      <div className="bg-card p-3 rounded-xl font-bold text-sm" aria-atomic="true" role="status">
        <p>Server · {gone ? marker ? 'Deleted ID 7' : 'No record' : 'Shopping list'}</p>
        <p>Phone · {sync && gone ? 'List removed' : 'Shopping list'}</p>
        <p className="mt-2 text-teal-shadow">{!removed ? 'Delete the server copy first.' :
          stale ? 'The phone still has its offline copy.' : marker ?
            'The server remembers the deletion. Sync removes the phone’s copy.' :
            'The old list came back. The server treated it as a new note.'}</p>
      </div>
      <div className="grid grid-cols-2 gap-1 mt-2">
        <button type="button" className="demo-choice" aria-disabled={removed} onClick={() => remove(true)}>Delete list</button>
        <button type="button" className="demo-choice" disabled={!removed} aria-disabled={sync} onClick={() => reconnect(true)}>Sync phone</button>
      </div>
      <button type="button" className="btn-text text-teal min-h-11" onClick={() => { remove(false); reconnect(false) }}>Start again</button>
    </div>
  )
}
