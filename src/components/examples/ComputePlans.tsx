import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function PhotoConcurrency() {
  const [rate, setRate] = useState(1)
  const [latency, slow] = useState(0)
  const [cap, protect] = useState(false)
  const requests = rate ? 500 : 100
  const ms = [200, 500, 2000][latency]!
  const needed = requests * ms / 1000
  const active = Math.min(needed, 200)
  const excess = Math.max(0, requests - 200 * 1000 / ms)
  return (
    <div className="card-demo" data-testid="photo-concurrency">
      <p className="font-bold">One photo holds one of 200 database connections for its whole job. Can the worker fleet keep up when processing slows?</p>
      <Choice label="Photos arriving per second" labels={['100', '500']} index={rate} choose={setRate} />
      <Choice label="Time per photo" labels={['200 ms', '500 ms', '2 s']} index={latency} choose={slow} />
      <Toggle label="Queue excess photos before they reach the database" on={cap} change={protect} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <strong>{requests} × {ms / 1000} s = {needed} simultaneous jobs needed</strong>
        <div className="h-4 my-2 rounded bg-rail" aria-hidden>
          <div className="h-full rounded bg-teal-shadow" style={{ width: active / 2 + '%' }} />
        </div>
        <p>{active} of 200 connections busy</p>
        <p>{excess ? cap ? 'Queue grows by ' + excess + ' photos per second. The database is protected but the backlog keeps growing.' :
          excess + ' photos per second cannot get a connection.' : 'All photos can be processed at this steady rate.'}</p>
      </div>
    </div>
  )
}

export function DayBill() {
  const [peak, extend] = useState(6)
  const [count, commit] = useState(0)
  const [spot, save] = useState(false)
  const held = [0, 20, 35, 50][count]!
  const hours = Math.max(0, 20 - held) * 24 + Math.min(30, 50 - held) * peak
  const base = held * 24 * 0.6
  const flexible = hours * (spot ? 0.3 : 1)
  const idle = Math.max(0, held - 20) * (24 - peak)
  return (
    <div className="card-demo" data-testid="day-bill">
      <p className="font-bold">Keep 20 workers all day and 30 more at peak. Compare fictional hourly prices in credits, ignoring interruptions.</p>
      <label className="block text-sm font-bold mt-2">Peak hours · {peak}
        <input type="range" min="1" max="24" step="1" className="w-full h-11 accent-teal-shadow" value={peak}
          onChange={e => extend(e.currentTarget.valueAsNumber)} />
      </label>
      <Choice label="Commit at 0.60 per hour" labels={['0', '20', '35', '50']} index={count} choose={commit} />
      <Toggle label="Remaining hours on spot at 0.30 instead of 1" on={spot} change={save} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <strong className="font-display text-xl">{+(base + flexible).toFixed(2)} credits per day</strong>
        <div className="flex h-4 my-2 rounded overflow-hidden bg-rail" aria-hidden>
          <i className="h-full bg-teal-shadow" style={{ width: base / 12 + '%' }} />
          <i className="h-full bg-gold" style={{ width: flexible / 12 + '%' }} />
        </div>
        <p>Committed · {base} credits</p>
        <p>{spot ? 'Spot' : 'On demand'} · {+flexible.toFixed(2)} credits</p>
        <p>{idle} paid machine-hours sit idle.</p>
        {spot && hours > 0 && <p className="mt-1">This price assumes the work can tolerate interruptions. Check the fallback cost too.</p>}
      </div>
    </div>
  )
}
