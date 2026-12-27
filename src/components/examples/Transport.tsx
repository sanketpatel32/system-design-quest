import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const updates = [41, 42, 43]
function Car({ label, update }: { label: string; update: number }) {
  const percent = 8 + (update - 40) * 27
  return (
    <div className="mb-2">
      <p className="flex justify-between text-sm font-bold"><span>{label}</span> <span>Update {update}</span></p>
      <div aria-hidden className="relative h-10 mt-1 bg-paper-3 rounded-lg overflow-hidden">
        <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-field-edge" />
        <svg viewBox="0 0 40 28" width="34" height="26" fill="none"
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2" style={{ left: percent + '%' }}>
          <path d="M3 7H9L15 2H25L30 7L37 10V21L30 22 25 26H15L9 21H3Z"
            fill={label === 'TCP' ? 'var(--color-teal-shadow)' : 'var(--color-lilac-shadow)'} stroke="var(--color-chalk)" strokeWidth="2" />
          <path d="M6 11H12V18H6zM23 8L28 10V19L23 21Z" fill="var(--color-card)" />
        </svg>
      </div>
    </div>
  )
}

/** Each position is a self-contained snapshot. Only the UDP application discards old ones. */
export function PositionRace() {
  const [received, deliver] = useState<number[]>([])
  const tcp = (updates.find(n => !received.includes(n)) ?? 44) - 1
  const udp = Math.max(40, ...received)
  return (
    <div className="card-demo" data-testid="position-race">
      <p className="font-bold">Both cars start at update 40. Deliver 42 first, then 41. What does the driver see?</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Deliver position">
        {updates.map(n => <button type="button" className="demo-choice" key={n} disabled={received.includes(n)}
          onClick={() => deliver([...received, n])}>{received.includes(n) ? '✓ ' : ''}{n}</button>)}
      </div>
      <div className="rounded-xl bg-card p-3" role="status" aria-atomic="true">
        <Car label="TCP" update={tcp} />
        <Car label="UDP" update={udp} />
        <p className="text-sm font-bold">{!received.length ? 'No new positions yet.' : 'Arrival order · ' + received.join(' → ')}</p>
        <p className="text-sm mt-1">{tcp < udp ?
          'TCP is waiting for ' + (tcp + 1) + '. The game using UDP can show the latest complete position.' :
          tcp === 43 ? 'Both have the latest update. The game ignored any older datagrams that arrived late.' :
          'Both can show the latest position received. No gap is holding up the stream.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">These are full positions. The game using UDP checks update numbers itself.</p>
    </div>
  )
}

const seq = [1001, 1101, 1201, 1301]
export function ByteStream() {
  const [arrived, add] = useState<number[]>([])
  const [repeat, duplicate] = useState(false)
  const ack = seq.find(n => !arrived.includes(n)) ?? 1401
  const delivered = ack - 1001
  const waiting = arrived.length * 100 - delivered
  const send = (n: number) => {
    const seen = arrived.includes(n)
    duplicate(seen)
    if (!seen) add([...arrived, n])
  }
  return (
    <div className="card-demo" data-testid="byte-stream">
      <p className="font-bold">Deliver four 100-byte segments in any order. Try skipping the second one, then deliver it twice.</p>
      <div className="grid grid-cols-2 gap-1.5 my-2" role="group" aria-label="Deliver bytes">
        {seq.map(n => (
          <button key={n} className="demo-choice tabular-nums" type="button" onClick={() => send(n)}>
            {n}–{n + 99}
            <span className="block text-xs font-bold">{n < ack ? 'Read' : arrived.includes(n) ? 'Buffered' : 'In transit'}</span>
          </button>
        ))}
      </div>
      <div className="bg-card rounded-xl p-3 font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <div className="grid grid-cols-4 gap-1 mb-2" aria-hidden>
          {seq.map(n => <span key={n} className={'rounded h-6 ' +
            (n < ack ? 'bg-teal-shadow' : arrived.includes(n) ? 'bg-lilac-shadow' : 'bg-rail')} />)}
        </div>
        <p className="text-teal-shadow">App can read · {delivered} bytes</p>
        <p className="text-lilac-shadow">Waiting for a gap · {waiting} bytes</p>
        <p className="mt-1 text-base">ACK {ack}</p>
        <p>{repeat ? 'Duplicate. No extra bytes reach the app.' : ack === 1401 ? 'All 400 bytes are in order.' :
          'The receiver needs byte ' + ack + ' next.'}</p>
      </div>
    </div>
  )
}

export function SendWindow() {
  const [receiver, setRoom] = useState(6)
  const [network, setWindow] = useState(10)
  const [outstanding, sent] = useState(0)
  const cap = Math.min(receiver, network)
  const room = Math.max(0, cap - outstanding)
  const reason = receiver === network ? 'Both limits match.' : receiver < network ? 'The receiver limits this round.' : 'The network limit wins.'
  return (
    <div className="card-demo" data-testid="send-window">
      <p className="font-bold">Send part of a window, then change either limit. How many more segments can you send?</p>
      {([['Receive window', receiver, setRoom], ['Congestion window', network, setWindow]] as const).map(([name, value, adjust]) =>
        <label className="block mt-2 text-sm font-bold" key={name}>{name} · {value}
          <input type="range" className="sdq-range block w-full" min={name === 'Receive window' ? 0 : 1} max={12} value={value}
            aria-valuetext={value + ' segments'} onChange={e => adjust(e.currentTarget.valueAsNumber)}
            style={{ '--fill': (name === 'Receive window' ? value / 12 : (value - 1) / 11) * 100 + '%' } as React.CSSProperties} />
        </label>)}
      <div className="bg-card rounded-xl p-3 font-bold text-sm" role="status" aria-atomic="true">
        <div className="grid grid-cols-12 gap-0.5 mb-2" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => <span className={'h-6 rounded-sm ' +
            (i < outstanding ? 'bg-lilac-shadow' : i < cap ? 'bg-teal-shadow' : 'bg-rail')} key={i} />)}
        </div>
        <p className="text-lilac-shadow">In flight · {outstanding}</p>
        <p className="text-teal-shadow">Room to send · {room}</p>
        <p className="mt-1">{reason} {outstanding > cap ? 'Bytes already sent stay in flight.' : ''}</p>
      </div>
      <div className="grid grid-cols-2 gap-1 mt-2">
        <button type="button" className="demo-choice" disabled={!room} onClick={() => sent(outstanding + 1)}>Send one</button>
        <button type="button" className="demo-choice" disabled={!outstanding} onClick={() => sent(0)}>ACK all</button>
      </div>
      <p className="mt-2 text-sm text-dim">Use equal-sized segments. Hold both limits steady across acknowledgements unless you move them.</p>
    </div>
  )
}

