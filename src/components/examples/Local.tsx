import { useState } from 'react'

const hosts = [
  { name: 'Printer', ip: '192.168.1.30', mac: 'P' },
  { name: 'Router', ip: '192.168.1.1', mac: 'R' },
]

export function FirstHop() {
  const [remote, setRemote] = useState(false)
  const [sent, send] = useState([0, 0])
  const [pending, request] = useState(false)
  const hop = remote ? 1 : 0
  const peer = hosts[hop]!
  const count = sent[hop]!
  const ip = remote ? '10.2.0.7' : hosts[0]!.ip
  const choose = (away: boolean) => {
    setRemote(away)
    request(false)
  }
  const transmit = () => {
    if (!count && !pending) return request(true)
    request(false)
    send(sent.map((n, i) => i === hop ? n + 1 : n))
  }
  return (
    <div className="card-demo" data-testid="first-hop-demo">
      <p className="font-bold">Start from 192.168.1.10/24. Send twice to each address. Who answers the first time?</p>
      <div role="group" aria-label="Destination" className="my-2 grid grid-cols-2 gap-2">
        <button type="button" className="demo-choice" onClick={() => choose(false)} aria-pressed={!remote}>Local printer</button>
        <button type="button" className="demo-choice" onClick={() => choose(true)} aria-pressed={remote}>Remote office</button>
      </div>
      <div className="rounded-xl bg-card p-3 font-bold text-sm" role="status" aria-atomic="true">
        <p className="text-center">IP destination · {ip}</p>
        <p className="text-center text-teal-shadow">Laptop</p>
        <svg viewBox="0 0 200 28" className="w-full h-7" preserveAspectRatio="none" aria-hidden>
          {hosts.map(({ ip }, i) =>
            <path key={ip} d={'M100 0V12H' + (i ? 150 : 50) + 'V28'}
              stroke={pending || (i === hop && count) ? 'var(--color-teal-shadow)' : 'var(--color-rail)'}
              strokeWidth="3" vectorEffect="non-scaling-stroke" fill="none" strokeDasharray={pending ? '5 2' : undefined} />)}
          {count > 0 && <path d="M100 0V12" stroke="var(--color-teal-shadow)" strokeWidth="3" />}
        </svg>
        <div className="grid grid-cols-2 gap-1.5 text-center">
          {hosts.map(({ name, mac }, i) => (
            <div key={mac} className={'p-1.5 rounded-lg ' +
              (pending || (i === hop && count) ? 'bg-teal-shadow text-card' : 'bg-paper-2 text-dim')}>
              <p>{name}</p><p className="text-xs">MAC {sent[i] ? mac : '?'}</p>
            </div>
          ))}
        </div>
        <p className="mt-2">{pending ? 'ARP broadcast. Who has ' + peer.ip + '? Both devices hear it.' :
          !count ? 'No saved MAC for the next hop yet.' : count === 1 ?
          peer.name + ' replies. Save MAC ' + peer.mac + ' and send the data frame to it.' :
          'Frame ' + count + ' uses cached MAC ' + peer.mac + '. No new ARP request.'}</p>
        {remote && count > 0 && <p className="mt-1">The router forwards the packet towards {ip}.</p>}
      </div>
      <button type="button" onClick={transmit} className="demo-choice w-full mt-2">
        {pending ? 'Get reply and send' : count ? 'Send again' : 'Find the next hop’s MAC'}
      </button>
    </div>
  )
}

