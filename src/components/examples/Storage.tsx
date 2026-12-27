import { useEffect, useId, useRef, useState } from 'react'

export function CacheExample() {
  const [age, setAge] = useState(30)
  const [published, publish] = useState(false)
  const [validate, alwaysCheck] = useState(false)
  const ask = validate || age >= 60
  const id = useId()
  return (
    <div className="card-demo" data-testid="http-cache-demo">
      <p className="font-extrabold">The browser saved the timetable with ETag “v7”. What will the next visit show?</p>
      <div className="my-2 grid grid-cols-2 gap-2" role="group" aria-label="Cache-Control">
        <button type="button" className="demo-choice" aria-pressed={!validate} onClick={() => alwaysCheck(false)}>max-age=60</button>
        <button type="button" className="demo-choice" aria-pressed={validate} onClick={() => alwaysCheck(true)}>no-cache</button>
      </div>
      <label className="flex items-center gap-2 min-h-11 font-bold cursor-pointer text-sm">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={published}
          onChange={e => publish(e.currentTarget.checked)} />
        Publish v8 before the visit
      </label>
      <label htmlFor={id} className="block mt-1 font-bold text-sm">Age of saved copy · {age} s</label>
      <input type="range" id={id} min="0" max="120" step="1" value={age} aria-valuetext={age + ' seconds'}
        className="sdq-range block w-full" style={{ '--fill': age / 1.2 + '%' } as React.CSSProperties}
        onChange={e => setAge(e.currentTarget.valueAsNumber)} />
      <div className="grid gap-1 rounded-xl p-3 bg-card text-sm font-semibold" role="status" aria-atomic="true">
        <p className="font-mono">{ask ? 'If-None-Match: "v7"' : 'No request'}</p>
        <strong className="text-base text-teal-shadow">
          {ask ? published ? '200 · download v8' : '304 · keep v7' : 'Cache hit · show v7'}
        </strong>
        <p>{ask ? published ? 'The tags differ. The server sends the new timetable.' :
          'The tags match. Only headers travel back.' :
          published ? 'The saved copy still counts as fresh. The visitor misses the new times.' :
          'The browser can use the saved copy for another ' + (60 - age) + ' s.'}</p>
      </div>
    </div>
  )
}