export function TrackingTable() {
  const [rate, change] = useState(3000)
  const [reuse, pool] = useState(false)
  const limit = 262144
  const starts = reuse ? rate / 10 : rate
  const open = starts * (reuse ? 10 : 1)
  const cooling = starts * 120
  const demand = open + cooling
  return (
    <div className="card-demo" data-testid="tracking-table">
      <label className="font-bold">Requests per second · {fmt(rate)}
        <input type="range" min={100} max={5000} step={100} className="sdq-range block w-full" value={rate}
          style={{ '--fill': (rate - 100) / 49 + '%' } as React.CSSProperties}
          onChange={e => change(e.currentTarget.valueAsNumber)} />
      </label>
      <label className="flex items-center gap-2 min-h-11 text-sm font-bold cursor-pointer">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={reuse}
          onChange={e => pool(e.currentTarget.checked)} /> Reuse a connection for ten requests
      </label>
      <div className="bg-card rounded-xl p-3 font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <p>New connections/s · {fmt(starts)}</p>
        <p className="text-teal-shadow">Open · {fmt(open)}</p>
        <p className="text-lilac-shadow">Closed, still tracked · {fmt(cooling)}</p>
        <div className="rounded-md overflow-hidden flex h-7 bg-rail my-2" aria-hidden>
          <span className="bg-teal-shadow shrink-0" style={{ width: open / limit * 100 + '%' }} />
          <span className="bg-lilac-shadow shrink-0" style={{ width: cooling / limit * 100 + '%' }} />
        </div>
        <p>Need {fmt(demand)} of {fmt(limit)}</p>
        <p className={demand > limit ? 'text-wrong-ink' : 'text-right-ink'}>
          {fmt(Math.abs(limit - demand))} {demand > limit ? 'over capacity' : 'entries spare'}
        </p>
      </div>
      <p className="text-sm text-dim mt-2">Each request takes one second. A reused connection serves ten in sequence. The firewall remembers closed connections for 120 seconds.</p>
    </div>
  )
}
