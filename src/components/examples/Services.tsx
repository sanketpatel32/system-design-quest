import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function GatewayCert() {
  const [loaded, reload] = useState([false, false])
  const [tomorrow, wait] = useState(false)
  const old = loaded.filter(current => !current).length
  return (
    <div className="card-demo" data-testid="gateway-cert">
      <p className="font-bold">Renewal has saved a new certificate. Load it on two gateways before the old one expires tomorrow.</p>
      <div className="mt-2 grid grid-cols-2 gap-1" role="group" aria-label="Gateways">
        {['East', 'West'].map((name, i) =>
          <button type="button" key={i} className="demo-choice" disabled={loaded[i]}
            onClick={() => reload(loaded.map((v, n) => n === i || v))}>{loaded[i] ? name + ' loaded' : 'Reload ' + name}</button>)}
      </div>
      <Toggle label="Check tomorrow at noon" on={tomorrow} change={wait} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-extrabold">Remaining certificate life</p>
        {['File', 'East', 'West'].map((name, i) => {
          const days = (i === 0 || loaded[i - 1] ? 90 : 1) - Number(tomorrow)
          return <div key={name} className="my-2">
            <div className="flex gap-1 justify-between">
              <span>{name}</span>
              <strong>{days === 0 ? 'Expired' : days === 1 ? '1 day' : days + ' days'}</strong>
            </div>
            <div aria-hidden className="rounded bg-rail h-2 overflow-hidden mt-1">
              <div className={'h-full ' + (days === 1 ? 'bg-wrong-ink' : 'bg-teal-shadow')}
                style={{ width: days / 90 * 100 + '%' }} />
            </div>
          </div>
        })}
        <p>{!old ? 'Both gateways serve the replacement.' : !tomorrow ? 'Check the date clients see. A file update alone leaves an old version running.' :
          old === 1 ? 'One gateway has expired. Some fresh connections fail.' : 'Both gateways have expired. New clients cannot connect.'}</p>
      </div>
    </div>
  )
}

export function LedgerCall() {
  const [service, connect] = useState(1)
  const [action, change] = useState(1)
  const [current, verify] = useState(true)
  const grant = service === 0 ? action === 1 : action === 0
  return (
    <div className="card-demo" data-testid="ledger-call">
      <p className="font-bold">Payments can add entries. Reports can read totals. Which requests reach the ledger and which ones can it complete?</p>
      <Choice label="Service" labels={['Payments', 'Reports']} index={service} choose={connect} />
      <Choice label="Request" labels={['Read totals', 'Add entry']} index={action} choose={change} />
      <Toggle label="Valid client certificate" on={current} change={verify} />
      <div className="rounded-xl p-3 text-sm bg-card" role="status" aria-atomic>
        <p>Connection · {current ? 'Identity verified' : 'Refused'}</p>
        <p>Action · {!current ? 'Not evaluated' : grant ? 'Allowed' : 'Denied'}</p>
        <strong className="block mt-2">{!current ? 'The client identity check failed before the operation could run.' :
          grant ? 'The verified caller has permission for this action.' :
            'This service is known. Its policy does not include this operation.'}</strong>
      </div>
      <p className="mt-2 text-sm text-dim">The server certificate and all other checks pass in this example.</p>
    </div>
  )
}

export function PartnerKeys() {
  const [separate, split] = useState(false)
  const [removed, retire] = useState(false)
  const tillWorks = separate || !removed
  return (
    <div className="card-demo" data-testid="partner-keys">
      <p className="font-bold">The outgoing partner’s grant ends today. Can the till still record a sale?</p>
      <Choice label="Key plan" labels={['Shared', 'One per integration']} index={Number(separate)}
        choose={i => { split(!!i); retire(false) }} />
      <div role="status" aria-atomic className="p-3 rounded-xl text-sm bg-card">
        {([['Till', separate ? 'T' : 'A', tillWorks], ['Courier', separate ? 'C' : 'A', !removed]] as const).map(([label, id, active]) =>
          <div key={label} className="flex items-center gap-2 mb-2 font-bold">
            <span className={'size-9 shrink-0 grid place-items-center rounded-lg ' +
              (active ? 'bg-teal-shadow text-card' : 'bg-wrong-wash text-wrong-ink')}>{id}</span>
            <p>{label} · {active ? 'Connected' : 'Offline'}</p>
          </div>)}
        <p>{!removed ? 'End the grant used by the courier. The letters are public record IDs.' :
          tillWorks ? 'Only the courier lost access. The till uses its own grant.' :
            'Both rely on A. Retiring the shared key interrupted the shop.'}</p>
      </div>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => retire(!removed)}>
        {removed ? 'Restart the rehearsal' : 'Retire key ' + (separate ? 'C' : 'A')}
      </button>
    </div>
  )
}
