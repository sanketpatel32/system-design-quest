import { useState } from 'react'
import { Choice, Range, Toggle } from './LabControls'

export function CheckoutStop() {
  const [mode, transaction] = useState(0)
  const [stop, interrupt] = useState(1)
  const confirmed = stop === 3
  const sold = confirmed || !mode && stop >= 1
  const ticket = confirmed || !mode && stop >= 2
  return (
    <div className="card-demo" data-testid="checkout-stop">
      <p className="font-bold">Stop checkout at a different point. Can a restart leave a sold seat without a ticket?</p>
      <Choice label="Save each change" labels={['Separately', 'In one transaction']} index={mode} choose={transaction} />
      <Choice label="Stop the server" labels={['Before writes', 'After seat', 'After ticket', 'After commit']} index={stop} choose={interrupt} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <div className="flex flex-wrap items-center gap-3 mb-2 font-extrabold">
          <svg width="50" height="46" viewBox="0 0 50 46" fill="none" aria-hidden>
            <rect x="6" y="2" width="38" height="34" rx="9" fill={sold ? 'var(--color-flame-soft)' : 'var(--color-right-soft)'} stroke="currentColor" strokeWidth="2" />
            <text x="25" y="21" textAnchor="middle" fill="currentColor">B4</text>
            <path d="M3 23v11q0 6 6 6h32q6 0 6-6V23M7 32h36M11 40v4m28-4v4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span>{sold ? 'Sold' : 'Free'}</span>
          <span className="border-2 border-dashed rounded-md px-2 py-1">{ticket ? 'Ticket B4' : 'No ticket'}</span>
        </div>
        <p>{sold !== ticket ? 'The seat change survived alone. Nobody can buy B4 and nobody has the ticket.' :
          !stop ? 'The checkout stopped before changing either row.' :
          confirmed ? 'Both changes survived the restart.' :
          mode ? 'The stop came before commit. Recovery discards the unfinished transaction.' :
          'Both separate writes happened to finish. Try cutting power one step earlier.'}</p>
      </div>
    </div>
  )
}

export function PartitionSeat() {
  const [split, cut] = useState(true)
  const [sell, confirm] = useState(true)
  const [policy, choose] = useState(0)
  const local = split && !policy
  const paused = split && !!policy
  const second = !paused && (local || !sell)
  return (
    <div className="card-demo" data-testid="partition-seat">
      <p className="font-bold">There’s one ticket left. Can Chennai tell whether Mumbai just sold it?</p>
      <Toggle label="Cut the link between cities" on={split} change={cut} />
      <Toggle label="Mumbai sells the ticket first" on={sell} change={confirm} />
      <Choice label="Chennai gets a request" labels={['Use the local copy', 'Require confirmation']} index={policy} choose={choose} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <div className="grid grid-cols-[1fr_auto_1fr] text-center items-center gap-1 mb-2 font-extrabold">
          <p>Mumbai<span className="block">{sell ? 'Sold' : 'No sale'}</span></p>
          <span className="font-mono text-lg text-teal-shadow" aria-hidden>{split ? '─╳─' : '───'}</span>
          <p>Chennai<span className="block">{paused ? 'Paused' : second ? 'Sold' : 'Sold out'}</span></p>
        </div>
        <p>{paused ? 'Chennai cannot check. It pauses sales even if the seat is free. Try changing Mumbai’s sale.' :
          local ? sell ? 'Two customers have a ticket for the same seat. Chennai never saw the sale.' :
            'One customer gets the seat this time. Try the same rule with a sale in Mumbai.' :
          'The link works. Chennai checks the current state before it answers.'}</p>
      </div>
    </div>
  )
}

export function PricePath() {
  const [from, select] = useState(0)
  const [batch, combine] = useState(false)
  const [prices, count] = useState(4)
  const [checkout, switchPage] = useState(false)
  const trips = batch ? 1 : prices
  const cost = from ? 60 : 2
  const budget = checkout ? 80 : 25
  const ms = trips * cost
  return (
    <div className="card-demo" data-testid="read-path">
      <Toggle label="Checkout needs current prices" on={checkout} change={switchPage} />
      <p className="font-bold">{checkout ? 'Verify each price within 80 ms.' : 'Show the catalogue in 25 ms. Old prices are allowed.'}</p>
      <Range label="Prices" min={1} max={8} value={prices} change={count} />
      <Choice label="Read from" labels={['Local copy · 2 ms', 'Leader · 60 ms']} index={from} choose={select} />
      <Toggle label="Ask for all prices in one call" on={batch} change={combine} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <div className="flex gap-1 my-1" aria-hidden>
          {Array.from({ length: trips }, (_, i) => <div key={i} className="h-2 grow bg-teal rounded-lg" />)}
        </div>
        <p className="font-extrabold">{trips} × {cost} ms = {ms} ms · {ms > budget ? 'too slow' : checkout && !from ? 'price unverified' : 'meets both requirements'}</p>
        <p>{ms > budget ? trips > 1 ? 'Each lookup waits for the last one. Try making one trip.' : 'One trip is already too slow. Can this page use a nearby copy?' :
          checkout && !from ? 'A nearby price can be out of date. Ask the leader before charging.' :
          'This estimate counts network time only. Measure how long the server takes to handle the batch too.'}</p>
      </div>
    </div>
  )
}

export function VersionsSeen() {
  const [seen, rememberRead] = useState(true)
  const [posted, rememberWrite] = useState(false)
  const [version, replicate] = useState(10)
  const floor = Math.max(seen ? 12 : 0, posted ? 13 : 0)
  const current = version >= floor ? version : 13
  return (
    <div className="card-demo" data-testid="versions-seen">
      <p className="font-bold">Nia read v12 and posted v13. Keep her reply on screen while the follower catches up.</p>
      <Toggle label="Remember her last read (v12)" on={seen} change={rememberRead} />
      <Toggle label="Remember her last write (v13)" on={posted} change={rememberWrite} />
      <Choice label="Follower has reached" labels={['v10', 'v12', 'v13']} index={[10, 12, 13].indexOf(version)}
        choose={i => replicate([10, 12, 13][i]!)} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">Minimum · {floor ? 'v' + floor : 'none'} → {version < floor ? 'leader' : 'follower'} · v{current}</p>
        <p>{current < 12 ? 'She’s lost two versions she had already read.' :
          current < 13 ? 'Her reading position is safe, but her new reply disappeared.' :
          version < floor ? 'The follower is behind her bookmark, so the leader serves the reply.' :
          'The follower now includes her reply. The request can stay local.'}</p>
      </div>
    </div>
  )
}
