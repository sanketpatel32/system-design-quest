import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const trips = [
  { name: 'Old plan', rtt: 80, link: 50 },
  { name: 'Closer server', rtt: 40, link: 50 },
  { name: 'Faster link', rtt: 80, link: 100 },
]
export function TransferTime() {
  const [image, show] = useState(false)
  const bytes = image ? 2_000_000 : 5000
  return (
    <div className="card-demo" data-testid="transfer-demo">
      <p className="font-bold">Which saves more time, halving the round trip or doubling the link speed?</p>
      <div className="grid grid-cols-2 gap-2 my-2">
        <button type="button" className="demo-choice" aria-pressed={!image} onClick={() => show(false)}>5 KB price</button>
        <button type="button" className="demo-choice" aria-pressed={image} onClick={() => show(true)}>2 MB photo</button>
      </div>
      <div className="bg-card rounded-xl p-3 text-sm font-bold tabular-nums space-y-3" role="status" aria-atomic="true">
        {trips.map(({ name, rtt, link }) => {
          const duration = bytes * 8 / (link * 1000)
          const max = image ? 400 : 80.8
          return (
            <div key={name}>
              <div className="flex gap-1 flex-wrap justify-between"><span>{name}</span><span>{fmt(rtt + duration, 1)} ms</span></div>
              <div className="flex my-1 h-4 bg-rail rounded-md overflow-hidden" aria-hidden>
                <span className="bg-teal-shadow" style={{ width: rtt / max * 100 + '%' }} />
                <span className="bg-lilac-shadow" style={{ width: duration / max * 100 + '%' }} />
              </div>
              <p className="text-xs"><span className="text-teal-shadow">{rtt} ms trip</span> + <span className="text-lilac-shadow">{duration} ms data</span></p>
            </div>
          )
        })}
        <p>{image ? 'Doubling the rate saves 160 ms on the photo.' : 'The closer server saves 40 ms on the price.'}</p>
      </div>
      <p className="my-1 text-sm text-dim">Start at 80 ms and 50 Mbit/s. Allow one trip over an open connection. Ignore processing and overhead.</p>
    </div>
  )
}

