import { useId, useState } from 'react'

function rupees(paise: number) {
  return '₹' + Math.floor(paise / 100) + '.' + String(paise % 100).padStart(2, '0')
}

export function BillSplit() {
  const [total, setTotal] = useState('100.00')
  const [count, split] = useState(3)
  const [allocate, distribute] = useState(false)
  const [whole, part = ''] = total.split('.')
  const valid = /^\d{1,6}(?:\.\d{0,2})?$/.test(total)
  const amount = valid ? Number(whole) * 100 + Number(part.padEnd(2, '0')) : 0
  const share = Math.floor(amount / count)
  const remainder = amount % count
  const shares = Array.from({ length: count }, (_, i) =>
    share + Number(allocate ? i < remainder : 2 * remainder >= count))
  const collected = shares.reduce((a, b) => a + b, 0)
  const delta = collected - amount
  return (
    <div className="card-demo" data-testid="split-demo">
      <label className="font-bold">Bill in rupees
        <input type="text" value={total} className="field block w-full mt-1" maxLength={9} inputMode="decimal"
          aria-invalid={!valid || !amount} onChange={e => setTotal(e.currentTarget.value)} />
      </label>
      <p className="font-bold text-sm mt-3">Number of people</p>
      <div className="grid grid-cols-4 gap-1 mt-1" role="group" aria-label="Number of people">
        {[2, 3, 4, 6].map(n =>
          <button type="button" className="demo-choice" key={n} aria-pressed={count === n} onClick={() => split(n)}>{n}</button>)}
      </div>
      <label className="flex items-center gap-2 min-h-11 font-bold text-sm cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={allocate} onChange={e => distribute(e.currentTarget.checked)} />
        Distribute leftover paise
      </label>
      <div className="p-3 bg-card rounded-xl text-sm font-semibold tabular-nums" role="status" aria-atomic="true">
        {valid && amount > 0 ? <>
          <p className="font-bold">{count} people · {amount} paise</p>
          <ol className="my-2">
            {shares.map((v, i) => <li className="flex gap-1 flex-wrap" key={i}>Person {i + 1}
              {allocate && i < remainder && <span className="font-bold text-teal-shadow">+1 paisa</span>}
              <strong className="ms-auto">{rupees(v)}</strong>
            </li>)}
          </ol>
          <p className="font-bold border-t-2 border-rail pt-1">Total · {rupees(collected)}</p>
          <strong className={delta ? 'text-wrong-ink' : 'text-right-ink'}>{delta === 0 ? 'Balanced' :
            rupees(Math.abs(delta)) + (delta < 0 ? ' short' : ' too much')}</strong>
        </> : <p>Enter a positive bill with up to six whole digits and two decimal places.</p>}
      </div>
      <p className="text-sm text-dim mt-2">{allocate ? 'Start with whole paise and give one extra to each person in order until none remain.' :
        'Each person’s share is rounded to the nearest paisa. Ties round up.'}</p>
    </div>
  )
}

// Use decimal digits throughout. A binary float can cross the very boundary this exercise teaches.
function storeDecimal(input: string, digits: number, scale: number) {
  const match = /^(-?)(\d{1,15})(?:\.(\d{0,6}))?$/.exec(input.trim())
  if (!match) return 'Enter up to 15 whole digits and six decimal places, with no commas.'
  const fraction = match[3] ?? ''
  const rest = fraction.slice(scale)
  const units = BigInt(match[2] + fraction.padEnd(scale, '0').slice(0, scale)) + (Number(rest[0]) >= 5 ? 1n : 0n)
  if (units >= 10n ** BigInt(digits)) return 'Overflow · only ' + (digits - scale) + ' whole digits fit after rounding.'
  const text = units.toString().padStart(scale + 1, '0')
  const sign = match[1] && units ? '-' : ''
  return 'Stored · ' + sign + text.slice(0, -scale) + '.' + text.slice(-scale) + (/[1-9]/.test(rest) ? ' · rounded' : ' · exact')
}

