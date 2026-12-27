import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const devices = [
  { name: 'Laptop', local: '192.168.1.20', port: 40001 },
  { name: 'Phone', local: '192.168.1.21', port: 40002 },
]

export function AddressBook() {
  const [entries, save] = useState([false, false])
  const [message, show] = useState('Start a request from both devices. Then deliver the replies in reverse order.')
  function update(i: number, exists: boolean) {
    const device = devices[i]!
    save(entries.map((value, k) => k === i ? exists : value))
    show(exists ? 'The shop sees a request from 198.51.100.7:' + device.port + '.' :
      'The router has forgotten the ' + device.name.toLowerCase() + '. Try its reply now.')
  }
  return (
    <div className="card-demo" data-testid="nat-demo">
      <p className="font-bold">Both devices contact the same shop from port 51000.</p>
      <div className="grid grid-cols-2 gap-2 my-2" role="group" aria-label="Request">
        {devices.map(({ name }, i) => (
          <button type="button" key={name} className="demo-choice" onClick={() => update(i, !entries[i])}>
            {entries[i] ? 'Forget ' : 'Send from '}{name.toLowerCase()}
          </button>
        ))}
      </div>
      <div className="bg-card rounded-xl p-3 font-bold text-sm">
        <p>Router · 198.51.100.7</p>
        <dl className="divide-y divide-rail tabular-nums">
          {devices.map(({ name, local, port }, i) => (
            <div className="py-2" key={port}>
              <dt className="text-dim">{port} → {entries[i] ? name : 'No mapping'}</dt>
              <dd className="text-teal-shadow">{entries[i] ? local + ':51000' : '—'}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid grid-cols-2 gap-2 my-2" role="group" aria-label="Reply to the router">
        {devices.map(({ name, port }, i) => (
          <button type="button" className="demo-choice" key={port}
            onClick={() => show(entries[i] ? 'Reply for ' + port + ' reaches the ' + name.toLowerCase() + ' on port 51000.' :
              'No recipient saved for ' + port + '. The router drops the reply.')}>Reply to {port}</button>
        ))}
      </div>
      <p className="text-sm font-bold" role="status">{message}</p>
    </div>
  )
}

const tunnels = [
  { name: 'IPv4', ip: 20 },
  { name: 'IPv6', ip: 40 },
]
export function TunnelBudget() {
  const [v, change] = useState(0)
  const [path, resize] = useState(1500)
  const overhead = tunnels[v]!.ip + 8 + 32
  const budget = path - overhead
  return (
    <div className="card-demo" data-testid="tunnel-demo">
      <p className="font-extrabold">Can the tunnel carry a 1,440-byte IP packet?</p>
      <div className="grid grid-cols-2 my-2 gap-2" role="group" aria-label="Outer IP header">
        {tunnels.map(({ name }, i) => (
          <button type="button" key={name} className="demo-choice" aria-pressed={i === v} onClick={() => change(i)}>Outer {name}</button>
        ))}
      </div>
      <label className="font-bold text-sm">Path limit · {fmt(path)} bytes
        <input type="range" min={1400} max={1540} step={10} value={path} aria-valuetext={path + ' bytes'}
          className="sdq-range block w-full" style={{ '--fill': (path - 1400) / 1.4 + '%' } as React.CSSProperties}
          onChange={event => resize(event.currentTarget.valueAsNumber)} />
      </label>
      <div role="status" aria-atomic="true" className="text-sm font-bold text-center tabular-nums">
        <div className="rounded-xl bg-lilac-shadow text-card p-2">
          <p>Outer IP · {tunnels[v]!.ip} bytes</p>
          <div className="rounded-lg bg-sky-wash text-teal-shadow mt-1 p-2">
            <p>UDP 8 + WireGuard 32</p>
            <p className="rounded-lg bg-teal-shadow text-card py-3 mt-1">Inner IP · up to {fmt(budget)} bytes</p>
          </div>
        </div>
        <p className="mt-2">{fmt(1440 + overhead)} bytes on the path. {budget < 1440 ?
          (1440 - budget) + ' over the limit.' : budget === 1440 ? 'Fits with no room left.' : (budget - 1440) + ' bytes spare.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Fixed overhead only. The inner packet here needs no padding. The boxes show which header surrounds which packet.</p>
    </div>
  )
}

const sites = [
  { name: 'Mumbai', hops: 3, time: 8 },
  { name: 'Singapore', hops: 1, time: 54 },
]
export function Anycast() {
  const [local, prefer] = useState(false)
  const [live, enable] = useState([true, true])
  const selected = [local ? 0 : 1, local ? 1 : 0].find(i => live[i])
  const site = selected != null ? sites[selected] : undefined
  return (
    <div className="card-demo" data-testid="anycast-demo">
      <p className="font-bold">Two sites serve the same address. Toggle either route to withdraw or restore it.</p>
      <label className="flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={local} onChange={e => prefer(e.currentTarget.checked)} />
        Prefer the Mumbai route
      </label>
      <div className="bg-card rounded-xl p-2 text-center font-bold text-sm">
        <p>Customer · 192.0.2.8 is the target</p>
        <svg viewBox="0 0 240 50" className="h-12 w-full" preserveAspectRatio="none" aria-hidden>
          <path d="M120 0V24" stroke={site ? 'var(--color-teal-shadow)' : 'var(--color-field-edge)'} strokeWidth="2.5" />
          {sites.map(({ name, hops }, i) => (
            <g key={name} stroke={selected === i ? 'var(--color-teal-shadow)' : 'var(--color-field-edge)'}
              fill="var(--color-card)" strokeWidth="2.5">
              <path d={i ? 'M120 24H180V50' : 'M120 24H60V50'} strokeDasharray={live[i] ? undefined : '4 4'} fill="none" />
              {live[i] && Array.from({ length: hops }, (_, j) => (
                <circle key={j} cx={i ? 150 : 68 + j * 19} cy="24" r="5" />
              ))}
            </g>
          ))}
        </svg>
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Available routes">
          {sites.map(({ name, hops, time }, i) => (
            <button key={name} className="demo-choice !px-1" type="button" aria-pressed={live[i]}
              onClick={() => enable(live.map((up, j) => i === j ? !up : up))}>
              {name}
              <span className="block text-xs mt-1">{live[i] ? hops + (hops > 1 ? ' networks' : ' network') : 'Withdrawn'}</span>
              <span className="block text-xs">{live[i] ? time + ' ms' : '—'}</span>
            </button>
          ))}
        </div>
        <div role="status" aria-atomic="true" className="mt-2 text-start">
          {site ? <>
            <p className="text-teal-shadow">{site.name} wins · {site.time} ms round trip</p>
            <p>{!live[0] || !live[1] ? 'Only one route remains.' : local ? 'The preference outweighs path length.' :
              'Policy ties, so the shorter network path wins even though the round trip takes longer.'}</p>
          </> : 'No route to this address. Restore one of the sites.'}
        </div>
      </div>
      <p className="mt-2 text-sm text-dim">A simplified routing table after updates settle. The times are sample measurements.</p>
    </div>
  )
}
