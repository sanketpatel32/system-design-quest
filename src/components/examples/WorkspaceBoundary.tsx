import { useState } from 'react'
import { Toggle } from './LabControls'

const shops = ['Lotus', 'Cedar']
const totals = [18, 42]
export function TenantTotals() {
  const [scoped, scope] = useState(false)
  const [cache, visit] = useState<{ first?: number; current?: number; seen: number[]; hit?: boolean }>({ seen: [] })
  const { first, current, hit, seen } = cache
  const source = scoped ? current : first
  return (
    <div className="card-demo" data-testid="tenant-totals">
      <p className="font-bold">Load either shop’s orders, then the other’s. Does the second shop see its own total?</p>
      <div className="grid grid-cols-2 gap-2 my-2">
        {shops.map((shop, i) => <button type="button" key={shop} className="demo-choice"
          onClick={() => visit({
            first: first ?? i, current: i, hit: seen.includes(i), seen: seen.includes(i) ? seen : [...seen, i],
          })}>
          Open {shop}<span className="block text-sm font-semibold">{totals[i]} orders</span>
        </button>)}
      </div>
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm">
        {current === undefined || source === undefined ? <p>Empty cache. The first visit reads the shop’s own data.</p> :
          <>
            <p className="text-sm font-mono">Key · {scoped && shops[current] + '/'}today</p>
            <p className="font-display text-xl my-1">{shops[current]} shows {totals[source]} orders</p>
            <p>{(scoped ? hit : hit || seen.length > 1) ? 'Reused ' + shops[source] + '’s cached total.' :
              'Read from the database and cached for next time.'}</p>
            <strong className={current === source ? 'text-right-ink' : 'text-wrong-ink'}>
              {current === source ? 'Matches this shop.' : 'Wrong shop. The shared key mixed their data.'}
            </strong>
          </>}
      </div>
      <Toggle label="Replay with the verified shop in the key" on={scoped} change={scope} />
      <button type="button" className="demo-choice w-full" onClick={() => visit({ seen: [] })}>Clear cache and visits</button>
    </div>
  )
}

export function PolicyFailure() {
  const [decision, decide] = useState(2)
  const [privateMap, restrict] = useState(false)
  const allowed = decision === 0
  return (
    <div className="card-demo" data-testid="policy-failure">
      <p className="font-bold">Theatre staff want a hall map and a refund. Choose the reply from the permission service.</p>
      <div className="flex flex-wrap gap-1 mt-2" role="group" aria-label="Permission service result">
        {['Allow', 'Deny', 'Timeout'].map((name, i) => <button key={name} type="button" className="demo-choice grow"
          aria-pressed={decision === i} onClick={() => decide(i)}>{name}</button>)}
      </div>
      <Toggle label="Map includes private booking notes" on={privateMap} change={restrict} />
      <div className="p-3 bg-card rounded-xl text-sm" role="status" aria-atomic>
        <p className="font-bold">Map · {privateMap ? allowed ? 'Staff view' : 'Unavailable' : 'Public view'}</p>
        <div className="grid grid-cols-7 gap-1 my-2 max-w-60" aria-hidden>
          {Array.from({ length: 21 }, (_, i) => <i key={i} className={'h-5 rounded-t-md border-b-4 ' +
            (i % 7 === 3 ? 'invisible' : privateMap && !allowed ? 'bg-rail border-dim' :
              privateMap ? 'bg-lilac-soft border-lilac-shadow' : 'bg-sky-edge border-teal-shadow')} />)}
        </div>
        <p className="font-bold">Refund · {allowed ? 'Authorised' : 'Not sent'}</p>
        <p>{allowed ? 'The current policy grants the requested staff actions.' :
          decision === 1 ? 'The service answered. The staff account lacks permission.' :
            'Decision unavailable. Leave the ticket alone and report the outage.'}</p>
      </div>
    </div>
  )
}

export function PreviewWorker() {
  const [all, share] = useState(true)
  const [network, connect] = useState(true)
  const [oversize, grow] = useState(false)
  return (
    <div className="card-demo" data-testid="preview-worker">
      <p className="font-bold">Make a preview of picture 3. Keep other photos private and return the result locally. The gallery accepts up to 2 MB.</p>
      <Toggle label="Share the whole album" on={all} change={share} />
      <Toggle label="Allow a network connection" on={network} change={connect} />
      <Toggle label="Simulate a 9 MB result" on={oversize} change={grow} />
      <div role="status" aria-atomic className="p-3 rounded-xl bg-card text-sm">
        <div className="grid grid-cols-5 gap-1 mb-2" aria-hidden>
          {[1, 2, 3, 4, 5].map(n => <div key={n} className={'aspect-square grid place-items-center rounded font-extrabold ' +
            (n === 3 ? 'bg-teal-shadow text-card' : all ? 'bg-gold-soft-2 text-gold-ink-2' : 'border-2 border-dashed border-rail text-dim')}>
            {all || n === 3 ? n : '–'}
          </div>)}
        </div>
        <p>Visible · {all ? 'All five pictures' : 'Only picture 3'}</p>
        <p>Network · {network ? 'Available' : 'Off'}</p>
        <strong className="block my-1">{oversize ? '9 MB rejected' : '1 MB preview accepted'}</strong>
        {oversize ? 'The receiver stops an oversized result even if the worker is isolated.' :
          all || network ? 'The job works, but the converter has extra access.' : 'The worker needs only one picture and the local result channel.'}
      </div>
    </div>
  )
}