export function DecimalColumn() {
  const [value, edit] = useState('10.005')
  const [choice, select] = useState(0)
  const options = [[8, 2], [12, 2], [12, 3]] as const
  const [precision, scale] = options[choice]!
  return (
    <div className="card-demo" data-testid="decimal-demo">
      <label className="font-bold block">Amount before import
        <input className="field mt-1 w-full !bg-card tabular-nums" inputMode="decimal" maxLength={23} autoComplete="off"
          value={value} onChange={e => edit(e.currentTarget.value)} />
      </label>
      <div className="flex flex-wrap gap-1 mt-2">
        {['10.005', '999999.995', '-1.235'].map(n => <button key={n} type="button" className="demo-choice grow whitespace-nowrap"
          onClick={() => edit(n)}>{n}</button>)}
      </div>
      <fieldset className="mt-3">
        <legend className="text-sm font-bold mb-1">PostgreSQL numeric (precision, scale)</legend>
        <div className="grid grid-cols-3 gap-1">
          {options.map(([p, s], i) => <button key={i} type="button" className="demo-choice" aria-pressed={choice === i}
            onClick={() => select(i)}>({p}, {s})</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic="true" className="rounded-xl p-3 bg-card mt-3 tabular-nums">
        <p className="font-extrabold">{storeDecimal(value, precision, scale)}</p>
        <p className="text-sm mt-1">{precision - scale} digits before the point · {scale} after</p>
      </div>
      <p className="text-sm text-dim mt-2">Try 999999.995 in all three columns. Watch what happens when rounding adds a whole digit.</p>
    </div>
  )
}

export function ClockSkew() {
  const [lead, adjust] = useState(300)
  const [version, prefer] = useState(false)
  const id = useId()
  const result = version || lead < 200 ? 'Corrected draft' : lead === 200 ? 'Tie' : 'First draft'
  return (
    <div className="card-demo" data-testid="skew-demo">
      <p className="font-bold">B edits A’s saved draft 200 ms later. Only A’s clock is adjustable.</p>
      <label className="block mt-2 text-sm font-extrabold" htmlFor={id}>A runs {lead} ms fast</label>
      <input id={id} type="range" min={0} max={500} step={25} value={lead}
        className="sdq-range block w-full" aria-valuetext={lead + ' milliseconds fast'}
        style={{ '--fill': lead / 5 + '%' } as React.CSSProperties}
        onChange={e => adjust(e.currentTarget.valueAsNumber)} />
      <label className="flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={version} onChange={e => prefer(e.currentTarget.checked)} />
        Use the store’s version numbers
      </label>
      <div className="rounded-xl p-3 bg-card text-sm font-bold" role="status" aria-atomic="true">
        {[lead, 200].map((stamp, i) => <div key={i}>
          <p>{i === 0 ? 'A' : 'B'} · v{i + 1} · stamp +{stamp} ms</p>
          <div className="rounded-full bg-rail h-2 mb-2 mt-1" aria-hidden>
            <div className="rounded-full bg-teal-shadow h-full" style={{ width: stamp / 5 + '%' }} />
          </div>
        </div>)}
        <p className="font-extrabold text-teal-shadow">{result}</p>
        <p>{version ? 'B saved against v1, so the store assigned v2. Clock differences no longer decide.' :
          lead > 200 ? 'The first save has the larger stamp. B’s correction disappears.' :
            lead === 200 ? 'The stamps match. A tie-break rule would have to decide.' :
              'B has the larger stamp. Move A’s clock past the gap between edits.'}</p>
      </div>
    </div>
  )
}

const days = [
  ['7 Mar', '2026-03-07'], ['8 Mar', '2026-03-08'], ['31 Oct', '2026-10-31'], ['1 Nov', '2026-11-01'],
] as const
const newYork = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

// The chosen local times on these four dates all fall between 05:00 and 14:00 UTC.
function matchingInstants(date: string, local: string) {
  const start = Date.parse(date + 'T05:00:00Z')
  return Array.from({ length: 19 }, (_, i) => new Date(start + i * 30 * 60_000))
    .filter(d => newYork.format(d) === local)
    .map(d => d.toISOString().slice(11, 16))
}

export function Reminder() {
  const [time, setTime] = useState('09:00')
  const [autumn, setAutumn] = useState(false)
  return (
    <div className="card-demo" data-testid="reminder-demo">
      <p className="font-bold">New York · 2026</p>
      <div className="grid grid-cols-2 gap-1 mt-2" role="group" aria-label="Clock change">
        <button type="button" className="demo-choice" aria-pressed={!autumn} onClick={() => setAutumn(false)}>Spring</button>
        <button type="button" className="demo-choice" aria-pressed={autumn} onClick={() => setAutumn(true)}>Autumn</button>
      </div>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Daily reminder time">
        {['01:30', '02:30', '09:00'].map(t => <button key={t} type="button" className="demo-choice tabular-nums"
          aria-pressed={time === t} onClick={() => setTime(t)}>{t}</button>)}
      </div>
      <div className="rounded-xl p-3 bg-card text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        {days.slice(autumn ? 2 : 0, autumn ? 4 : 2).map(([label, date], i) => {
          const matches = matchingInstants(date, time)
          return <div key={date} className={i ? 'border-t-2 border-rail pt-2 mt-2' : ''}>
            <p>{label} · {time} local</p>
            <p className="text-teal-shadow">{matches.length ? matches.join(' or ') + ' UTC' : 'No matching instant'}</p>
            {matches.length !== 1 && <p>{matches.length === 0 ? 'A gap. Skip or move the reminder?' :
              'An overlap. Which occurrence should ring?'}</p>}
          </div>
        })}
      </div>
      <p className="text-sm text-dim mt-2">Try 02:30 in spring and 01:30 in autumn. These times come from your browser’s time zone rules.</p>
    </div>
  )
}
