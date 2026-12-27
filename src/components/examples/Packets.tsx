import { useId, useState } from 'react'
import { fmt } from '../../lib/interactive/models'

export function PacketRoom() {
  const [mtu, change] = useState(1500)
  const [ipv6, setV6] = useState(false)
  const [extra, options] = useState(false)
  const id = useId()
  const ip = ipv6 ? 40 : 20
  const tcp = extra ? 32 : 20
  const data = mtu - ip - tcp
  return (
    <div className="card-demo" data-testid="packet-demo">
      <p className="font-extrabold">Can 1,460 bytes of data fit into one TCP segment on this path?</p>
      <div className="my-2 grid grid-cols-2 gap-2" role="group" aria-label="IP version">
        {[false, true].map(v6 => <button key={String(v6)} type="button" className="demo-choice"
          aria-pressed={ipv6 === v6} onClick={() => setV6(v6)}>{v6 ? 'IPv6' : 'IPv4'}</button>)}
      </div>
      <label className="text-sm font-bold" htmlFor={id}>Path MTU · {fmt(mtu)} bytes</label>
      <input id={id} type="range" className="sdq-range block w-full" value={mtu} min="1280" max="1500" step="4"
        aria-valuetext={mtu + ' bytes'} style={{ '--fill': (mtu - 1280) / 2.2 + '%' } as React.CSSProperties}
        onChange={e => change(e.currentTarget.valueAsNumber)} />
      <label className="min-h-11 flex gap-2 items-center font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={extra}
          onChange={e => options(e.currentTarget.checked)} /> Add 12 bytes of TCP options
      </label>
      <div role="status" aria-atomic="true" className="rounded-xl bg-card p-3 font-bold text-sm tabular-nums">
        <div className="h-7 flex bg-rail rounded-md overflow-hidden mb-2" aria-hidden>
          <span className="bg-lilac-shadow" style={{ width: ip / 15 + '%' }} />
          <span className="bg-gold-ink-2" style={{ width: tcp / 15 + '%' }} />
          <span className="bg-teal-shadow" style={{ width: data / 15 + '%' }} />
        </div>
        <p className="text-lilac-shadow">IP header · {ip} bytes</p>
        <p className="text-gold-ink-2">TCP header · {tcp} bytes</p>
        <p className="text-teal-shadow">Room for data · {fmt(data)} bytes</p>
        <strong className="block mt-1">{data >= 1460 ? 'Fits in one segment.' :
          'A second segment carries the remaining ' + (1460 - data) + ' bytes.'}</strong>
      </div>
      <p className="mt-2 text-sm text-dim">The full strip is 1,500 bytes. Grey space falls outside this path’s limit. The Ethernet frame surrounds the IP packet.</p>
    </div>
  )
}

const examples = ['2001:0db8:0000:0000:0001:0000:0000:0001', '2001:db8::10', '::1']

// Use the browser's built-in address parser. Creating a URL here sends no network request.
function ipv6Groups(raw: string) {
  if (!/^[a-fA-F\d:]{2,39}$/.test(raw)) return
  try {
    const short = new URL('https://[' + raw + ']/').hostname.slice(1, -1)
    const [head, tail] = short.split('::')
    const left = head ? head.split(':') : []
    const right = tail ? tail.split(':') : []
    const zeros = 8 - left.length - right.length
    const groups = [...left, ...Array<string>(zeros).fill('0'), ...right].map(d => d.padStart(4, '0'))
    return { short, groups, from: left.length, to: left.length + zeros }
  } catch { return }
}

export function IPv6Groups() {
  const [input, edit] = useState(examples[0]!)
  const value = ipv6Groups(input.trim())
  const id = useId()
  return (
    <div className="card-demo" data-testid="ipv6-demo">
      <label className="font-bold" htmlFor={id}>IPv6 address in hex</label>
      <textarea rows={3} id={id} className="field block w-full mt-1 font-mono break-all !px-2 [field-sizing:content]" maxLength={39}
        spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="none" aria-describedby={id + '-help'}
        value={input} onChange={e => edit(e.currentTarget.value)} />
      <div className="grid grid-cols-3 gap-1 my-2">
        {['Two runs', 'Five zeros', 'Local ::1'].map((name, i) =>
          <button key={name} type="button" className="demo-choice !px-1" onClick={() => edit(examples[i]!)}>{name}</button>)}
      </div>
      <div role="status" id={id + '-help'} aria-atomic="true" className="bg-card rounded-xl p-3 font-bold text-sm">
        {value ? <>
          <p>Eight groups</p>
          <ol className="my-2 grid grid-cols-4 gap-1 font-mono text-xs sm:text-sm">
            {value.groups.map((n, i) => <li key={i} className={'rounded-md text-center py-2 ' +
              (i >= value.from && i < value.to ? 'text-card bg-teal-shadow' : 'bg-sky-wash')}>{n}</li>)}
          </ol>
          <p>Compact form</p>
          <code>{value.short}</code>
          <p className="mt-2">{value.to > value.from ? 'Groups ' + (value.from + 1) + ' to ' + value.to + ' become ::' :
            'No adjacent all-zero groups to compress.'}</p>
        </> : <p>Use eight groups of one to four hex digits, with at most one :: to represent missing zero groups.</p>}
      </div>
    </div>
  )
}

export function Subnet() {
  const [prefix, adjust] = useState(26)
  const [target, select] = useState(130)
  const size = 2 ** (32 - prefix)
  const block = (address: number) => Math.floor(address / size) * size
  const same = block(70) === block(target)
  return (
    <div className="card-demo" data-testid="subnet-demo">
      <p className="font-bold">Your laptop is 192.168.1.70. When is the printer on the same subnet?</p>
      <div className="grid grid-cols-4 gap-1 my-2" role="group" aria-label="Prefix">
        {[24, 25, 26, 27].map(n => <button type="button" key={n} aria-pressed={n === prefix}
          className="demo-choice" onClick={() => adjust(n)}>/{n}</button>)}
      </div>
      <label className="font-bold text-sm">Printer
        <select className="field w-full block mt-1" value={target} onChange={e => select(Number(e.currentTarget.value))}>
          {[20, 94, 100, 130].map(ip => <option key={ip} value={ip}>192.168.1.{ip}</option>)}
        </select>
      </label>
      <div className="bg-card mt-2 p-3 rounded-xl font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <p>Mask · 255.255.255.{256 - size}</p>
        <div className="my-2 flex gap-1" aria-hidden>
          {Array.from({ length: 256 / size }, (_, i) => {
            const a = i * size === block(70), b = i * size === block(target)
            return <div key={i} className={'flex-1 grid place-items-center rounded h-9 text-xs ' +
              (a && b ? 'bg-right-ink text-card' : a ? 'bg-teal-shadow text-card' : b ? 'bg-lilac-shadow text-card' : 'bg-rail')}>
              {a && b ? 'L+P' : a ? 'L' : b ? 'P' : ''}
            </div>
          })}
        </div>
        <p className="text-teal-shadow">L · Laptop · .{block(70)}–.{block(70) + size - 1}</p>
        <p className="text-lilac-shadow">P · Printer · .{block(target)}–.{block(target) + size - 1}</p>
        <p className="mt-2">{same ? 'Same subnet. Send directly.' : 'Different subnets. Send to the router.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">The strip covers the last byte from 0 to 255. Assume one local network and a default route.</p>
    </div>
  )
}
