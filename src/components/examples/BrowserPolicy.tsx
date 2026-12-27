import { useState } from 'react'

const page = new URL('https://shop.example/orders')
const effectivePort = (url: URL) => url.port || (url.protocol === 'https:' ? '443' : '80')

/** Use the browser URL parser locally. No links, fetches, arbitrary schemes or requests. */
export function Origin() {
  const [scheme, setScheme] = useState('https')
  const [host, setHost] = useState('api.shop.example')
  const [port, setPort] = useState('')
  const next = new URL(scheme + '://' + host + (port ? ':' + port : '') + '/items')
  const differences = [
    page.protocol !== next.protocol && 'scheme',
    page.hostname !== next.hostname && 'host',
    effectivePort(page) !== effectivePort(next) && 'port',
  ].filter(Boolean)
  return (
    <div className="card-demo" data-testid="origin-demo">
      <p className="font-bold">Match the origin of this page.</p>
      <p className="my-2 rounded-xl bg-card p-2 font-mono text-sm">{page.href}</p>
      <div className="flex flex-wrap gap-2 font-bold text-sm">
        <label className="grow">Scheme
          <select className="field mt-1 w-full" value={scheme} onChange={e => setScheme(e.currentTarget.value)}>
            <option>http</option><option>https</option>
          </select>
        </label>
        <label className="grow">Port
          <select className="field mt-1 w-full" value={port} onChange={e => setPort(e.currentTarget.value)}>
            <option value="">Default</option><option>443</option><option>8443</option>
          </select>
        </label>
        <label className="w-full">Host
          <select className="field mt-1 w-full" value={host} onChange={e => setHost(e.currentTarget.value)}>
            <option>api.shop.example</option><option>shop.example</option><option>www.shop.example</option>
          </select>
        </label>
      </div>
      <div className="mt-2 font-bold text-sm" role="status" aria-atomic="true">
        <p className="font-mono bg-card rounded-xl p-2">{next.origin}<wbr />{next.pathname}</p>
        <p className="mt-2">Effective port · {effectivePort(next)}</p>
        <p>{page.origin === next.origin ? 'Same origin. The paths can differ.' : 'Different origin. Check the ' + differences.join(' and ') + '.'}</p>
      </div>
    </div>
  )
}

/** Model two independent browser checks. No third-party files are loaded. */
export function ReleasePolicy() {
  const [enforce, setMode] = useState(false)
  const [approved, approve] = useState(false)
  const [pinned, pin] = useState(true)
  const blocked = enforce && !approved
  return (
    <div className="card-demo" data-testid="policy-demo">
      <p className="font-bold">Test a new script policy on a model checkout. The stylesheet has a separate integrity check.</p>
      <div className="grid grid-cols-2 gap-2 my-2" role="group" aria-label="Script policy">
        {['Report only', 'Enforce'].map((name, i) =>
          <button key={name} type="button" className="demo-choice" aria-pressed={enforce === (i === 1)}
            onClick={() => setMode(i === 1)}>{name}</button>)}
      </div>
      <label className="flex gap-2 items-center min-h-11 font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={approved} onChange={e => approve(e.currentTarget.checked)} />
        Checkout script has the matching nonce
      </label>
      <label className="flex gap-2 items-center min-h-11 font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={pinned} onChange={e => pin(e.currentTarget.checked)} />
        Stylesheet matches the pinned file
      </label>
      <div className="bg-card rounded-xl p-3 mt-1 text-sm font-semibold" role="status" aria-atomic="true">
        <p className="font-extrabold">Script · {blocked ? 'blocked' : approved ? 'allowed' : 'runs with a warning'}</p>
        <p className="font-extrabold mb-2">Styles · {pinned ? 'applied' : 'rejected'}</p>
        <p>{blocked ? 'Check how the page and its policy were generated.' :
          !approved ? 'Enforcing this proposal would stop checkout.' :
          enforce ? 'The checkout script meets the enforced policy.' : 'This script meets the proposed policy.'}</p>
        {!pinned && <p className="mt-1">Integrity still applies even when the script policy only reports.</p>}
      </div>
    </div>
  )
}
