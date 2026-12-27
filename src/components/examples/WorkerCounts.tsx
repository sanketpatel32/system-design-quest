import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function SyncLoop() {
  const [live, setLive] = useState(10)
  const [desired, setDesired] = useState(10)
  const [heal, correct] = useState(true)
  const [history, note] = useState(['09:45 · Agent sees 10 workers'])
  const [minute, clock] = useState(45)
  const log = (message: string, at = minute) => note([...history.slice(-2), ('0' + (9 + Math.floor(at / 60))).slice(-2) +
    ':' + String(at % 60).padStart(2, '0') + ' · ' + message])
  function sync() {
    clock(minute + 3)
    log(live === desired ? 'Target matches' : heal ? 'Restored ' + desired + ' workers' : 'Reported difference only', minute + 3)
    if (heal) setLive(desired)
  }
  return (
    <div className="card-demo" data-testid="sync-loop">
      <p className="font-bold">Keep 20 workers through the next automatic check. Try a manual change before changing the approved target.</p>
      <Toggle label="Correct differences automatically" on={heal} change={correct} />
      <div className="flex flex-wrap gap-2 my-2">
        <button type="button" className="demo-choice grow" onClick={() => { setLive(20); log('Manual change to 20') }}>Set live count to 20</button>
        <button type="button" className="demo-choice grow" onClick={() => { setDesired(20); log('Approved 20 in Git') }}>Approve 20 in Git</button>
        <button type="button" className="demo-choice grow" onClick={sync}>Sync · +3 min</button>
        <button type="button" className="demo-choice" onClick={() => {
          setLive(10); setDesired(10); correct(true); clock(45); note(['09:45 · Agent sees 10 workers'])
        }}>Replay</button>
      </div>
      <div role="status" aria-atomic className="rounded-xl p-3 bg-card text-sm">
        <p className="font-extrabold">Git · {desired} / Live · {live} / {desired === live ? 'In sync' : 'Different'}</p>
        <ol className="mt-2 font-mono text-xs">{history.map((text, i) => <li key={i}>{text}</li>)}</ol>
      </div>
    </div>
  )
}

export function ScaleTarget() {
  const [load, read] = useState(2)
  const [floor, bound] = useState(false)
  const [ready, boot] = useState(false)
  const cpu = [30, 60, 90][load]!
  const recommended = Math.ceil(4 * cpu / 60)
  const target = Math.max(recommended, floor ? 4 : 1)
  return (
    <div className="card-demo" data-testid="scale-target">
      <p className="font-bold">Four workers aim for 60% CPU. Change the measured load and check what can serve before the change finishes.</p>
      <Choice label="Average CPU" labels={['30%', '60%', '90%']} index={load} choose={i => { read(i); boot(false) }} />
      <Toggle label="Keep at least four copies" on={floor} change={v => { bound(v); boot(false) }} />
      <Choice label="When?" labels={['At decision', 'After scaling']} index={Number(ready)} choose={i => boot(!!i)} />
      <div role="status" aria-atomic className="rounded-xl p-3 bg-card text-sm">
        <p>4 × {cpu} ÷ 60 = {recommended} recommended</p>
        <p className="font-extrabold">Target · {target} / Serving · {ready ? target : 4}</p>
        <div aria-hidden className="flex gap-1 my-2">
          {Array.from({ length: 6 }, (_, i) => <i key={i} className={'grow rounded h-6 ' +
            (i < (ready ? target : 4) ? 'bg-teal-shadow' : i < target ? 'border-dashed border-2 border-dim' : 'bg-rail')} />)}
        </div>
        <p>{floor && recommended < 4 ? 'The minimum keeps four workers.' : target === 4 ? 'The measured value matches the target.' :
          ready ? 'The serving count has caught up with the new target.' :
            target > 4 ? 'Two new copies are still starting.' : 'The two extra workers can leave once the scale-down checks pass.'}</p>
      </div>
    </div>
  )
}
