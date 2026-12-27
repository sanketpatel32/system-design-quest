import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const frames = [
  { action: 'Request an upgrade', result: 'GET /chat · upgrade requested' },
  { action: 'Accept the upgrade', result: '101 · switching protocols' },
  { action: 'Deliver “Meet ”', result: 'Text · “Meet ” · more follows' },
  { action: 'Receive a ping', result: 'Ping · client answers with Pong' },
  { action: 'Deliver “at six”', result: 'Continuation · “at six” · final' },
  { action: 'Close the channel', result: 'Close sent · Close received' },
]
export function ChatFrames() {
  const [step, take] = useState(0)
  const action = frames[step]
  return (
    <div className="card-demo" data-testid="chat-frames">
      <p className="font-bold">Two pieces of one message, with a ping in the middle. When should it appear in chat?</p>
      <div className="rounded-xl bg-card p-3 my-2 font-bold text-sm" role="status" aria-atomic="true">
        <p className="text-dim">{step < 2 ? 'HTTP/1.1' : step === frames.length ? 'Closed' : 'WebSocket open'}</p>
        <ol className="space-y-1 font-mono text-xs mt-2">
          {frames.slice(0, step).map(({ result }, i) =>
            <li key={result} className={i === step - 1 ? 'text-teal-shadow' : 'text-dim'}>{result}</li>)}
        </ol>
        <div className="mt-2 border-t-2 border-rail pt-2">
          <p>What the reader sees</p>
          {step < 5 ? <p className="text-dim mt-1">No message yet</p> :
            <p className="bg-right-wash text-right-ink p-2 mt-1 rounded-xl rounded-bl-none">Meet at six</p>}
        </div>
      </div>
      <button type="button" className="demo-choice w-full" onClick={() => take(action ? step + 1 : 0)}>
        {action?.action ?? 'Replay from the start'}
      </button>
      <p className="text-sm mt-2 text-dim">A replay of an HTTP/1.1 upgrade. The browser handles control frames separately from application messages.</p>
    </div>
  )
}

