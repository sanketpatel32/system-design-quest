import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function BasketScripts() {
  const [defer, set] = useState(false)
  const [warm, cache] = useState(true)
  const basket = warm ? 10 : 120
  const broken = !defer && basket < 80
  return (
    <div className="card-demo" data-testid="basket-scripts">
      <p className="font-bold">The HTML lists helper.js before basket.js. Both downloads start together. Parsing finishes at 100 ms.</p>
      <Choice label="Attribute on both classic scripts" labels={['async', 'defer']} index={Number(defer)} choose={i => set(!!i)} />
      <Toggle label="Load basket.js from cache" on={warm} change={cache} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        {[80, basket].map((ms, i) => (
          <div key={i}>
            <p>{i ? 'basket.js' : 'helper.js'} ready at {ms} ms</p>
            <div className="h-2 my-2 rounded bg-paper-3" aria-hidden>
              <div className="h-full rounded bg-teal-shadow" style={{ width: ms / 1.2 + '%' }} />
            </div>
          </div>
        ))}
        <p className="font-extrabold">Runs · {broken ? 'basket → helper' : 'helper → basket'}</p>
        <p>{broken ? 'The basket calls a helper that hasn’t run yet. Try defer with the same cache.' :
          defer ? 'The helper runs after parsing, then the basket runs as soon as it’s ready.' :
          'The helper happened to win this time. Try a cached basket.'}</p>
      </div>
    </div>
  )
}

export function TextPreview() {
  const [draft, write] = useState('<em>Ada</em> & Lee')
  const [extra, encode] = useState(true)
  // Always a React text child. Nothing the learner types becomes markup.
  const shown = extra ? draft.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') : draft
  return (
    <div className="card-demo" data-testid="text-preview">
      <label className="block text-sm font-bold">Try punctuation or a short code sample
        <input type="text" className="field w-full mt-1 block !bg-card" value={draft} maxLength={100} onChange={e => write(e.currentTarget.value)} />
      </label>
      <Toggle label="Encode before passing to a text renderer" on={extra} change={encode} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-bold">Reader sees</p>
        <code className="block whitespace-pre-wrap my-2" data-testid="reader-text">{shown}</code>
        <p>{!draft ? 'Enter a sample.' : draft !== shown ?
          'The extra step made the entity names visible. A text renderer already treats the input as characters.' :
          extra ? 'These characters match. Try an ampersand or an angle bracket.' :
          'Exact match. The sample stays text, including its angle brackets.'}</p>
      </div>
    </div>
  )
}

const pages = ['Product', 'Category', 'Sale list', 'Returns policy']

export function TargetPages() {
  const [selected, mark] = useState([true, false, false, false])
  const [all, rebuild] = useState(false)
  const n = all ? 50000 : selected.filter(Boolean).length
  const stale = pages.filter((_, i) => i < 3 && !all && !selected[i])
  return (
    <div className="card-demo" data-testid="target-pages">
      <p className="font-bold">Shoes drop from ₹3,000 to ₹2,100. Refresh every displayed price with the fewest page builds.</p>
      <Toggle label="Rebuild all 50,000 pages" on={all} change={rebuild} />
      <div className="grid grid-cols-2 gap-1">
        {pages.map((page, i) => (
          <button key={page} type="button" className="demo-choice" disabled={all}
            aria-pressed={all || selected[i]} onClick={() => mark(selected.map((on, k) => i === k ? !on : on))}>
            {page}<span className="block font-semibold">{i === 3 ? 'No price' : all || selected[i] ? '₹2,100' : '₹3,000'}</span>
          </button>
        ))}
      </div>
      <div role="status" aria-atomic className="rounded-xl mt-2 bg-card p-3 text-sm">
        <p className="font-extrabold">{n.toLocaleString('en-US')} {n === 1 ? 'build' : 'builds'} · {all ? '1,000 s' : n * 20 + ' ms'}</p>
        <p>{stale.length ? 'Old price still visible on ' + stale.join(', ') + '.' :
          all ? 'The price is right, but the rebuild took over 16 minutes. Only three pages need it.' :
          selected[3] ? 'The returns policy contains no price. Skip it.' :
          'Every price agrees. A record of which pages use this product can automate the selection.'}</p>
      </div>
    </div>
  )
}

export function SelectorGame() {
  const [light, lower] = useState(false)
  const [many, repeat] = useState(true)
  return (
    <div className="card-demo" data-testid="selector-game">
      <p className="font-bold">Both rules match the same badge in the same layer. Can you make the blue rule win?</p>
      <Toggle label="Use all four classes for blue" on={many} change={repeat} />
      <Toggle label="Wrap the purple ID in :where()" on={light} change={lower} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <p className="font-bold">Purple · {light ? '0, 0, 1' : '1, 0, 1'}</p>
        <code>{light ? ':where(#fare-example)' : '#fare-example'} span</code>
        <p className="mt-2 font-bold">Blue · {many ? '0, 4, 0' : '0, 1, 0'}</p>
        <code>{many ? '.sale.item.fare.deal' : '.deal'}</code>
        <div className="my-3" id="fare-example" data-light={light} data-many={many}>
          <span className="fare sale item deal inline-block rounded-md px-3 py-1 font-bold text-card">Save ₹200</span>
        </div>
        <p>{light ? 'Blue wins. The ID inside :where() adds no weight. Even one class beats the remaining element.' :
          'Purple wins on the ID column. Adding classes cannot change that first column.'}</p>
      </div>
    </div>
  )
}
