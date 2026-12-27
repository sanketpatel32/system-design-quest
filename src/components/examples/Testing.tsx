import { useState } from 'react'

export function SelectorTest() {
  const [version, select] = useState(0)
  const [role, setRole] = useState(false)
  const cssClass = version === 1 ? 'primary' : 'cta'
  const label = !version || version === 1 ? 'Pay' : 'Cancel'
  const matches = role ? label === 'Pay' : cssClass === 'cta'
  return (
    <div className="card-demo" data-testid="selector-demo">
      <p className="font-bold">A test should find Pay after a redesign and fail if the action changes to Cancel.</p>
      <div className="grid gap-1 my-2" role="group" aria-label="Version of the checkout">
        {['Original', 'Rename the class', 'Change the action'].map((name, i) =>
          <button type="button" key={name} className="demo-choice text-left" aria-pressed={version === i} onClick={() => select(i)}>{name}</button>)}
      </div>
      <p className="font-mono text-sm bg-card p-3 rounded-xl">{`<button class="${cssClass}">${label}</button>`}</p>
      <p className="mt-2 font-bold">Find by</p>
      <div className="flex gap-2 mt-1 mb-2" role="group" aria-label="Test selector">
        <button type="button" className="demo-choice flex-1" aria-pressed={!role} onClick={() => setRole(false)}>Class .cta</button>
        <button type="button" className="demo-choice flex-1" aria-pressed={role} onClick={() => setRole(true)}>Button “Pay”</button>
      </div>
      <p className="font-bold min-h-16 text-sm" role="status">
        {matches ? `Test passed · found ${label}. ` : 'Test failed · no match. '}
        {matches !== (label === 'Pay') ?
          matches ? 'False pass. Cancel isn’t the action you needed.' : 'False alarm. People can still find Pay.' :
          matches ? 'The intended action is available.' : 'The test caught the missing action.'}
      </p>
    </div>
  )
}

const groups = ['All visits', 'Desktop', 'Phone']
const visits = [1.2, 1.3, 1.3, 1.4, 1.5, 1.6, 1.8, 2.1, 4.8, 9]

export function FieldSegments() {
  const [group, select] = useState(0)
  const sample = group === 1 ? visits.slice(0, 8) : group === 2 ? visits.slice(8) : visits
  const p75 = Math.ceil(sample.length * 0.75) - 1
  const mean = sample.reduce((n, value) => n + Math.round(value * 10), 0) / (10 * sample.length)
  return (
    <div className="card-demo" data-testid="segments-demo">
      <p className="font-bold">Two readers say this release is slow. Where would you investigate first?</p>
      <div className="grid grid-cols-3 gap-1 my-2" role="group" aria-label="Device class">
        {groups.map((name, i) =>
          <button type="button" className="demo-choice !px-0.5" key={name} aria-pressed={i === group} onClick={() => select(i)}>{name}</button>)}
      </div>
      <ol aria-label="Largest content paint by visit" className="p-2 rounded-xl bg-card">
        {sample.map((value, i) =>
          <li key={i} className="flex gap-1 sm:gap-3 items-center font-bold py-0.5 text-sm tabular-nums">
            <span className="w-9 text-xs text-teal-shadow">{i === p75 ? 'p75 →' : i + 1}</span>
            <span className="grow"><span className={`block h-3 rounded-sm ${value > 2.5 ? 'bg-wrong-ink' : 'bg-teal'}`}
              style={{ width: value * 100 / 9 + '%' }} /></span>
            <span className="w-10 text-end">{value.toFixed(1)} s</span>
          </li>)}
      </ol>
      <p role="status" className="font-bold mt-2 text-sm">
        {sample.length} visits · mean {mean} s · p75 {sample[p75]} s
        <span className="block mt-1">{group === 0 ? 'The overall p75 looks good. Try splitting by device.' :
          group === 1 ? 'No desktop visit took longer than 2.5 seconds.' :
            'Both phone visits are slow. Investigate now and collect more observations before generalising.'}</span>
      </p>
    </div>
  )
}