/** Model two independent tabs without writing to the learner's storage. */
export function StorageExample() {
  const [shared, share] = useState(true)
  const [cities, setCities] = useState(['Delhi', 'Kochi'])
  const [value, setValue] = useState('Delhi')
  const [event, report] = useState('Change the destination in either tab.')
  return (
    <div className="card-demo" data-testid="storage-demo">
      <p className="font-extrabold">Two tabs, one booking site</p>
      <div className="my-2 flex flex-wrap gap-1" role="group" aria-label="Where to store the destination">
        {['localStorage', 'sessionStorage'].map((name, i) =>
          <button key={name} type="button" className="demo-choice grow" aria-pressed={shared === (i === 0)}
            onClick={() => { share(i === 0); report(i ? 'Each tab now reads its own saved value.' : 'Both tabs now read the same key.') }}>
            {name}
          </button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {['A', 'B'].map((tab, i) => {
          const city = shared ? value : cities[i]
          return (
            <div key={tab} className="text-center rounded-xl p-2 bg-card">
              <label className="block text-sm font-bold">Tab {tab}
                <select className="field w-full mt-1 !px-1" value={city}
                  onChange={e => {
                    const next = e.currentTarget.value
                    if (shared) setValue(next)
                    else setCities(cities.map((v, index) => i === index ? next : v))
                    report(shared ? 'Both tabs read ' + next + ' on their next lookup.' : 'Only tab ' + tab + ' has changed.')
                  }}>
                  {['Delhi', 'Kochi', 'Pune'].map(name => <option key={name}>{name}</option>)}
                </select>
              </label>
              <button type="button" className="btn-text text-teal text-sm" aria-label={'Reload tab ' + tab}
                onClick={() => report('Tab ' + tab + ' still reads ' + city + ' after a reload.')}>Reload</button>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-sm min-h-11 font-bold" role="status">{event}</p>
      <p className="text-sm text-dim">This simulation reads both keys after each change. Real tabs need a signal to refresh their screens.</p>
    </div>
  )
}

export function Outbox() {
  const [queued, queue] = useState(false)
  const [online, connect] = useState(false)
  const [attempts, send] = useState(0)
  const [lost, drop] = useState(true)
  const confirmed = attempts > 0 && !queued
  const status = confirmed ? attempts > 1 ? 'Receipt recovered. The server recognised the ID and returned the original result.' :
    'Receipt received. The phone can remove the queued form.' : attempts ? 'The server saved it but the reply went missing. Retry with the same ID.' :
    queued ? online ? 'The connection is back. The phone still needs a receipt.' : 'Saved on the phone. The server hasn’t seen it.' :
    'No signal. A field inspector has just finished form 42.'
  return (
    <div className="card-demo" data-testid="outbox-demo">
      <div role="status" aria-atomic="true">
        <div className="grid grid-cols-2 gap-2 mb-2 text-sm font-bold">
          <p className="rounded-xl bg-card p-2">Phone outbox<strong className="block text-lg text-teal-shadow">{queued ? 'Form 42' : 'Empty'}</strong></p>
          <p className="rounded-xl bg-card p-2">Server records<strong className="block text-lg text-teal-shadow">{attempts ? '1 form' : '0 forms'}</strong></p>
        </div>
        <p className="min-h-16 font-bold">{status}</p>
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm font-bold cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" disabled={attempts > 0}
          checked={lost} onChange={e => drop(e.currentTarget.checked)} />
        Lose the first reply
      </label>
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" className="demo-choice grow" onClick={() => {
          if (confirmed) { queue(false); connect(false); send(0) }
          else if (!queued) queue(true)
          else if (!online) connect(true)
          else { send(attempts + 1); queue(!attempts && lost) }
        }}>
          {confirmed ? 'Run again' : !queued ? 'Save offline' : !online ? 'Reconnect' : attempts ? 'Retry form 42' : 'Send form 42'}
        </button>
        <span className="font-bold text-sm">{attempts} {attempts === 1 ? 'send' : 'sends'}</span>
      </div>
    </div>
  )
}

/** Two listeners in this page use a private channel. No saved progress is read or shared. */
export function TabSync() {
  const [stored, save] = useState(0)
  const [received, refresh] = useState(0)
  const [listening, listen] = useState(true)
  const sender = useRef<BroadcastChannel | null>(null)
  const latest = useRef(0)
  const supported = typeof BroadcastChannel !== 'undefined'
  useEffect(() => {
    if (!supported || !listening) return
    const name = 'lesson-' + performance.timeOrigin + '-' + performance.now()
    const a = new BroadcastChannel(name)
    const b = new BroadcastChannel(name)
    sender.current = a
    b.onmessage = () => refresh(latest.current)
    return () => { sender.current = null; a.close(); b.close() }
  }, [listening, supported])
  const same = received === stored
  return (
    <div className="card-demo" data-testid="tabs-demo">
      <p className="font-extrabold">Change the stock count with the listener on, then switch it off and try again.</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        {['A', 'B'].map((tab, i) =>
          <div key={tab} className="grid gap-1 rounded-xl p-2 bg-card text-center text-sm font-bold">
            <p>Tab {tab}</p>
            <strong className="text-xl tabular-nums">{i ? received : stored}</strong>
            <button type="button" className="demo-choice" onClick={() => {
              if (i) refresh(latest.current)
              else {
                latest.current++
                save(latest.current)
                sender.current?.postMessage({ item: 1, version: latest.current })
              }
            }}>{i ? 'Read stock' : 'Add one'}</button>
          </div>)}
      </div>
      <label className="flex gap-2 items-center cursor-pointer text-sm font-bold min-h-11">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={listening && supported}
          disabled={!supported} onChange={e => listen(e.currentTarget.checked)} />
        Listen for changes in B
      </label>
      <p role="status" className="font-bold text-sm">Saved count · {stored}. {same ? 'Both screens agree.' : 'B missed a change. Read stock to catch up.'}</p>
      <p className="mt-2 text-sm text-dim">{supported ? 'Two views on this page use a real broadcast channel. Reconnecting doesn’t replay missed messages.' :
        'Broadcast channels aren’t available here. Use Read stock to refresh B manually.'}</p>
    </div>
  )
}
