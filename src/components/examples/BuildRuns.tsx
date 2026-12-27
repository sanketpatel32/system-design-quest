import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function PromoteImage() {
  const [rebuild, build] = useState(true)
  const [useLive, live] = useState(false)
  const [submitted, release] = useState(false)
  return (
    <div className="card-demo" data-testid="promote-image">
      <p className="font-bold">Ticket tests passed on A with a test printer. Set up the live counter, then print a sample.</p>
      <Choice label="Program" labels={['Rebuild as B', 'Promote A']} index={rebuild ? 0 : 1}
        choose={i => { build(i === 0); release(false) }} />
      <Choice label="Destination" labels={['Test printer', 'Live printer']} index={useLive ? 1 : 0}
        choose={i => { live(i === 1); release(false) }} />
      <button type="button" className="demo-choice mb-2" onClick={() => release(true)}>Print a sample</button>
      <div role="status" aria-atomic className="rounded-xl p-3 bg-card text-sm">
        {submitted ? <>
          <div className="rounded-lg border-2 border-dashed border-dim p-2 font-mono">
            <p>{useLive ? 'Station' : 'Test lab'} · Build {rebuild ? 'B' : 'A'}</p>
            <p>08:15 · Pune</p>
            <p>{rebuild ? 'Fare missing' : 'Fare ₹120'}</p>
          </div>
          <p className="mt-2">{rebuild ? 'The rebuilt package uses a different print library. The tests covered A.' :
            !useLive ? 'The fare is correct but the station received nothing. Check the destination.' :
              'The live counter received the tested format and the correct fare.'}</p>
        </> : 'Waiting for a sample from the selected setup.'}
      </div>
    </div>
  )
}

const suite = [['Purchase', 12], ['Search', 8], ['Cart', 2], ['Prices', 2]] as const
export function TestSplit() {
  const [a, select] = useState([0, 1])
  const [setup, setSetup] = useState(false)
  const first = suite.reduce((n, [, time], i) => n + (a.includes(i) ? time : 0), 0)
  const durations = [first, 24 - first].map(time => setup && time ? time + 2 : time)
  return (
    <div className="card-demo" data-testid="test-split">
      <p className="font-bold">Tap a test to move it to the other runner. Can you get both machines to finish together?</p>
      <div className="my-2 grid grid-cols-2 gap-2">
        {suite.map(([test, time], i) => <button type="button" className="demo-choice" key={test}
          onClick={() => select(a.includes(i) ? a.filter(n => n !== i) : [...a, i])}>
          {test} · {time} min
          <span className="block text-xs text-teal-shadow">Runner {a.includes(i) ? 'A' : 'B'}</span>
        </button>)}
      </div>
      <Toggle label="Two minutes of setup per active runner" on={setup} change={setSetup} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        {durations.map((t, i) => <div className="flex items-center gap-2 mb-2" key={i}>
          <span className="font-extrabold">{i ? 'B' : 'A'}</span>
          <span className="flex-1 bg-rail rounded h-3"><span className="block h-full bg-teal-shadow rounded" style={{ width: t * 100 / 26 + '%' }} /></span>
          <span className="w-12 tabular-nums text-right">{t} min</span>
        </div>)}
        <strong>Result in {Math.max(...durations)} min · {durations[0]! + durations[1]!} runner-minutes</strong>
        <p>{first === 12 ? 'Both finish together.' : 'One machine finishes ' + Math.abs(2 * first - 24) + ' minutes earlier.'}</p>
      </div>
    </div>
  )
}

export function AdvisoryFeed() {
  const [current, update] = useState(false)
  const [installed, roll] = useState(false)
  const [seen, observe] = useState(false)
  return (
    <div className="card-demo" data-testid="advisory-feed">
      <p className="font-bold">The noon notice covers RouteZip 2.4. Find which station needs a change, then check the replacement.</p>
      <Choice label="Advisory feed" labels={['Yesterday', 'Today at noon']} index={current ? 1 : 0} choose={i => update(i === 1)} />
      <Toggle label="Show component versions" on={seen} change={observe} />
      <Toggle label="Install approved image B at Central" on={installed} change={roll} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        {['Central', 'Park'].map((station, i) => {
          const old = i === 0 && !installed
          return <div className="mb-2" key={station}>
            <p className="font-bold">{station} · Image {old ? 'A' : 'B'} · Signature verified</p>
            <p>{seen && 'RouteZip ' + (old ? '2.4' : '2.5') + ' · '}{current && old ? 'Match for review' : 'No match in this feed'}</p>
          </div>
        })}
        <p>{!current ? 'Yesterday’s feed cannot check today’s notice.' : installed ? 'Both stations now report B. The named version is absent.' :
          'The bulletin matches Central’s A. The original signature still verifies.'}</p>
      </div>
    </div>
  )
}
