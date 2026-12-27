import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function CompareRelease() {
  const [rates, show] = useState(false)
  const [fixed, patch] = useState(false)
  const [route, decide] = useState<number>()
  const failures = fixed ? 2 : 20
  return (
    <div className="card-demo" data-testid="compare-release">
      <p className="font-bold">Stop if failures on the new checkout exceed 1%. Compare the reports and decide whether to expand.</p>
      <Choice label="Graph" labels={['Failed purchases', 'Failure rate']} index={Number(rates)} choose={v => show(!!v)} />
      <Toggle label="Use the corrected checkout" on={fixed} change={v => { patch(v); decide(undefined) }} />
      <div className="bg-card rounded-xl p-3 text-sm">
        {[19, failures].map((n, i) => {
          const value = rates ? i ? n / 10 : n / 190 : n
          return <div key={i} className="mb-2">
            <p className="flex flex-wrap justify-between"><span>{i ? 'New · 1,000 attempts' : 'Original · 19,000 attempts'}</span>
              <strong>{value}{rates ? '%' : ' failed'}</strong></p>
            <div className="h-3 rounded-full bg-rail relative my-1" aria-hidden>
              <div className="h-full rounded-full bg-teal-shadow" style={{ width: value * (rates ? 50 : 5) + '%' }} />
              {rates && <i className="absolute left-1/2 top-[-3px] w-0.5 h-[18px] bg-chalk" />}
            </div>
          </div>
        })}
        {rates && <p className="text-center text-xs font-bold">1% stop threshold</p>}
      </div>
      <Choice label="Next step" labels={['Route back', 'Expand']} index={route ?? -1} choose={decide} />
      <p role="status" className="text-sm font-bold">{route !== undefined &&
        (fixed ? route ? 'At 0.2% the release can take the next step under this rule.' : 'Only 2 in 1,000 attempts failed. Check that rate against 1%.' :
          route ? 'Pause here. The new rate is 2%, twice the threshold.' : 'Traffic returns to the original. The new rate was 20 times as high.')}</p>
    </div>
  )
}

export function ResourcePlan() {
  const [label, rename] = useState(false)
  const [id, replace] = useState(true)
  const [workers, increase] = useState(false)
  const [count, keep] = useState(false)
  const actual = workers ? 6 : 3
  const requested = count ? 6 : 3
  return (
    <div className="card-demo" data-testid="resource-plan">
      <p className="font-bold">Rename the display to Till. Avoid replacing a database or reducing sale capacity. This plan is a simulation.</p>
      <Toggle label="Change the internal ID to till" on={id} change={replace} />
      <Toggle label="Change the display label to Till" on={label} change={rename} />
      <Toggle label="Operator doubled the live worker count" on={workers} change={increase} />
      <Choice label="Worker count in the file" labels={['3', '6']} index={Number(count)} choose={i => keep(i === 1)} />
      <div role="status" aria-atomic className="bg-card p-3 text-sm rounded-xl">
        <p>Database · <strong>{id ? 'Replace' : label ? 'Update in place' : 'No change'}</strong></p>
        <p>Display · Shop {label && '→ Till'}</p>
        <p>Workers · {actual} {actual !== requested && '→ ' + requested}</p>
        <p className="font-bold mt-2">{id ? 'Stop. The ID change requires a replacement.' : !label ? 'The label still says Shop.' :
          requested < actual ? 'The plan removes three live workers.' : requested > actual ? 'This would add three workers as well.' : 'Only the display label changes.'}</p>
      </div>
    </div>
  )
}

export function MachineBoot() {
  const [length, extend] = useState(1)
  const [machines, setCount] = useState(1)
  const minutes = [3, 7, 10][length]!
  const count = [10, 40, 100][machines]!
  const ready = Math.max(0, minutes - 1) * count
  const delayed = Math.max(0, minutes - 7) * count
  return (
    <div className="card-demo" data-testid="machine-boot">
      <p className="font-bold">The extra machines start together. Compare how much time they can spend serving during the rush.</p>
      <Choice label="Rush duration" labels={['3 min', '7 min', '10 min']} index={length} choose={extend} />
      <Choice label="New workers" labels={['10', '40', '100']} index={machines} choose={setCount} />
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        {[1, 7].map(boot => <div key={boot} className="mb-3">
          <p>{boot === 1 ? 'Prepared image' : 'Install at launch'} · {Math.max(0, minutes - boot)} min serving</p>
          <div className="flex gap-1 mt-1" aria-hidden>{Array.from({ length: minutes }, (_, i) =>
            <div key={i} className={'h-5 grow rounded ' + (i < boot ? 'bg-rail' : 'bg-teal-shadow')} />)}</div>
        </div>)}
        <strong>{ready - delayed} extra instance-minutes available</strong>
        <p>{ready} with the image, {delayed} with installation at launch.</p>
      </div>
    </div>
  )
}
