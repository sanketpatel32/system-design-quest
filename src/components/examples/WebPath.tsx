import { useState } from 'react'

// These are three pre-set examples of DNS name coverage, not a certificate validator.
const hosts = ['shop.example.com', 'eu.shop.example.com', 'example.com']
const certificates = [
  { name: '*.example.com', names: [0] },
  { name: '*.shop.example.com', names: [1] },
  { name: 'example.com and shop.example.com', names: [0, 2] },
]

export function NameCoverage() {
  const [site, visit] = useState(1)
  const [index, select] = useState(0)
  const [expired, expire] = useState(false)
  const cert = certificates[index]!
  const matches = cert.names.includes(site)
  return (
    <div className="card-demo" data-testid="coverage-demo">
      <label className="font-bold text-sm">Name in the address bar
        <select className="field block my-1 w-full !ps-2" value={site} onChange={e => visit(+e.currentTarget.value)}>
          {hosts.map((host, i) => <option key={host} value={i}>{host}</option>)}
        </select>
      </label>
      <fieldset className="mt-2 min-w-0">
        <legend className="text-sm font-bold">Certificate names</legend>
        <div className="mt-1 grid gap-1">
          {certificates.map(({ name }, i) =>
            <button className="demo-choice" type="button" key={name} aria-pressed={index === i} onClick={() => select(i)}>{name}</button>)}
        </div>
      </fieldset>
      <label className="min-h-11 mt-1 flex items-center gap-2 cursor-pointer text-sm font-bold">
        <input type="checkbox" checked={expired} className="size-5 shrink-0 accent-teal-shadow" onChange={e => expire(e.currentTarget.checked)} />
        Advance past expiry
      </label>
      <div role="status" aria-atomic="true" className="rounded-xl bg-card p-3 text-sm font-bold">
        <p className={matches ? 'text-right-ink' : 'text-wrong-ink'}>{matches ? 'Name matches' : 'Name mismatch'}</p>
        <p>{index === 0 ? 'The star can stand for shop. It cannot cover eu.shop or an empty label.' :
          index === 1 ? 'Here eu can fill the one spot before shop.' : 'Only the two listed names match.'}</p>
        <p className={'mt-2 ' + (expired ? 'text-wrong-ink' : 'text-right-ink')}>{expired ? 'Expired' : 'Within validity dates'}</p>
        <p>{!matches || expired ? 'Stop before sending the request.' : 'Both checks pass in this example.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Assume a trusted chain and all other checks passing. Real connections rely on the platform’s certificate checks.</p>
    </div>
  )
}

const versions = ['HTTP/1.1', 'HTTP/2', 'HTTP/3']
export function PageStreams() {
  const [v, choose] = useState(1)
  const [lost, simulate] = useState(true)
  const [fixed, repair] = useState(false)
  const image = !fixed
  const rest = image && (v === 0 || (v === 1 && lost))
  return (
    <div className="card-demo" data-testid="streams-demo">
      <p className="font-bold">The menu loads first. Will the price and order form have to wait?</p>
      <div className="grid grid-cols-3 my-2 gap-1" role="group" aria-label="HTTP version">
        {versions.map((label, i) => (
          <button type="button" key={label} className="demo-choice !px-0.5 !text-xs" aria-pressed={v === i} onClick={() => choose(i)}>{label}</button>
        ))}
      </div>
      <div className="flex gap-1" role="group" aria-label="Why the menu is late">
        <button type="button" className="demo-choice grow" aria-pressed={lost} onClick={() => { simulate(true); repair(false) }}>Lost bytes</button>
        <button type="button" className="demo-choice grow" aria-pressed={!lost} onClick={() => { simulate(false); repair(false) }}>Slow server</button>
      </div>
      <div role="status" aria-atomic="true">
        <div className="bg-card mt-3 p-3 rounded-xl">
          <p className="font-display text-lg">Lunch special</p>
          <div className={'mt-1 h-20 grid place-items-center rounded-lg font-extrabold text-sm ' +
            (image ? 'bg-paper-2 text-dim border-2 border-dashed border-rail' : 'bg-right-wash text-right-ink')}>
            {image ? 'Menu pending' : 'Masala dosa'}
          </div>
          <div className="flex justify-between font-bold text-sm mt-3 gap-2">
            <span>{rest ? 'Price pending' : '₹90'}</span><span>{rest ? 'Form pending' : 'Form ready'}</span>
          </div>
        </div>
        <p className="text-sm font-bold my-2">{fixed ? 'All three responses are complete.' :
          v === 0 ? 'This one connection handles one response at a time. The price and form wait behind the menu.' :
          v === 1 && lost ? 'TCP is missing some earlier menu bytes. Later frames for the price and form wait behind the gap.' :
          lost ? 'Only the menu stream lost data here. QUIC can deliver the other two streams.' :
          'The server can send the price and form on their own streams while the menu is still being prepared.'}</p>
      </div>
      <button className="demo-choice w-full" type="button" onClick={() => repair(!fixed)}>
        {fixed ? 'Replay the delay' : lost ? 'Deliver the missing bytes' : 'Finish preparing the menu'}
      </button>
      <p className="mt-2 text-sm text-dim">One warm connection. Independent resources. No HTTP/1.1 pipelining or shared header dependencies. A lost packet here contains only menu data.</p>
    </div>
  )
}

const colours = ['bg-lilac-shadow', 'bg-teal-shadow', 'bg-gold-ink-2', 'bg-right-ink', 'bg-wrong-ink']
export function PageTiming() {
  const [saved, cache] = useState(false)
  const [reuse, keep] = useState(false)
  const [near, edge] = useState(false)
  const rtt = near ? 20 : 50
  const rows: [string, number][] = [
    ['Name lookup', saved || reuse ? 0 : 30],
    ['TCP', reuse ? 0 : rtt],
    ['TLS 1.3', reuse ? 0 : rtt],
    ['Request trip', rtt],
    ['Server work', 100],
  ]
  const total = rows.reduce((sum, [, ms]) => sum + ms, 0)
  return (
    <div className="card-demo" data-testid="timing-demo">
      <p className="font-bold">Get the first byte in 150 ms or less.</p>
      <div className="grid gap-1 grid-cols-2 my-2">
        <button type="button" className="demo-choice" aria-pressed={saved} disabled={reuse} onClick={() => cache(!saved)}>Cache DNS</button>
        <button type="button" className="demo-choice" aria-pressed={reuse} onClick={() => keep(!reuse)}>Reuse connection</button>
        <button type="button" className="demo-choice col-span-2" aria-pressed={near} onClick={() => edge(!near)}>Try a nearby server · 20 ms trip</button>
      </div>
      <div className="rounded-xl bg-card p-3 font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <p className="text-lg">{total} ms to the first byte</p>
        <div className="relative flex h-7 my-2 bg-rail rounded-md overflow-hidden" aria-hidden>
          {rows.map(([name, ms], i) => <span key={name} className={colours[i]} style={{ width: ms / 2.8 + '%' }} />)}
          <span className="absolute inset-y-0 border-e-2 border-white bg-chalk w-1" style={{ left: 150 / 2.8 + '%' }} />
        </div>
        <ul>{rows.map(([name, ms], i) =>
          <li key={name} className="flex items-center gap-2 py-0.5">
            <span className={'size-3 rounded-sm shrink-0 ' + colours[i]} aria-hidden />
            {name}<span className="ms-auto">{ms ? ms + ' ms' : 'Skipped'}</span>
          </li>)}
        </ul>
        <p className="mt-2">{total > 150 ? (total - 150) + ' ms above target.' : 'Target met. Saved ' + (280 - total) + ' ms.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">{reuse ? 'Using an open connection skips the lookup too.' :
        'The original server is a 50 ms round trip away.'} Assume sequential phases, no redirects and the same application time at both sites.</p>
    </div>
  )
}
