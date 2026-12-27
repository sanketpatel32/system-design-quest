import { useState } from 'react'

export function SharedClass() {
  const [perAccount, adjust] = useState(false)
  const [shared, size] = useState(30)
  const waiting = perAccount ? 1 : shared
  return (
    <div className="card-demo" data-testid="shared-class">
      <p className="font-bold">One student needs an extra identity check. How many classmates will have to wait?</p>
      <fieldset className="mt-2">
        <legend className="font-extrabold text-sm">Students on the same network</legend>
        <div className="flex gap-1 mt-1">
          {[1, 10, 30].map(n => <button type="button" key={n} className="demo-choice grow"
            aria-pressed={n === shared} onClick={() => size(n)}>{n}</button>)}
        </div>
      </fieldset>
      <fieldset className="mt-2">
        <legend className="font-extrabold text-sm">Pause sign-in for</legend>
        <div className="flex flex-wrap gap-1 mt-1">
          {['Whole network', 'Flagged account'].map((s, i) =>
            <button type="button" className="demo-choice grow" key={i} aria-pressed={perAccount === !!i}
              onClick={() => adjust(!!i)}>{s}</button>)}
        </div>
      </fieldset>
      <div className="bg-card rounded-xl p-3 text-sm mt-2" role="status" aria-atomic>
        <div className="grid grid-cols-10 gap-1 mb-2" aria-hidden>
          {Array.from({ length: 30 }, (_, i) => <i key={i} className={'grid place-items-center rounded font-black h-5 ' +
            (i < waiting ? 'bg-gold-soft-2 text-gold-ink-2' : 'bg-teal-shadow text-card')}>{i < waiting ? 'Ⅱ' : '✓'}</i>)}
        </div>
        <strong>{30 - waiting} admitted · {waiting} waiting</strong>
        <p>{waiting === 1 ? 'Only the required check is pending.' : (waiting - 1) + ' other students are waiting because they share the network.'}</p>
      </div>
      <p className="mt-2 text-dim text-sm">30 students in total. The rest are on separate connections. All meet the normal sign-in checks.</p>
    </div>
  )
}

export function ResetWindow() {
  const [delay, deliver] = useState(6)
  const [elapsed, wait] = useState(0)
  const [used, finish] = useState('')
  const [message, report] = useState('')
  const minute = delay + elapsed
  const expired = minute >= 15
  function submit(device: string) {
    if (used) report('Already used on ' + used + '. This submission cannot replace the password.')
    else if (expired) report('Link expired. Request new instructions. The password has not changed.')
    else {
      finish(device)
      report('Saved once on ' + device + '. Older sessions are revoked. Try the other tab.')
    }
  }
  return (
    <div className="card-demo" data-testid="reset-window">
      <p className="font-bold">One link, two tabs. The link expires at 09:15. Assume Asha has completed the extra identity check.</p>
      <fieldset className="my-2">
        <legend className="font-bold text-sm">Start a new delivery</legend>
        <div className="flex gap-1 mt-1 flex-wrap">
          {[2, 6, 14].map(n => <button className="demo-choice grow" type="button" key={n} aria-pressed={n === delay}
            onClick={() => { deliver(n); wait(0); finish(''); report('') }}>After {n} min</button>)}
        </div>
      </fieldset>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>09:00 · Issued</p>
        <p>09:{String(delay).padStart(2, '0')} · Delivered</p>
        <div className="flex gap-0.5 my-2" aria-hidden>
          {Array.from({ length: 15 }, (_, i) => <i key={i} className={'h-5 grow rounded-sm ' +
            (i < delay ? 'bg-gold-ink-2' : i < minute ? 'bg-lilac-shadow' : used ? 'bg-rail' : 'bg-teal-shadow')} />)}
        </div>
        <strong>09:{String(minute).padStart(2, '0')} · {used ? 'Used' : expired ? 'Expired' : (15 - minute) + ' min left'}</strong>
        {message && <p className="mt-1">{message}</p>}
      </div>
      <div className="flex gap-1 mt-2 flex-wrap">
        <button className="demo-choice grow" type="button" disabled={expired || !!used}
          onClick={() => { wait(elapsed + 1); report('') }}>Wait 1 min</button>
        {['laptop', 'tablet'].map(name => <button key={name} className="demo-choice grow" type="button"
          onClick={() => submit(name)}>Submit on {name}</button>)}
      </div>
      <p className="mt-2 text-sm text-dim">Each block is a minute. Choosing a delivery time starts over with a fresh link.</p>
    </div>
  )
}