export function LeaseClock() {
  const [hour, move] = useState(0)
  const [online, ready] = useState<'none' | 'both' | 'backup'>('none')
  const last = hour >= 4 && online === 'both' ? 4 : hour >= 7 && online === 'backup' ? 7 : 0
  const expiry = last + 8
  return (
    <div className="card-demo" data-testid="lease-clock">
      <p className="font-bold">A phone has an eight-hour lease. Which DHCP servers can answer its next request?</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Available servers">
        {(['none', 'backup', 'both'] as const).map((mode, i) =>
          <button key={mode} className="demo-choice !px-1" type="button" onClick={() => ready(mode)}
            aria-pressed={mode === online}>{['None', 'Backup', 'Both'][i]}</button>)}
      </div>
      <label className="font-bold text-sm">Hours since joining · {hour}
        <input type="range" className="sdq-range block w-full" min="0" max="8" value={hour}
          style={{ '--fill': hour * 12.5 + '%' } as React.CSSProperties} aria-valuetext={hour + ' hours'}
          onChange={e => move(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="bg-card rounded-xl p-3 font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <p>{hour >= expiry ? 'Lease expired' : (expiry - hour) + ' h left on the lease'}</p>
        <div aria-hidden className="grid grid-cols-8 gap-1 mt-1 mb-2">
          {Array.from({ length: 8 }, (_, i) =>
            <span key={i} className={'h-6 rounded ' + (i < expiry - hour ? 'bg-teal-shadow' : 'bg-rail')} />)}
        </div>
        <p>{hour < 4 ? 'The phone can keep using its address.' :
          last === 4 ? 'The original server renewed at hour 4. At hour 8 another renewal would start.' :
          last === 7 ? 'The backup renewed at hour 7 after the phone asked all servers.' :
          hour < 7 ? 'At hour 4 the original server missed the renewal. The address still works.' :
          hour < 8 ? 'At hour 7 the phone broadcasts. No server answers.' :
          'No reply by hour 8. The phone must stop using the address.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Replay one renewal cycle. Use default timers and assume an available server grants eight more hours.</p>
    </div>
  )
}

export function Broadcast() {
  const [allowed, setAllowed] = useState(true)
  const [separate, isolate] = useState(true)
  const [floor, choose] = useState(0)
  const endpoints = ['Office laptop', 'Office printer', 'Guest phone', 'Guest tablet']
  const canHear = (i: number) => (!separate || i < 2) && (i % 2 === floor || allowed)
  const receivers = endpoints.filter((_, i) => i !== floor && canHear(i))
  return (
    <div className="card-demo" data-testid="broadcast-demo">
      <p className="font-bold">Who hears a broadcast in the office network, VLAN 20?</p>
      <div aria-label="Sender" className="my-2 grid grid-cols-2 gap-1" role="group">
        <button type="button" className="demo-choice" aria-pressed={!floor} onClick={() => choose(0)}>Laptop sends</button>
        <button type="button" className="demo-choice" aria-pressed={!!floor} onClick={() => choose(1)}>Printer sends</button>
      </div>
      <div className="rounded-xl bg-card p-2 text-center font-bold text-sm" role="status" aria-atomic="true">
        <div className="flex items-center gap-1 justify-between px-1 py-2 text-teal-shadow">
          <span>Switch A</span>
          <span className={'grow border-t-[3px] ' + (allowed ? 'border-teal-shadow' : 'border-dashed border-rail')} aria-hidden />
          <span>Switch B</span>
        </div>
        <ul className="grid grid-cols-2 gap-1">
          {endpoints.map((label, i) => (
            <li className={'rounded-lg p-1.5 ' + (i === floor ? 'bg-teal-shadow text-card' :
              canHear(i) ? 'bg-right-wash text-right-ink' : 'bg-paper-2 text-dim')} key={label}>
              {label}
              <span className="block text-xs">{separate && i >= 2 ? 10 : 20} · {i === floor ? 'Sent' : canHear(i) ? 'Heard' : 'Quiet'}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2">{receivers.length} of 3 others hear the frame.</p>
      </div>
      <label className="min-h-11 flex gap-2 items-center font-bold text-sm cursor-pointer mt-2">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={allowed}
          onChange={e => setAllowed(e.currentTarget.checked)} /> Carry VLAN 20 across the trunk
      </label>
      <label className="min-h-11 flex gap-2 items-center font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={separate}
          onChange={e => isolate(e.currentTarget.checked)} /> Keep guests in VLAN 10
      </label>
    </div>
  )
}
