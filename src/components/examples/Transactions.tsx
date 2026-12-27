import { useState } from 'react'

export function PointsTransfer() {
  const [together, group] = useState(false)
  const [stop, choose] = useState(1)
  const rolledBack = together && stop < 3
  const a = !rolledBack && stop >= 1 ? 50 : 100
  const b = !rolledBack && stop >= 2 ? 100 : 50
  return (
    <div className="card-demo" data-testid="points-transfer">
      <p className="font-bold">Send 50 points from A to B. Stop the app mid-transfer and check both balances after restart.</p>
      <fieldset className="mt-3">
        <legend className="font-bold text-sm mb-1">Stop after</legend>
        <div className="grid grid-cols-3 gap-1">
          {['Debit A', 'Credit B', 'Finish'].map((name, i) => <button type="button" className="demo-choice" key={name}
            aria-pressed={stop === i + 1} onClick={() => choose(i + 1)}>{name}</button>)}
        </div>
      </fieldset>
      <label className="flex gap-2 min-h-11 my-1 items-center cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={together}
          onChange={e => group(e.currentTarget.checked)} />
        Commit both changes at Finish
      </label>
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic="true">
        <div className="grid grid-cols-2 gap-2">
          {[a, b].map((v, i) =>
            <div key={i} className="rounded-lg p-2 bg-paper-2 text-center">
              <p className="font-bold">{i ? 'B' : 'A'} · {v} points</p>
              <div className="flex justify-center gap-1 mt-1" aria-hidden>
                {[0, 1].map(n => <span key={n} className={'grid place-items-center rounded-full size-8 font-display ' +
                  (v > 50 * n ? 'bg-flame-ink text-card' : 'border-2 border-dashed border-rail')}>{v > 50 * n && '50'}</span>)}
              </div>
            </div>)}
        </div>
        <strong className="block text-base mt-2">After recovery · {a + b} of 150 points</strong>
        {rolledBack ? 'No commit record. Recovery discards both pending changes and the players keep their original balances.' :
          a + b !== 150 ? 'The debit committed alone. The credit never ran.' : together ?
            'Both changes committed together. The transfer survives the restart.' :
            'The separate commits happened to finish. Try stopping just after the debit.'}
      </div>
    </div>
  )
}

const people = ['Anu', 'Dev']
export function Rota() {
  const [serial, protect] = useState(false)
  const [actions, update] = useState<number[]>([])
  const seen = new Map<number, number>()
  const off = new Set<number>()
  const timeline = actions.map(i => {
    const count = seen.get(i)
    if (count == null) {
      seen.set(i, 2 - off.size)
      return people[i] + ' sees ' + (2 - off.size) + ' on duty.'
    }
    if (count < 2) return people[i] + ' has to stay.'
    if (serial && off.size) return people[i] + ' retries, sees one and stays.'
    off.add(i)
    return people[i] + ' clocks out.'
  })
  return (
    <div className="card-demo" data-testid="rota-demo">
      <p className="font-bold">One person must stay. Let both check before either clocks out, then change the order.</p>
      <label className="flex gap-2 items-center min-h-11 my-1 text-sm font-bold cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={serial}
          onChange={e => protect(e.currentTarget.checked)} />
        Replay with Serializable and retry
      </label>
      <div className="grid grid-cols-2 gap-2">
        {people.map((name, i) => {
          const checked = seen.has(i)
          const done = actions.filter(a => a === i).length === 2
          return <button key={name} type="button" className="demo-choice" aria-disabled={done}
            onClick={() => { if (!done) update([...actions, i]) }}>
            {name} · {done ? off.has(i) ? 'Off duty' : 'Staying' : checked ? 'Try to leave' : 'Check'}
          </button>
        })}
      </div>
      <div className="rounded-xl bg-card p-3 mt-2 text-sm" role="status" aria-atomic="true">
        <strong className="text-base">On duty · {people.filter((_, i) => !off.has(i)).join(' and ') || 'Nobody'}</strong>
        <ol className="my-2">{timeline.map((text, i) => <li key={i}>{i + 1}. {text}</li>)}</ol>
        {off.size === 2 ? 'Write skew. Both checks passed, but the shift is empty.' :
          actions.length === 4 ? 'One operator remains. Undo a step or replay the same order.' :
            'Choose an operator to take the next step.'}
      </div>
      <div className="flex justify-between text-sm">
        <button type="button" className="btn-text text-teal" disabled={!actions.length} onClick={() => update(actions.slice(0, -1))}>Undo</button>
        <button type="button" className="btn-text text-teal" onClick={() => update([])}>Start again</button>
      </div>
      <p className="text-sm text-dim">One possible PostgreSQL schedule. Either transaction could be asked to retry.</p>
    </div>
  )
}

export function SeatVersions() {
  const [stage, change] = useState(0)
  const [lock, request] = useState(false)
  const committed = stage === 1
  const waiting = lock && stage === 0
  return (
    <div className="card-demo" data-testid="seat-versions">
      <p className="font-bold">Mira updates seat 12 from Free to Held. What does Dev’s new Read Committed query see?</p>
      <div className="grid grid-cols-2 gap-1 mt-2">
        <button type="button" className="demo-choice" aria-pressed={!lock} onClick={() => request(false)}>SELECT</button>
        <button type="button" className="demo-choice" aria-pressed={lock} onClick={() => request(true)}>FOR UPDATE</button>
      </div>
      <fieldset className="my-3">
        <legend className="text-sm font-bold mb-1">Mira’s transaction</legend>
        <div className="grid grid-cols-3 gap-1">
          {['Open', 'Commit', 'Roll back'].map((label, i) => <button type="button" className="demo-choice"
            key={label} aria-pressed={stage === i} onClick={() => change(i)}>{label}</button>)}
        </div>
      </fieldset>
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic="true">
        <p>Committed · {committed ? 'Held' : 'Free'}</p>
        <p>Pending · {stage === 0 ? 'Held' : 'None'}</p>
        <strong className="block text-base my-2">Dev · {waiting ? 'Waiting for Mira' : committed ? 'Held' : 'Free'}</strong>
        {waiting ? 'The locking read needs the same row. Finish Mira’s transaction to let it proceed.' :
          stage === 0 ? 'A plain read can use the previous committed version. Seeing Free gives Dev no reservation.' :
            committed ? 'The new query sees the committed hold.' : 'Mira released the lock without saving the hold.'}
      </div>
    </div>
  )
}
