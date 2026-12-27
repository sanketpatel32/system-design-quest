import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'

/** The phone sees exactly the same timeout on either side of the commit. */
export function PaymentTrip() {
  const [reached, receive] = useState(true)
  const [retry, pay] = useState<'same' | 'new'>()
  const count = Number(reached) + Number(!!retry && (!reached || retry === 'new'))
  return (
    <div className="card-demo !bg-gold-wash-2" data-testid="payment-trip">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Interrupt the first payment">
        {[false, true].map(saved => <button key={String(saved)} type="button" aria-pressed={saved === reached}
          onClick={() => { receive(saved); pay(undefined) }} className="demo-choice">{saved ? 'Lose the reply' : 'Lose the request'}</button>)}
      </div>
      <div className="my-3 rounded-xl bg-gold-soft-2 p-3 text-sm font-bold text-gold-ink">
        <div className="flex items-center justify-between gap-1" aria-hidden>
          <svg width="36" height="56" viewBox="0 0 36 56" fill="var(--color-chalk)">
            <rect width="36" height="56" rx="7" />
            <rect x="3" y="3" width="30" height="50" rx="5" fill="var(--color-card)" />
            <rect x="13" y="2" width="10" height="4" rx="2" />
            <path d="M14 49H22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <g fill="var(--color-flame-ink-2)"><circle cx="10" cy="28" r="2" /><circle cx="18" cy="28" r="2" /><circle cx="26" cy="28" r="2" /></g>
          </svg>
          <div className="grid flex-1 grid-cols-2 items-center">
            {[false, true].map(back => {
              const broken = back === reached
              return <div key={String(back)} className={'col-span-2 flex items-center gap-1 text-xl ' + (back ? 'flex-row-reverse' : '')}>
                <span className={'grow border-b-2 border-dashed ' + (back && !reached ? 'opacity-30' : '')} />
                {broken && <svg width="22" height="22" viewBox="0 0 22 22" className="text-wrong-ink">
                  <circle cx="11" cy="11" r="11" fill="currentColor" />
                  <path d="M7 7l8 8m0-8-8 8" stroke="white" strokeWidth="3" strokeLinecap="round" />
                </svg>}
                <span className={'grow border-b-2 border-dashed ' + (broken || !reached && back ? 'opacity-30' : '')} />
                <span className={broken || !reached ? 'invisible' : ''}>{back ? '←' : '→'}</span>
              </div>
            })}
          </div>
          <svg width="45" height="50" viewBox="0 0 45 50" fill="var(--color-chalk)">
            {[0, 16, 32].map(y => <g key={y}>
              <rect y={y} width="45" height="14" rx="4" />
              <circle cx="9" cy={y + 7} r="3" fill={reached ? 'var(--color-hero)' : 'var(--color-rail)'} />
              <path d={'M22 ' + (y + 7) + 'h14'} stroke="var(--color-sky-edge)" strokeWidth="2" strokeLinecap="round" />
            </g>)}
          </svg>
        </div>
        <div className="flex justify-between gap-2 mt-2">
          <p>Phone · first try<br /><strong>No reply</strong></p>
          <p className="text-right">Server · first try<br /><strong>{reached ? '₹500 saved' : 'No charge'}</strong></p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Retry the payment">
        <button type="button" className="demo-choice" aria-pressed={retry === 'same'} onClick={() => pay('same')}>Retry ID 417</button>
        <button type="button" className="demo-choice" aria-pressed={retry === 'new'} onClick={() => pay('new')}>New ID 418</button>
      </div>
      <div role="status" aria-atomic="true" className="mt-2 text-sm font-bold">
        <p className="sr-only">{reached ? 'Reply lost after payment.' : 'Request lost before payment.'}</p>
        <strong className={'text-base block ' + (count > 1 ? 'text-wrong-ink' : '')}>Total paid · ₹{count * 500}</strong>
        {!retry ? 'Choose an ID for the retry. Then lose the other half of the trip.' :
          count === 2 ? 'Two IDs, two charges. The second request looks like a new order.' :
            reached ? 'ID 417 already has a receipt. The server returns it without charging again.' :
              'The first request never arrived. This retry makes the first charge.'}
      </div>
    </div>
  )
}

