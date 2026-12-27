import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function ZonePlaces() {
  const [spare, add] = useState(1)
  const [lost, lose] = useState(true)
  const [replay, recover] = useState(false)
  const replacements = lost && replay ? Math.min(3, spare * 2) : 0
  const counts = [3 + Math.ceil(replacements / 2), 3 + Math.floor(replacements / 2), lost ? 0 : 3]
  const total = counts.reduce((a, b) => a + b)
  return (
    <div className="card-demo" data-testid="zone-places">
      <p className="font-bold">Return to nine workers without zone C. Compare the first moment after a failure with the end of recovery.</p>
      <Choice label="Spare places per zone" labels={['0', '1', '2', '3']} index={spare} choose={add} />
      <Toggle label="Zone C offline" on={lost} change={lose} />
      <Choice label="When?" labels={['Immediately', 'After replacement']} index={Number(replay)} choose={i => recover(!!i)} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        {counts.map((count, i) => <div key={i} className="mb-2 flex items-center gap-2">
          <span className="font-bold">{'ABC'[i]} · {count}</span>
          <div className="flex gap-1 grow" aria-hidden>
            {Array.from({ length: 3 + spare }, (_, k) => <i key={k} className={'rounded grow h-5 ' +
              (i === 2 && lost ? 'bg-wrong-soft' : k < count ? 'bg-teal-shadow' : 'border-2 border-dashed border-dim')} />)}
          </div>
        </div>)}
        <strong>{total} available · {9 - total} missing</strong>
        <p>{!lost ? 'The original three zones are in service.' : !replay ? 'Six survive the loss, regardless of spare places.' :
          total < 9 ? 'The surviving zones have too few places. Increase the spare capacity.' :
            'All three replacements fit, assuming the placement rules permit two zones.'}</p>
      </div>
    </div>
  )
}

export function ZonalDisk() {
  const [node, select] = useState(1)
  const [offline, fail] = useState(false)
  const [disk, change] = useState(0)
  const original = disk === 0
  const blocked = node === 0 && offline || node === 1 && original
  return (
    <div className="card-demo" data-testid="zonal-disk">
      <p className="font-bold">Recover db-1. Its disk in A has orders up to 10:15. A snapshot from 10:00 is available in both zones.</p>
      <Choice label="Free machine" labels={['Zone A', 'Zone B']} index={node} choose={select} />
      <Toggle label="Zone A is down" on={offline} change={fail} />
      <Choice label="Storage" labels={['Original disk', 'Restore local copy', 'Blank disk']} index={disk} choose={change} />
      <div role="status" aria-atomic className="rounded-xl p-3 text-sm bg-card">
        <p className="font-bold">db-1 · {blocked ? 'Pending' : disk === 2 ? 'Empty' : 'Orders through ' + (original ? '10:15' : '10:00')}</p>
        <p className="mt-1">{!node && offline ? 'No machine can start in A while the zone is down.' :
          blocked ? 'A machine in B cannot attach the original disk in A.' :
            original ? 'The member can reuse its original data after the earlier writer has stopped.' :
              disk === 1 ? 'The snapshot leaves 15 minutes to reconcile. Check recent sales before reopening.' :
                'The server can start, but it has no order history.'}</p>
      </div>
    </div>
  )
}

export function SafeDrain() {
  const [extra, start] = useState(0)
  const [moved, move] = useState(false)
  const [denied, warn] = useState(false)
  const ready = 2 + Number(extra === 2) - Number(moved)
  return (
    <div className="card-demo" data-testid="safe-drain">
      <p className="font-bold">Move the menu off node 7 while keeping two ready copies. A new copy takes time to load.</p>
      <div className="grid gap-2 my-2">
        <button type="button" className="demo-choice" disabled={extra === 2}
          onClick={() => { start(extra + 1); warn(false) }}>{['Start a third copy', 'Finish loading the menu', 'Third copy ready'][extra]}</button>
        <button type="button" className="demo-choice" disabled={moved}
          onClick={() => { if (ready > 2) move(true); else warn(true) }}>Request eviction from node 7</button>
        <button type="button" className="demo-choice" onClick={() => { start(0); warn(false); move(false) }}>Replay</button>
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">{ready} ready · 2 required</p>
        <ul className="mt-1 mb-2">
          <li>Node 6 · Serving</li>
          <li>Node 7 · {moved ? 'Drained' : 'Serving'}</li>
          <li>Node 8 · {['Empty', 'Loading', 'Serving'][extra]}</li>
        </ul>
        <p>{denied ? 'Eviction refused. Removing one now would leave just one ready copy.' :
          moved ? 'Eviction allowed. Nodes 6 and 8 can serve the menu during maintenance.' :
            extra === 2 ? 'There is now room to move one copy.' : 'Only ready copies count towards the budget.'}</p>
      </div>
    </div>
  )
}
