import { useState } from 'react'
import { Choice, Toggle } from './LabControls'
import { fmt } from '../../lib/interactive/models'

export function PendingRequests() {
  const [by, pick] = useState(0)
  const [many, share] = useState(true)
  const [a, b] = [many ? 100 : 1, 4]
  const toA = !by || a < b
  return (
    <div className="card-demo" data-testid="pending-requests">
      <p className="font-bold">Each server can run ten requests at once. Which one gets the next request?</p>
      <Toggle label="Send 100 requests on A’s one connection" on={many} change={share} />
      <Choice label="Route by the smaller count" index={by} labels={['Connections', 'Active requests']} choose={pick} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        {['A', 'B'].map((name, i) => {
          const requests = i ? b : a
          return <div key={name} className="mb-2">
            <p><b>{name}</b> · {i ? '4 connections' : '1 connection'} · {requests} {requests === 1 ? 'request' : 'requests'}</p>
            <div className="my-1 grid grid-cols-10 gap-1" aria-hidden>
              {Array.from({ length: 10 }, (_, n) => <span key={n} className={'h-3 rounded-sm ' + (n < requests ? 'bg-teal' : 'bg-rail')} />)}
            </div>
          </div>
        })}
        <p className="font-extrabold">Next request → {toA ? 'A' : 'B'} · {toA && many ? 'waits behind 90' : 'starts now'}</p>
        <p>{many ? 'One connection can carry more work than four. Count the work that still needs a slot.' :
          'With one request per connection, the two rules agree.'}</p>
      </div>
    </div>
  )
}

export function LunchPrice() {
  const [policy, choose] = useState(0)
  const [events, update] = useState<string[]>([])
  const restarted = events.includes('lost')
  const waited = events.includes('flush')
  const loaded = events.includes('read')
  const committed = policy === 1 || events[0] === 'flush'
  const price = committed ? 180 : 150
  const cached = loaded ? '₹' + price : restarted || policy === 1 ? 'Empty' : '₹180'
  return (
    <div className="card-demo" data-testid="lunch-price">
      <p className="font-bold">The café pressed Save. Restart the cache before or after the five-second batch.</p>
      <Choice label="When Save returns" labels={['Write later', 'Commit and clear']} index={policy}
        choose={i => { choose(i); update([]) }} />
      <div className="flex flex-wrap gap-1">
        <button type="button" className="demo-choice grow" disabled={waited || restarted || !!policy} onClick={() => update(['flush'])}>Wait 5 s</button>
        <button type="button" className="demo-choice grow" disabled={restarted} onClick={() => update([...events, 'lost'])}>Restart cache</button>
        <button type="button" className="demo-choice grow" disabled={!restarted || loaded} onClick={() => update([...events, 'read'])}>Read menu</button>
      </div>
      <div role="status" aria-atomic className="mt-2 rounded-xl bg-card p-3 text-sm">
        <div className="flex justify-between gap-2 font-extrabold">
          <span>Cache · {cached}</span><span>Database · ₹{price}</span>
        </div>
        <p className="mt-2">{loaded ? 'The next diner sees ₹' + price + '. The empty cache reloaded the saved price.' :
          restarted ? committed ? 'The cache is empty. Find out what the next diner sees.' : 'The restart erased the only copy of the change. Nothing is waiting to be written.' :
          committed ? 'The new price is on disk. Try the restart.' : 'The café sees “Saved”, but the new price lives only in memory.'}</p>
      </div>
      <button type="button" className="btn-text text-sm text-teal" onClick={() => update([])}>Return to Save</button>
    </div>
  )
}

export function Rebuilds() {
  const [mode, change] = useState(0)
  const [count, set] = useState(20)
  const [keys, vary] = useState(false)
  const queries = keys || !mode ? 10000 : mode === 1 ? count : 1
  return (
    <div className="card-demo" data-testid="price-rebuilds">
      <p className="font-bold">10,000 readers arrive in 200 ms, evenly spread across the app. Can you stay within ten rebuilds?</p>
      <Choice label="App processes" labels={['1', '5', '20']} index={[1, 5, 20].indexOf(count)} choose={i => set([1, 5, 20][i]!)} />
      <Choice label="Share the lookup" labels={['Never', 'Per process', 'Across the service']} index={mode} choose={change} />
      <Toggle label="Every reader asks for a different product" on={keys} change={vary} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-display text-lg">{fmt(queries)} {queries === 1 ? 'rebuild' : 'rebuilds'} · {queries > 10 ? 'over budget' : 'within budget'}</p>
        <p>{keys ? 'Every key needs a different answer. Stagger the expiry times to spread out that work.' :
          !mode ? 'All the reads start before the first price comes back.' :
          mode === 1 ? 'Each process starts its own lookup. Only readers reaching that process share the result.' :
          'One lookup can serve everyone here. Sharing across machines also needs coordination and a way to recover if the owner stops.'}</p>
      </div>
    </div>
  )
}

export function ScoreOrder() {
  const [points, change] = useState(100)
  const [high, reverse] = useState(false)
  const board = [{ name: 'Mira', score: 300 }, { name: 'Jo', score: 200 }, { name: 'Sam', score: points }]
    .sort((a, b) => high ? b.score - a.score : a.score - b.score)
  return (
    <div className="card-demo" data-testid="score-order">
      <p className="font-bold">Move Sam up the board. Does he take up a second place?</p>
      <Choice label="ZADD quiz … Sam" labels={['100', '250', '400']} index={[100, 250, 400].indexOf(points)}
        choose={i => change([100, 250, 400][i]!)} />
      <Toggle label="Read highest scores first (REV)" on={high} change={reverse} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <code>ZRANGE quiz 0 1{high && ' REV'}</code>
        <ol className="my-2">
          {board.map(({ name, score }, index) => (
            <li key={name} className="grid grid-cols-[2.75rem_auto_3ch] items-center gap-1 font-extrabold">
              <span>{name}</span>
              <span className="h-3 rounded bg-rail" aria-hidden>
                <span className={'block h-full rounded ' + (index < 2 ? 'bg-teal' : 'bg-dim')} style={{ width: score / 4 + '%' }} />
              </span>
              {score}
            </li>
          ))}
        </ol>
        <p><b>Returned · {board[0]!.name}, {board[1]!.name}.</b> {points === 100 ? 'Try changing Sam’s score.' : 'Sam moved. The set still has three players.'}</p>
      </div>
    </div>
  )
}
