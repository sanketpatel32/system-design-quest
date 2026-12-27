import { useState } from 'react'

const accounts = ['Meera', 'Jay']
const strategies = ['Office IP', 'Per account', 'Per server']

export function Quota() {
  const [key, choose] = useState(0)
  const [server, route] = useState('A')
  const [requests, send] = useState<{ name: string; server: string }[]>([])
  const counts = new Map<string, number>()
  const results = requests.map(({ name, server }) => {
    const bucket = key === 0 ? 'Office' : key === 1 ? name : name + ' on ' + server
    const used = counts.get(bucket) ?? 0
    if (used < 2) counts.set(bucket, used + 1)
    return { name, server, ok: used < 2 }
  })
  const last = results.at(-1)
  return (
    <div className="card-demo" data-testid="quota-demo">
      <p className="font-bold">Two colleagues share an IP. Allow two requests each across both servers in one minute.</p>
      <div className="mt-2 grid grid-cols-3 gap-1" role="group" aria-label="Replay with a counter per">
        {strategies.map((label, i) => <button type="button" className="demo-choice" key={label}
          aria-pressed={key === i} onClick={() => choose(i)}>{label}</button>)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1" role="group" aria-label="Destination">
        {['A', 'B'].map(s => <button key={s} type="button" className="demo-choice" aria-pressed={server === s}
          onClick={() => route(s)}>Server {s}</button>)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1">
        {accounts.map(name => <button type="button" className="demo-choice" key={name} disabled={requests.length >= 10}
          onClick={() => send([...requests, { name, server }])}>{name} sends</button>)}
      </div>
      <div className="mt-2 p-3 rounded-xl bg-card text-sm font-bold" role="status" aria-atomic="true">
        {accounts.map(name => <div className="mb-2" key={name}>
          <p>{name} · {results.filter(r => r.ok && r.name === name).length} accepted</p>
          <div className="flex gap-1 flex-wrap">
            {results.filter(r => r.name === name).map((r, i) => <span key={i}
              className={'rounded px-1.5 py-1 text-xs ' + (r.ok ? 'bg-right-wash text-right-ink' : 'bg-wrong-wash text-wrong-ink')}>
              {r.server} · {r.ok ? '200' : '429'}
            </span>)}
          </div>
        </div>)}
        <p>{last ? last.name + ' on ' + last.server + (last.ok ? ' passed.' : ' hit the limit.') : 'Send two from Meera, then one from Jay.'}</p>
        {requests.length === 10 && <p>Ten attempts recorded. Reset to try another sequence.</p>}
      </div>
      <p className="text-sm text-dim mt-2">Switch the top rule to replay your requests. The last rule counts each account separately on A and B.</p>
      <button type="button" className="btn-text text-teal min-h-11" onClick={() => send([])}>Reset requests</button>
    </div>
  )
}

export function BufferPressure() {
  const [bounded, setBounded] = useState(false)
  const [seconds, advance] = useState(1)
  const capacity = 6
  const consumed = (seconds - 1) * 2
  const offered = seconds * 4
  const stored = Math.min(offered - consumed, bounded ? capacity : Infinity)
  const held = offered - consumed - stored
  return (
    <div className="card-demo" data-testid="pressure-demo">
      <p className="font-bold">Each second the writer takes up to two waiting rows, then the parser offers four more.</p>
      <div className="grid grid-cols-2 gap-1 my-2">
        {[false, true].map(flag => <button type="button" key={String(flag)} aria-pressed={bounded === flag}
          className="demo-choice" onClick={() => setBounded(flag)}>{flag ? 'Six slots' : 'No limit'}</button>)}
      </div>
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p>Second {seconds} · {stored} rows waiting</p>
        <div aria-hidden className="grid grid-cols-6 gap-1 mt-2 mb-3">
          {Array.from({ length: Math.max(stored, capacity) }, (_, i) =>
            <span key={i} className={'h-5 rounded ' + (i >= stored ? 'bg-rail' : i >= capacity ? 'bg-wrong-ink' : 'bg-teal-shadow')} />)}
        </div>
        <p>Written · {consumed}</p>
        <p>Still at source · {held}</p>
        <p className="mt-1">{held ? 'The parser leaves the rest at the source until the writer frees space.' :
          stored > capacity ? 'The buffer grows by two rows each second.' : 'Advance a second to see the next batch.'}</p>
      </div>
      <div className="flex items-center mt-2 gap-2">
        <button type="button" className="demo-choice grow" disabled={seconds === 10}
          onClick={() => advance(seconds + 1)}>Next second</button>
        <button type="button" className="btn-text text-teal min-h-11" onClick={() => advance(1)}>Restart</button>
      </div>
      <p className="mt-1 text-sm text-dim">Switch limits to replay the same ten-second import. Count rows still at the source as work left to do.</p>
    </div>
  )
}

const messages = ['I’m on platform 4', 'See you there', 'Found you!']
export function GatewayGap() {
  const [sent, send] = useState(0)
  const [delivered, seen] = useState<number[]>([])
  const [away, goOffline] = useState(false)
  const [route, forward] = useState(false)
  const [note, report] = useState('Send the first message from gateway 3.')
  const last = Array.from({ length: sent }, (_, i) => i).find(i => !delivered.includes(i)) ?? sent
  const next = messages[sent]
  return (
    <div className="card-demo" data-testid="gap-demo">
      <p className="font-bold">A train station chat. Mira sends through gateway 3. Jay’s phone uses gateway 7.</p>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={route}
          onChange={e => forward(e.currentTarget.checked)} /> Forward new messages to gateway 7
      </label>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={away}
          onChange={e => goOffline(e.currentTarget.checked)} /> Put Jay’s phone offline
      </label>
      <div className="rounded-xl p-3 bg-card font-bold text-sm" role="status" aria-atomic="true">
        <p>{sent} saved · {delivered.length} on Jay’s phone</p>
        <ol className="my-2 space-y-1">
          {messages.slice(0, sent).map((message, index) => <li key={index} className={'rounded-lg p-2 ' +
            (delivered.includes(index) ? 'bg-sky-wash' : 'border border-dashed border-rail text-dim')}>
            {index + 41} · {delivered.includes(index) ? message : 'Missing'}
          </li>)}
        </ol>
        <p>Last in sequence · {40 + last}</p>
        <p className="mt-2">{note}</p>
      </div>
      <div className="grid mt-2 gap-1">
        <button type="button" className="demo-choice" disabled={!next} onClick={() => {
          send(sent + 1)
          if (route && !away) seen([...delivered, sent])
          report(away ? 'The phone is offline. The message stayed in storage.' : !route ?
            'The second gateway heard nothing. Try forwarding the next message.' : 'This message arrived live.')
        }}>{next ? 'Send ' + (sent + 41) + ' · ' + next : 'All three sent'}</button>
        <button type="button" className="demo-choice" disabled={away || last === sent} onClick={() => {
          seen(Array.from({ length: sent }, (_, i) => i))
          report('Read from ' + (41 + last) + ' onwards. Keep one copy per number.')
        }}>Catch up after {40 + last}</button>
        <button type="button" className="btn-text text-teal min-h-11" onClick={() => {
          send(0); seen([]); report('Try sending one while the phone is offline.')
        }}>Clear chat</button>
      </div>
    </div>
  )
}