export function SplitWrites() {
  const [combined, join] = useState(false)
  const [nagle, batch] = useState(true)
  const [delay, wait] = useState(40)
  const held = !combined && nagle
  const body = held ? delay + 0.5 : 0
  return (
    <div className="card-demo" data-testid="writes-demo">
      <p className="font-bold">The server needs both the header and body. Can it reply in 1 ms?</p>
      <div className="grid grid-cols-2 gap-2 mt-2" role="group" aria-label="Send the request">
        <button type="button" className="demo-choice" aria-pressed={!combined} onClick={() => join(false)}>Two writes</button>
        <button type="button" className="demo-choice" aria-pressed={combined} onClick={() => join(true)}>One write</button>
      </div>
      <label className="min-h-11 flex items-center gap-2 cursor-pointer font-bold text-sm">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={nagle} onChange={e => batch(e.currentTarget.checked)} />
        Nagle enabled
      </label>
      <label className="block text-sm font-bold">ACK delay · {delay} ms
        <input type="range" className="sdq-range block w-full" value={delay} min={0} max={200} step={10}
          style={{ '--fill': delay / 2 + '%' } as React.CSSProperties} aria-valuetext={delay + ' milliseconds'}
          onChange={e => wait(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="bg-card rounded-xl p-3 text-sm tabular-nums" role="status" aria-atomic="true">
        <ol className="font-bold space-y-1">
          <li>0 ms · {combined ? 'Send entire request' : 'Header leaves'}</li>
          {held && <li className="text-lilac-shadow">{delay + 0.25} ms · Server sends ACK</li>}
          {!combined && <li>{body} ms · Body leaves</li>}
          <li>{body + 0.25} ms · Work begins</li>
          <li className="font-extrabold text-teal-shadow">{body + 1} ms · Client gets reply</li>
        </ol>
        <p className="mt-2">{held ? 'The second write waits for a round trip plus the receiver’s timer.' :
          combined ? 'The whole request can travel together.' : 'The body can leave immediately. Watch for a rise in tiny packets.'}</p>
      </div>
      <p className="text-sm mt-2 text-dim">Allow 0.25 ms each way and 0.5 ms of work. The first write leaves immediately. Ignore packet transmission time.</p>
    </div>
  )
}

export function LossRate() {
  const [ms, move] = useState(100)
  const [percent, lose] = useState(0.01)
  const estimate = (rtt: number, loss: number) => (1.22 * 1460 * 8) / (rtt / 1000 * Math.sqrt(loss / 100)) / 1e6
  const guesses: [string, number][] = [
    ['Your path', estimate(ms, percent)],
    ['Twice the delay', estimate(2 * ms, percent)],
    ['Four times the loss', estimate(ms, 4 * percent)],
  ]
  return (
    <div className="card-demo" data-testid="loss-rate">
      <p className="font-bold">Try a shorter path. What does the Mathis model predict for one long transfer?</p>
      <label className="block mt-2 text-sm font-bold">Round trip · {ms} ms
        <input type="range" className="sdq-range block w-full" min={10} max={200} step={10} value={ms}
          style={{ '--fill': (ms - 10) / 1.9 + '%' } as React.CSSProperties}
          aria-valuetext={ms + ' milliseconds'} onChange={e => move(e.currentTarget.valueAsNumber)} />
      </label>
      <p className="text-sm font-bold">Loss rate</p>
      <div className="grid grid-cols-3 gap-1 mb-2 mt-1" role="group" aria-label="Loss rate">
        {[0.01, 0.04, 0.09].map(p => <button key={p} type="button" className="demo-choice" aria-pressed={percent === p} onClick={() => lose(p)}>{p}%</button>)}
      </div>
      <dl className="rounded-xl bg-card p-3 text-sm font-bold tabular-nums space-y-2" aria-live="polite" aria-atomic="true">
        {guesses.map(([name, rate]) => <div key={name}>
          <dt>{name}</dt>
          <dd className="text-teal-shadow">
            {fmt(rate, 2)} Mbit/s
            <span aria-hidden className="mt-1 block h-3 rounded-md bg-rail">
              <span className="block rounded-md bg-teal-shadow h-full" style={{ width: rate / guesses[0]![1] * 100 + '%' }} />
            </span>
          </dd>
        </div>)}
      </dl>
      <p className="mt-2 text-sm text-dim">Compare each change to your path. Assume 1,460 data bytes per segment and no other limits.</p>
    </div>
  )
}

const frames = [
  { text: 'Meet', ms: 40 }, { text: 'me', ms: 55 },
  { text: 'at', ms: 65 }, { text: 'six', ms: 90 },
]
export function Jitter() {
  const [extra, adjust] = useState(20)
  const delay = extra + 40
  const onTime = frames.filter(f => f.ms <= delay)
  return (
    <div className="card-demo" data-testid="jitter-demo">
      <p className="font-bold">Your call drops a word. Add just enough buffer to play the whole message.</p>
      <label className="block mt-2 font-bold text-sm">Extra wait · {extra} ms
        <input type="range" className="sdq-range block w-full" min={0} max={70} step={5} value={extra}
          style={{ '--fill': extra / 0.7 + '%' } as React.CSSProperties}
          aria-valuetext={extra + ' milliseconds'} onChange={e => adjust(e.currentTarget.valueAsNumber)} />
      </label>
      <div role="status" aria-atomic="true" className="bg-card rounded-xl p-3 text-sm font-bold tabular-nums">
        <p>Play each word {delay} ms after it leaves.</p>
        <ul className="grid gap-2 my-3">
          {frames.map(({ text, ms }) => {
            const ok = ms <= delay
            return (
              <li key={text} className="grid grid-cols-[2.5rem_minmax(0,1fr)_3rem] gap-1 items-center">
                {text}
                <div className="rounded bg-rail h-5 relative" aria-hidden>
                  <div className={'h-full rounded ' + (ok ? 'bg-teal-shadow' : 'bg-wrong-ink')} style={{ width: ms / 1.1 + '%' }} />
                  <span className="absolute inset-y-0 bg-chalk border-white border-s-2 w-1" style={{ left: 'calc(' + (delay / 1.1) + '% - 2px)' }} />
                </div>
                <span className="text-right">{ms} ms<span className="sr-only">{ok ? ' On time' : ' Late'}</span></span>
              </li>
            )
          })}
        </ul>
        <blockquote className="bg-sky-wash rounded-lg p-2 text-base text-center">
          {frames.map(({ text, ms }) => ms <= delay ? text : '…').join(' ')}
        </blockquote>
        <p className="mt-2">{onTime.length === 4 ? extra === 50 ? 'All four on time at the smallest wait.' :
          'All four on time. Can you reduce the wait?' : (4 - onTime.length) + ' of 4 arrived too late.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">One word stands for an audio frame. The line marks its deadline. Start with the quickest delivery, 40 ms.</p>
    </div>
  )
}

export function Radio() {
  const [size, batch] = useState(1)
  const bursts = 6 / size
  const oldest = (size - 1) * 20
  return (
    <div className="card-demo" data-testid="radio-demo">
      <p className="font-bold">Six updates arrive 20 seconds apart. Save radio time without making any update wait over a minute.</p>
      <p className="mt-2 text-sm font-bold">Updates per send</p>
      <div className="grid grid-cols-4 gap-1.5 my-2" role="group" aria-label="Updates per send">
        {[1, 2, 3, 6].map(n =>
          <button key={n} type="button" className="demo-choice" aria-pressed={n === size} onClick={() => batch(n)}>{n}</button>)}
      </div>
      <div className="bg-card rounded-xl p-3 text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        <p>Two minutes of radio activity</p>
        <div className="my-2 grid grid-cols-6 gap-1 text-xs" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <div className="rounded h-8 bg-rail">
                {(i + 1) % size === 0 && <div className="w-1/4 rounded h-full bg-teal-shadow" />}
              </div>
              {i * 20}s
            </div>
          ))}
        </div>
        <p>{bursts} {bursts === 1 ? 'burst' : 'bursts'} · {bursts * 5} s of extra radio time</p>
        <p>Longest wait · {oldest} s</p>
        <p className="mt-2">{oldest > 60 ? 'The first update misses the deadline.' : size === 3 ?
          'Two bursts and all updates arrive within the allowed wait.' : 'On time. Try sending fewer batches.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Send as soon as a batch fills. Each burst leaves the radio active for five seconds in this model. Ignore the transfer itself.</p>
    </div>
  )
}
