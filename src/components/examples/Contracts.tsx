import { useId, useState } from 'react'

export function SharedCache() {
  const [age, advance] = useState(120)
  const [purged, purge] = useState(false)
  const id = useId()
  const local = age < 60
  const shared = !purged && age < 600
  const latest = !local && !shared
  return (
    <div className="card-demo" data-testid="shared-cache-demo">
      <p className="font-extrabold">Both caches saved ₹90. The shop immediately changes the price to ₹80.</p>
      <label htmlFor={id} className="block mt-3 font-bold text-sm">First return visit · {age} s later</label>
      <input className="sdq-range block w-full" id={id} type="range" min="10" max="660" step="10"
        value={age} aria-valuetext={age + ' seconds'}
        style={{ '--fill': (age - 10) / 6.5 + '%' } as React.CSSProperties}
        onChange={e => advance(e.currentTarget.valueAsNumber)} />
      <label className="flex gap-2 items-center cursor-pointer font-bold text-sm min-h-11">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={purged}
          onChange={e => purge(e.currentTarget.checked)} />
        Purge the CDN after the price change
      </label>
      <div className="rounded-xl p-3 bg-card text-sm font-bold" role="status" aria-atomic="true">
        {[60, 600].map((life, i) => {
          const cleared = i === 1 && purged
          const remaining = cleared ? 0 : Math.max(0, life - age)
          return (
            <div key={life} className="mb-3">
              <p>{i ? 'CDN' : 'Browser'} · {cleared ? 'cleared' : remaining ? remaining + ' s left' : 'stale'}</p>
              <div className="my-1 bg-rail rounded-full h-2 overflow-hidden" aria-hidden>
                <div className="h-full bg-teal-shadow" style={{ width: remaining / life * 100 + '%' }} />
              </div>
              <code className="text-xs">{i ? 's-maxage=600' : 'max-age=60'}</code>
            </div>
          )
        })}
        <strong className="block text-base text-teal-shadow">{latest ? '₹80 from the origin' : local ? '₹90 from the browser' : '₹90 from the CDN'}</strong>
        <p>{latest ? 'Neither cache can answer from a fresh copy. The store returns the new price.' :
          local ? 'The browser can answer without asking the CDN.' :
            'The browser asks for an update. The CDN still considers its own copy fresh.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">Each bar shows the fraction of that cache’s own lifetime left. Moving the slider starts a new trial.</p>
    </div>
  )
}

const changes = [
  { label: 'Original', response: { total: 400 } },
  { label: 'Add amount', response: { total: 400, amount: 400 } },
  { label: 'Rename total', response: { amount: 400 } },
  { label: 'Send text', response: { total: '400' } },
]

export function PriceContract() {
  const [shape, change] = useState(1)
  const [strict, reject] = useState(false)
  const data = changes[shape]!.response
  const error = data.total === undefined ? 'Missing total' :
    typeof data.total !== 'number' ? 'Expected a number' :
      strict && 'amount' in data ? 'Unexpected field “amount”' : null
  return (
    <div className="card-demo" data-testid="contract-demo">
      <p className="font-bold">An old till needs a numeric total. Try a new response against its parser.</p>
      <div className="grid grid-cols-2 gap-1 mt-2">
        {changes.map((v, index) => <button key={v.label} type="button" className="demo-choice"
          aria-pressed={shape === index} onClick={() => change(index)}>{v.label}</button>)}
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={strict} onChange={e => reject(e.currentTarget.checked)} />
        Reject unknown fields
      </label>
      <div role="status" aria-atomic="true" className="p-3 bg-card rounded-xl font-bold">
        <code className="block text-sm mb-2">{JSON.stringify(data, null, 1)}</code>
        <p className={error ? 'text-wrong-ink' : 'text-right-ink'}>{error ?? 'Till shows ₹' + data.total}</p>
        <p className="text-sm mt-1">{error ? 'This till can’t finish checkout.' :
          shape === 1 ? 'The till reads total and ignores amount.' : 'The original response works under both policies.'}</p>
      </div>
    </div>
  )
}

export function Identifier() {
  const [id, edit] = useState('9007199254740993')
  const [quoted, quote] = useState(false)
  const valid = /^(0|[1-9][0-9]{0,19})$/.test(id)
  const value = quoted ? JSON.stringify(id) : id
  // Compare the actual browser parser with the original digits. No request leaves this demo.
  const parsed = valid ? String(JSON.parse(value)) : ''
  return (
    <div className="card-demo" data-testid="identifier-demo">
      <label className="font-bold">Order ID
        <input className="field block w-full mt-1 font-mono text-sm !px-2" inputMode="numeric" autoComplete="off" maxLength={20}
          value={id} aria-invalid={!valid} onChange={e => edit(e.currentTarget.value)} />
      </label>
      <div className="grid grid-cols-3 gap-1 mt-2">
        {['992', '993', '994'].map(end => <button type="button" key={end} className="demo-choice"
          aria-pressed={id === '9007199254740' + end} onClick={() => edit('9007199254740' + end)}>…{end}</button>)}
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={quoted} onChange={e => quote(e.currentTarget.checked)} />
        Send as a JSON string
      </label>
      <div role="status" aria-atomic="true" className="p-3 bg-card rounded-xl font-bold text-sm">
        {valid ? <>
          <p>On the wire</p>
          <code className="block font-medium mb-2">{value}</code>
          <p>After JSON.parse</p>
          <code className="block font-medium mb-2">{parsed}</code>
          <strong className={parsed === id ? 'text-right-ink' : 'text-wrong-ink'}>{parsed === id ? 'Same digits' : 'Different order ID'}</strong>
        </> : <p>Use up to 20 digits with no leading zeros.</p>}
      </div>
    </div>
  )
}
