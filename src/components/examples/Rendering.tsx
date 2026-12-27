import { useState } from 'react'

const routes = ['Home', 'Search', ...Array.from('shoes', (_, i) => 'Search · ' + 'shoes'.slice(0, i + 1))]

/** No real navigation: learners can run Back all the way to the first entry. */
export function HistoryExample() {
  const [replace, setReplace] = useState(false)
  const [back, setBack] = useState(0)
  const visits = replace ? [routes[0]!, routes.at(-1)!] : routes
  const current = visits.length - 1 - back
  return (
    <div className="card-demo" data-testid="history-demo">
      <p className="font-bold">You opened Search from Home and typed “shoes”. How many presses of Back take you home?</p>
      <div className="grid grid-cols-2 gap-2 my-2" role="group" aria-label="Change history for each key">
        {['Push', 'Replace'].map((label, i) =>
          <button key={label} type="button" className="demo-choice" aria-pressed={replace === !!i}
            onClick={() => { setReplace(!!i); setBack(0) }}>{label}</button>)}
      </div>
      <ol className="grid gap-1 text-sm" aria-label="Simulated history">
        {visits.map((name, i) =>
          <li key={name} className="demo-product" data-match={current === i} aria-current={current === i ? 'page' : undefined}>
            <span className="step-count">{i + 1}</span>{name}
            {i === current && <span className="ms-auto text-right-ink">Here</span>}
          </li>
        )}
      </ol>
      <p className="mt-3 font-extrabold text-sm" role="status">
        {visits[current]} · Back pressed {back} {back === 1 ? 'time' : 'times'}.
      </p>
      <div className="flex items-center gap-2 mt-2">
        <button type="button" className="demo-choice grow aria-disabled:opacity-60" aria-disabled={!current}
          onClick={() => { if (current) setBack(back + 1) }}>Back in demo</button>
        <button type="button" className="btn-text text-sm text-teal" disabled={!back} onClick={() => setBack(0)}>Restart</button>
      </div>
    </div>
  )
}

export function HydrationExample() {
  const [ready, attach] = useState(false)
  const [saved, save] = useState(false)
  const [tried, tryButton] = useState(false)
  return (
    <div className="card-demo" data-testid="hydration-demo">
      <p className="font-bold">Simulate a slow script. Try the details and the Save button before and after it loads.</p>
      <div className="rounded-xl bg-card p-3 mt-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <strong>Weekend pass</strong>
          <button type="button" className="demo-choice" aria-pressed={saved} onClick={() => {
            if (ready) save(!saved)
            tryButton(true)
          }}>Save pass</button>
        </div>
        <details className="text-sm">
          <summary className="font-extrabold min-h-11 py-3 text-teal-shadow cursor-pointer">Fare details</summary>
          <p>Two days of local travel for ₹180. The browser can open this disclosure on its own.</p>
        </details>
      </div>
      <p className="my-2 text-sm min-h-12 font-bold" role="status">
        {ready ? tried ? saved ? 'Saved. The handler ran.' : 'Removed from saved passes.' : 'The handler is ready. Try Save pass again.'
          : tried ? 'That early click had no effect. The simulated handler hasn’t loaded.' : 'HTML visible · script pending'}
      </p>
      <button type="button" className="demo-choice w-full" onClick={() => { attach(!ready); save(false); tryButton(false) }}>
        {ready ? 'Reset to HTML only' : 'Finish loading the script'}
      </button>
    </div>
  )
}