const departures = [
  { time: '08:15', arrives: '11:30' },
  { time: '09:20', arrives: '12:50' },
]

export function Timetable() {
  const [params] = useSearchParams()
  const { state } = useLocation()
  const [saved, save] = useState<string[]>([])
  const train = departures.find(d => d.time === params.get('train'))
  return (
    <div className="card-demo" data-testid="train-demo">
      <p className="font-bold">Pune to Mumbai · Friday</p>
      <p className="text-sm">Compare two sample trains. Save one for later.</p>
      <div className="rounded-xl bg-card mt-3 px-3 divide-y divide-rail">
        {departures.map(({ time }) => {
          const added = saved.includes(time)
          const next = new URLSearchParams(params)
          next.set('step', '4')
          next.set('train', time)
          return <div key={time} className="flex flex-wrap items-center justify-between gap-x-2">
            <Link className="tap-link font-extrabold text-sm text-teal underline underline-offset-2" to={'?' + next} state={state} replace
              aria-current={train?.time === time ? 'true' : undefined}>{time} to Mumbai</Link>
            <button type="button" className="btn-text text-teal text-sm min-h-11 !px-1"
              aria-label={(added ? 'Remove ' : 'Save ') + time} onClick={() => save(added ? saved.filter(v => v !== time) : [...saved, time])}>
              {added ? 'Remove' : 'Save'}
            </button>
          </div>
        })}
      </div>
      <div role="status" className="mt-3 text-sm font-bold" aria-atomic="true">
        {train && <p>Departs at {train.time} · Arrives at {train.arrives}</p>}
        <p>{saved.length ? 'Saved · ' + saved.join(' and ') : 'No trains saved in this example.'}</p>
      </div>
    </div>
  )
}

export function ScoreCache() {
  const [score, hit] = useState(91)
  const [now, tick] = useState(0)
  const [reads, count] = useState(1)
  const [cache, store] = useState({ score: 91, time: 0 })
  const [screen, show] = useState({ score: 91, from: 'First read' })
  const ttl = Math.max(0, 5 + cache.time - now)
  return (
    <div className="card-demo" data-testid="score-cache-demo">
      <p className="font-bold">A fan just saved the score for five seconds. Add a run, then ask for the score as another fan.</p>
      <div className="my-3 grid grid-cols-2 gap-2 tabular-nums" role="status" aria-atomic="true">
        <div className="rounded-xl bg-card text-center p-2">
          <p className="font-bold text-sm">Live score</p>
          <strong className="block text-2xl">{score}/2</strong>
          <p className="text-xs font-bold text-dim">DB reads · {reads}</p>
        </div>
        <div className="rounded-xl bg-teal-shadow text-card text-center p-2">
          <p className="font-bold text-sm">Fan’s screen</p>
          <strong className="block text-2xl">{screen.score}/2</strong>
          <p className="text-xs font-bold">{screen.from}</p>
        </div>
        <div className="col-span-2">
          <div className="flex flex-wrap justify-between gap-1 font-bold text-sm">
            <span>Time · {now} s</span><span>{ttl ? 'Fresh for ' + ttl + ' s' : 'Copy expired'}</span>
          </div>
          <div aria-hidden className="mt-1 h-2 rounded-full bg-rail overflow-hidden"><div className="bg-teal h-full" style={{ width: ttl * 20 + '%' }} /></div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" className="demo-choice" onClick={() => hit(score + 1)}>Add one run</button>
        <button type="button" className="demo-choice" onClick={() => tick(now + 1)}>Wait 1 s</button>
        <button type="button" className="demo-choice" onClick={() => tick(now + 5)}>Wait 5 s</button>
        <button type="button" className="demo-choice" onClick={() => {
          if (ttl) show({ score: cache.score, from: 'Cache hit' })
          else {
            count(reads + 1)
            store({ time: now, score })
            show({ score, from: 'Cache miss' })
          }
        }}>Ask for score</button>
      </div>
      <p className="text-sm text-dim mt-2">The fan’s screen only updates on a request. After expiry the next request fills the cache again.</p>
    </div>
  )
}
