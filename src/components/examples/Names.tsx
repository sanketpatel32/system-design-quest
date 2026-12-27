import { useState } from 'react'

const steps = [
  ['Root server', 'Ask the .com name servers.'],
  ['.com server', 'Ask the name servers for example.com.'],
  ['example.com server', 'The shop’s A record is 192.0.2.40. Cache it for 300 seconds.'],
]
export function Lookup() {
  const [round, ask] = useState(0)
  const [repeat, lookup] = useState<'cached' | 'expired' | null>(null)
  const completed = round === steps.length
  const queries = repeat === 'cached' ? 0 : repeat === 'expired' ? 1 : round
  return (
    <div className="card-demo" data-testid="lookup-demo">
      <p className="font-extrabold">Your device asks the same resolver for shop.example.com. How many other servers must it ask?</p>
      <div className="bg-card p-3 mt-2 rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <p className="text-dim">{!repeat ? 'First lookup' : repeat === 'cached' ? 'After 90 seconds' : 'After 301 seconds'}</p>
        <ol className="space-y-1 my-2">
          {steps.map(([server, response], i) => {
            const contacted = repeat ? repeat === 'expired' && i === steps.length - 1 : i < round
            return <li key={server} className={'rounded-lg p-2 ' + (contacted ? 'bg-sky-wash text-teal-shadow' : 'bg-paper-2 text-dim')}>
              <p className="font-extrabold">{server}</p>
              <span>{contacted ? response : repeat ? 'Skipped' : 'Waiting'}</span>
            </li>
          })}
        </ol>
        <p>Queries outside the resolver · {queries}</p>
        <p className="mt-1">{repeat === 'cached' ? 'It still has 210 seconds left on the answer and returns 192.0.2.40.' :
          repeat === 'expired' ? 'Only the address expired. The resolver still knows which server to ask.' :
          completed ? 'The resolver saves the referrals and the address.' : 'Follow the referrals to find the address.'}</p>
      </div>
      {completed ? (
        <>
          <p className="mt-2 text-sm font-bold">Replay a second lookup after…</p>
          <div className="grid grid-cols-2 gap-2 mt-1">
            <button type="button" className="demo-choice" aria-pressed={repeat === 'cached'} onClick={() => lookup('cached')}>90 seconds</button>
            <button type="button" className="demo-choice" aria-pressed={repeat === 'expired'} onClick={() => lookup('expired')}>301 seconds</button>
          </div>
        </>
      ) : <button type="button" className="demo-choice w-full mt-2" onClick={() => ask(round + 1)}>
        Ask the {steps[round]![0]}
      </button>}
    </div>
  )
}
const clock = (offset: number) => {
  const minutes = 720 + offset
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
}

function Move({ short }: { short: boolean }) {
  const [minute, change] = useState(short ? 2 : 1)
  const [prepared, plan] = useState(false)
  const [reuse, keep] = useState(true)
  const max = short ? 5 : 60
  const lookups = short ? [-4, -1] : [-1]
  const ttl = short ? 5 : prepared ? 1 : 60
  return (
    <div className="card-demo" data-testid="dns-move">
      <p className="font-bold">The shop moves at noon. Which requests reach the new server?</p>
      {!short && <label className="flex my-2 gap-2 items-center min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={prepared} onChange={e => plan(e.currentTarget.checked)} />
        Reduce TTL to one minute an hour in advance
      </label>}
      <label className="block mt-2 font-extrabold tabular-nums">Request time · {clock(minute)}
        <input type="range" min={0} max={max} value={minute} aria-valuetext={clock(minute)} className="sdq-range block w-full"
          style={{ '--fill': minute / max * 100 + '%' } as React.CSSProperties} onChange={e => change(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="rounded-xl bg-card p-3 text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        {lookups.map((time, i) => {
          const expiry = time + ttl
          const old = minute < expiry
          return (
            <div key={time} className="mb-3">
              <p>{short ? 'Resolver ' + (i ? 'B' : 'A') : 'Office'} · saved at {clock(time)}</p>
              <div className="relative flex overflow-hidden rounded-md h-6 mt-1 mb-1.5" aria-hidden>
                <span className="bg-lilac-shadow" style={{ width: expiry / max * 100 + '%' }} />
                <span className="grow bg-teal-shadow" />
                <span className="absolute inset-y-0 w-1 bg-card border-x border-chalk" style={{ left: 'calc(' + minute / max * 100 + '% - 2px)' }} />
              </div>
              <p className={old ? 'text-lilac-shadow' : 'text-teal-shadow'}>
                {old ? 'Old server · ' + (expiry - minute) + ' min left' : 'New server · refreshed'}
              </p>
              <p className="text-xs text-dim">Old answer expires at {clock(expiry)}</p>
            </div>
          )
        })}
        <p>{reuse ? 'Open connection → old server' : 'New connection → new server'}</p>
      </div>
      <label className="flex gap-2 mt-2 items-center min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={reuse} onChange={e => keep(e.currentTarget.checked)} />
        Another customer keeps an earlier connection open
      </label>
      <p className="text-sm text-dim">Purple is the old address, teal the new one. Assume normal expiry and a fresh resolver for the other customer.</p>
    </div>
  )
}

export function TwoResolvers() { return <Move short /> }
export function OfficeDNS() { return <Move short={false} /> }

export function MissingName() {
  const [elapsed, move] = useState(90)
  const [minimum, lower] = useState(300)
  const ttl = Math.min(minimum, 900)
  const remaining = Math.max(0, ttl - elapsed)
  return (
    <div className="card-demo" data-testid="missing-name">
      <p className="font-bold">Your resolver saved “no such name”. A new A record goes live 90 seconds later.</p>
      <p className="text-sm mt-2 font-bold">SOA lifetime · 900 s. Choose MINIMUM.</p>
      <div role="group" aria-label="SOA MINIMUM" className="grid grid-cols-3 gap-1 mt-1 mb-2">
        {[60, 300, 1200].map(n =>
          <button className="demo-choice !px-1" key={n} type="button" aria-pressed={minimum === n} onClick={() => lower(n)}>{n} s</button>)}
      </div>
      <label className="text-sm font-bold">Next lookup after · {elapsed} s
        <input type="range" className="sdq-range block w-full" min={90} max={990} step={15} aria-valuetext={elapsed + ' seconds'}
          style={{ '--fill': (elapsed - 90) / 9 + '%' } as React.CSSProperties} value={elapsed}
          onChange={e => move(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="rounded-xl bg-card p-3 text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        <p>Cached miss · {ttl} s in total</p>
        <div className="my-2 h-5 bg-rail rounded-md overflow-hidden" aria-hidden>
          <div className="h-full bg-lilac-shadow" style={{ width: remaining / ttl * 100 + '%' }} />
        </div>
        {remaining ? <p>NXDOMAIN · {remaining} s left</p> : <p>The miss expired. A new lookup can find the address.</p>}
      </div>
      <p className="mt-2 text-sm text-dim">Assume no other queries or refreshes between the first miss and your next lookup.</p>
    </div>
  )
}