const replies = [
  { order: '42', code: 0, status: 'OK', message: 'Order 42 is on the way.' },
  { order: '73', code: 5, status: 'NOT_FOUND', message: 'No order found. Check the number.' },
  { order: '98', code: 14, status: 'UNAVAILABLE', message: 'The service is unavailable. A read may be retried if time remains.' },
]
export function CallStatus() {
  const [i, set] = useState(1)
  const [trailers, include] = useState(false)
  const row = replies[i]!
  return (
    <div className="card-demo" data-testid="call-status">
      <p className="font-bold">Can the dashboard tell a failed order lookup from a success?</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Order">
        {replies.map(({ order }, index) =>
          <button key={order} type="button" className="demo-choice" aria-pressed={i === index} onClick={() => set(index)}>#{order}</button>)}
      </div>
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p className="font-mono text-xs text-dim">GetOrder({row.order})</p>
        <p className="mt-1">HTTP status · 200</p>
        <p>grpc-status · {row.code} ({row.status})</p>
        <div className="mt-3 grid gap-2">
          <p className={'p-2 rounded-lg ' + (trailers && row.code ? 'bg-wrong-wash text-wrong-ink' : 'bg-right-wash text-right-ink')}>
            Dashboard · {trailers && row.code ? 'Failed' : 'Success'}
          </p>
          <p>Client · {row.message}</p>
        </div>
        <p className="mt-2 text-dim">{!trailers && row.code !== 0 ?
          'The dashboard missed a failed call.' : 'The result agrees for this order.'}</p>
      </div>
      <label className="flex gap-2 items-center text-sm font-bold min-h-11 cursor-pointer mt-2">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={trailers}
          onChange={e => include(e.currentTarget.checked)} />
        Read the gRPC status in the trailers
      </label>
    </div>
  )
}

export function Handover() {
  const [quic, select] = useState(true)
  const [stays, setAllowed] = useState(true)
  const [away, move] = useState(false)
  const survives = quic && stays
  return (
    <div className="card-demo" data-testid="handover">
      <p className="font-bold">A rider has uploaded 70% of a photo. What happens when the phone loses its Wi-Fi address?</p>
      <div className="grid grid-cols-2 gap-1.5 my-2">
        <button type="button" className="demo-choice" aria-pressed={quic} onClick={() => select(true)}>QUIC</button>
        <button type="button" className="demo-choice" aria-pressed={!quic} onClick={() => select(false)}>Ordinary TCP</button>
      </div>
      {quic && <label className="min-h-11 mb-1 flex items-center gap-2 font-bold text-sm cursor-pointer">
        <input type="checkbox" checked={stays} onChange={e => setAllowed(e.currentTarget.checked)}
          className="size-5 shrink-0 accent-teal-shadow" /> New path passes validation
      </label>}
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm font-bold">
        <p>{away ? 'Mobile · 192.0.2.75' : 'Wi-Fi · 192.0.2.12'}</p>
        <p className="mt-2">Confirmed by the app · 70%</p>
        <div className="mt-1 mb-2 h-5 rounded-md overflow-hidden bg-rail" aria-hidden><div className="w-[70%] h-full bg-teal-shadow" /></div>
        <p>{!away ? 'The original connection is active.' : survives ?
          'The peer recognises the same QUIC connection on a validated path. Continue on it.' :
          'Reconnect. Use the upload ID to confirm which 30% is left before resuming.'}</p>
      </div>
      <button className="mt-2 w-full demo-choice" type="button" onClick={() => move(!away)}>
        {away ? 'Replay from Wi-Fi' : 'Leave Wi-Fi'}
      </button>
      <p className="mt-2 text-sm text-dim">Assume a completed handshake, QUIC migration support and a server that saves upload progress.</p>
    </div>
  )
}

export function RelayBudget() {
  const [share, route] = useState(20)
  const [rate, change] = useState(1.5)
  const calls = 100 * share
  const mbps = calls * 2 * rate
  return (
    <div className="card-demo" data-testid="relay-budget">
      <p className="font-bold">A tutoring service has 10,000 simultaneous calls. Keep relay traffic under 5 Gbit/s in each direction.</p>
      <label className="block mt-2 text-sm font-bold">Calls using a relay · {share}%
        <input className="sdq-range block w-full" type="range" min={0} max={50} value={share} aria-valuetext={share + ' percent'}
          style={{ '--fill': share * 2 + '%' } as React.CSSProperties} onChange={e => route(e.currentTarget.valueAsNumber)} />
      </label>
      <p className="text-sm font-bold">Each participant sends</p>
      <div className="grid grid-cols-3 gap-1 mt-1 mb-2">
        {[0.5, 1, 1.5].map(n => <button key={n} type="button" aria-pressed={rate === n} className="demo-choice !px-0.5" onClick={() => change(n)}>{n} Mbit/s</button>)}
      </div>
      <div role="status" aria-atomic="true" className="text-sm font-bold bg-card rounded-xl p-3 tabular-nums">
        <p>{fmt(calls)} relayed calls</p>
        <p>{fmt(10000 - calls)} direct calls</p>
        <p className="mt-2">{fmt(mbps / 1000, 2)} Gbit/s in · {fmt(mbps / 1000, 2)} Gbit/s out</p>
        <div className="my-2 bg-rail h-5 rounded-md overflow-hidden" aria-hidden>
          <div className={'h-full ' + (mbps < 5000 ? 'bg-teal-shadow' : 'bg-wrong-ink')} style={{ width: Math.min(mbps / 50, 100) + '%' }} />
        </div>
        <p>{mbps < 5000 ? 'Within budget' : mbps === 5000 ? 'At the limit' : 'Over budget'} · {fmt(mbps * 3600 / 8000, 1)} GB out per hour</p>
      </div>
      <p className="mt-2 text-sm text-dim">The relay share describes the audience. Try reducing the rate if it rises. Count media only and assume one relay per relayed call.</p>
    </div>
  )
}
