import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

export function DNSChecks() {
  const [encrypted, protect] = useState(true)
  const [valid, renew] = useState(false)
  return (
    <div className="card-demo" data-testid="dns-checks">
      <p className="font-bold">The shop’s zone is signed. A validating resolver checks it. What changes when the signature expires?</p>
      <div className="grid grid-cols-2 gap-1.5 mt-2" role="group" aria-label="Transport to resolver">
        <button type="button" className="demo-choice" aria-pressed={encrypted} onClick={() => protect(true)}>DNS over HTTPS</button>
        <button type="button" className="demo-choice" aria-pressed={!encrypted} onClick={() => protect(false)}>Plain DNS</button>
      </div>
      <label className="flex gap-2 items-center font-bold text-sm cursor-pointer min-h-11">
        <input type="checkbox" checked={valid} className="size-5 shrink-0 accent-teal-shadow" onChange={e => renew(e.currentTarget.checked)} />
        Renew the expired signature
      </label>
      <ol className="rounded-xl bg-card p-3 space-y-2 font-bold text-sm" aria-live="polite" aria-atomic="true">
        <li>
          <p>1 · Device to resolver</p>
          <p className="text-teal-shadow">{encrypted ? 'Encrypted lookup' : 'Lookup visible on this link'}</p>
        </li>
        <li><p>2 · Resolver sees the question</p><code>shop.example.com</code></li>
        <li>
          <p>3 · DNSSEC validation</p>
          <p className={valid ? 'text-right-ink' : 'text-wrong-ink'}>{valid ? 'Valid · address returned' : 'Expired · SERVFAIL'}</p>
        </li>
      </ol>
      <p className="mt-2 text-dim text-sm">Assume a fresh lookup, an accurate clock and an otherwise valid chain. Both transports use the same resolver.</p>
    </div>
  )
}

const domains = ['post.example.net', 'example.com', 'mail.example.com']
export function MailAlignment() {
  const [sender, envelope] = useState(0)
  const [signer, sign] = useState(0)
  const [strict, requireExact] = useState(false)
  const matches = (i: number) => i === 1 || (!strict && i === 2)
  const spf = matches(sender)
  const dkim = matches(signer)
  return (
    <div className="card-demo" data-testid="mail-alignment">
      <p className="font-bold text-sm">Visible sender</p>
      <p className="font-mono text-sm">sales@example.com</p>
      <p className="mt-1 text-sm">Assume both checks pass for their own domains. Change the domains to see which ones align.</p>
      {([['SPF envelope domain', sender, envelope], ['DKIM signing domain', signer, sign]] as const).map(([label, value, select]) =>
        <label key={label} className="block mt-2 font-bold text-sm">{label}
          <select className="field mt-1 block w-full !ps-2" value={value} onChange={e => select(+e.currentTarget.value)}>
            {domains.map((name, i) => <option value={i} key={name}>{name}</option>)}
          </select>
        </label>)}
      <label className="min-h-11 flex gap-2 mt-1 items-center cursor-pointer font-bold text-sm">
        <input type="checkbox" checked={strict} onChange={e => requireExact(e.currentTarget.checked)} className="size-5 shrink-0 accent-teal-shadow" />
        Use strict alignment for each method
      </label>
      <div className="p-3 rounded-xl bg-card text-sm font-bold" role="status" aria-atomic>
        <p>SPF · {spf ? 'aligned' : 'different domain'}</p>
        <p>DKIM · {dkim ? 'aligned' : 'different domain'}</p>
        <p className={'font-extrabold mt-2 ' + (spf || dkim ? 'text-right-ink' : 'text-wrong-ink')}>{spf || dkim ? 'DMARC pass' : 'DMARC fail'}</p>
        <p>One passing, aligned method is enough. The receiver decides where the message goes.</p>
      </div>
    </div>
  )
}

export function KeepCheckout() {
  const [cached, cache] = useState(false)
  const [paused, pause] = useState(false)
  const groups = [
    ['Catalogue', cached ? 100 : 1000, 'bg-lilac-shadow'],
    ['Recommendations', paused ? 0 : 300, 'bg-gold-ink-2'],
    ['Checkout', 500, 'bg-teal-shadow'],
  ] as const
  const total = groups.reduce((sum, [, requests]) => sum + requests, 0)
  return (
    <div className="card-demo" data-testid="keep-checkout">
      <p className="font-bold">Keep all 500 checkouts running with a limit of 800 origin requests per second.</p>
      <label className="mt-2 min-h-11 flex gap-2 items-center cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={cached} onChange={e => cache(e.currentTarget.checked)} />
        Serve 90% of public catalogue reads from cache
      </label>
      <label className="min-h-11 flex gap-2 items-center cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={paused} onChange={e => pause(e.currentTarget.checked)} />
        Pause optional recommendations
      </label>
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm font-bold tabular-nums mt-2">
        {groups.map(([name, rate, color]) => <div key={name} className="flex flex-wrap gap-1.5 items-center">
          <span aria-hidden className={color + ' size-3 rounded-sm'} />{name}<span className="ms-auto">{fmt(rate)}/s</span>
        </div>)}
        <div aria-hidden className="relative my-2 flex rounded-md overflow-hidden h-7 bg-rail">
          {groups.map(([name, rate, color]) => <span key={name} className={color} style={{ width: rate / 18 + '%' }} />)}
          <span className="absolute inset-y-0 left-[44.444%] w-1 bg-chalk border-x border-card" />
        </div>
        <p>Origin demand · {fmt(total)}/s</p>
        <p className={total > 800 ? 'text-wrong-ink' : 'text-right-ink'}>{total > 800 ? fmt(total - 800) + '/s over capacity' : fmt(800 - total) + '/s spare'}</p>
      </div>
      <p className="text-sm mt-2 text-dim">Assume equal work per request. The line marks the origin limit. Checkout data stays private.</p>
    </div>
  )
}
