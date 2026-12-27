import { useState } from 'react'

export function SerialBars() {
  const [cores, assign] = useState(4)
  const [setup, improve] = useState(false)
  const serial = setup ? 5 : 20
  const total = serial + 80 / cores
  return (
    <div className="card-demo" data-testid="serial-time">
      <p className="font-bold">A film export spends 20 seconds opening the source and 80 drawing frames on one core. Can you finish within 25 seconds?</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-extrabold mb-1">Cores for drawing</legend>
        <div className="flex flex-wrap gap-1">
          {[1, 2, 4, 8, 16].map(n => <button className="demo-choice grow min-w-11" type="button" key={n} aria-pressed={cores === n}
            onClick={() => assign(n)}>{n}</button>)}
        </div>
      </fieldset>
      <label className="flex gap-2 items-center text-sm min-h-11 font-bold cursor-pointer my-1">
        <input type="checkbox" checked={setup} className="size-5 shrink-0 accent-teal-shadow" onChange={e => improve(e.currentTarget.checked)} />
        Cut setup to 5 seconds
      </label>
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        {[[20, 80], [serial, total - serial]].map(([fixed, draw], i) => <div className="mb-2" key={i}>
          <p>{i ? 'New' : 'Original'} · {fixed} s setup + {draw} s drawing</p>
          <div className="flex h-5 rounded-md overflow-hidden my-1 relative bg-paper-2" aria-hidden>
            <i className="bg-gold-ink-2" style={{ width: fixed + '%' }} />
            <i className="bg-teal-shadow" style={{ width: draw + '%' }} />
            <i className="absolute inset-y-0 left-1/4 border-l-2 border-dashed border-chalk" />
          </div>
        </div>)}
        <strong>Export · {total} s · {total <= 25 ? 'On time' : total - 25 + ' s late'}</strong>
      </div>
      <p className="mt-2 text-dim text-sm">The line marks 25 s. Only the drawing time divides evenly across cores.</p>
    </div>
  )
}

export function Rcu() {
  const [published, publish] = useState(false)
  const [closed, finish] = useState(false)
  const [newer, start] = useState(false)
  const [checked, test] = useState(false)
  const [removed, free] = useState(false)
  return (
    <div className="card-demo" data-testid="rcu-demo">
      <p className="font-bold">A is using route v1. Publish a new route and see when the old copy can be reclaimed.</p>
      <div className="grid my-2 gap-1">
        <button className="demo-choice" type="button" disabled={published} onClick={() => publish(true)}>Publish route v2</button>
        <button className="demo-choice" type="button" disabled={!published || newer} onClick={() => start(true)}>Start reader B</button>
        <button className="demo-choice" type="button" disabled={closed} onClick={() => { finish(true); test(false) }}>Finish reader A</button>
      </div>
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        <p>Current route · {published ? 'v2' : 'v1'}</p>
        <p>A · {closed ? 'Finished' : 'Reading v1'}</p>
        <p>B · {newer ? 'Reading v2' : 'Waiting to start'}</p>
        <strong className="mt-2 block">{removed ? 'v1 reclaimed. Readers of v2 can carry on.' : checked ?
          'Keep v1. Reader A could still use it.' : !published ? 'v1 is still the published route.' :
            closed ? 'Grace period complete in this model.' : 'Two versions are in memory.'}</strong>
      </div>
      <button className="demo-choice w-full mt-2" type="button" disabled={!published || removed} onClick={() => {
        if (closed) free(true)
        else test(true)
      }}>Try reclaiming v1</button>
      <p className="text-sm text-dim mt-2">A is the only earlier reader. This trace assumes the grace period is confirmed as soon as those readers are clear.</p>
    </div>
  )
}
