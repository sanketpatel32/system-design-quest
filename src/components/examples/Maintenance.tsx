import { useState } from 'react'

export function Vacuum() {
  const [report, hold] = useState(true)
  const [slots, replace] = useState(['A v1', 'B v1', 'A v2', 'B v2'])
  const [note, say] = useState('An old report still needs A v1. B v1 is no longer visible to anyone.')
  const free = slots.filter(s => !s).length
  function clean() {
    const next = slots.map(s => (s === 'B v1' || (s === 'A v1' && !report)) ? '' : s)
    const reclaimed = next.filter(s => !s).length - free
    replace(next)
    say(reclaimed ? 'Reclaimed ' + reclaimed + (reclaimed === 1 ? ' slot.' : ' slots.') + ' The file still has ' + slots.length + ' slots.' :
      report ? 'A v1 still belongs to the report’s snapshot.' : 'No more old versions can be removed.')
  }
  function insert() {
    const index = slots.indexOf('')
    const label = slots.includes('C') ? 'D' : 'C'
    replace(index >= 0 ? slots.map((s, i) => i === index ? label : s) : [...slots, label])
    say(index >= 0 ? 'Reused a slot for ' + label + '. The file stayed the same size.' :
      'No reusable slot. The file grew to store ' + label + '.')
  }
  return (
    <div className="card-demo" data-testid="vacuum-demo">
      <p className="font-bold">Two old versions, two current ones. Can you add C and D without growing this four-slot file?</p>
      <div role="status" aria-atomic="true" className="bg-card p-3 my-2 rounded-xl text-sm">
        <ol className="grid grid-cols-2 gap-1.5">
          {slots.map((s, i) => <li key={i} className={'rounded-lg p-2 font-bold ' +
            (!s ? 'bg-right-wash' : s.endsWith('v1') ? 'bg-paper-2' : 'bg-sky-wash')}>
            <strong className="block">{s || 'Free'}</strong>
            {!s ? 'Reusable' : s === 'A v1' && report ? 'In use' : s.endsWith('v1') ? 'Obsolete' : 'Live'}
          </li>)}
        </ol>
        <p className="font-bold my-1.5">{slots.length} slots · {free} free</p>
        <p>{note}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        <button type="button" className="demo-choice grow" onClick={clean}>Vacuum</button>
        <button type="button" className="demo-choice grow" disabled={!report} onClick={() => {
          hold(false)
          say('The report is closed. A v1 can now be reclaimed.')
        }}>Finish report</button>
        <button type="button" className="demo-choice grow" disabled={slots.includes('D')} onClick={insert}>
          {slots.includes('D') ? 'Both added' : slots.includes('C') ? 'Add D' : 'Add C'}
        </button>
      </div>
      <p className="text-sm text-dim mt-2">A simplified heap with equal-size slots. Reset the lab, then try inserting before cleaning.</p>
    </div>
  )
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
export function Partitions() {
  const [month, start] = useState(2)
  const [end, include] = useState(false)
  const [range, filter] = useState(true)
  return (
    <div className="card-demo" data-testid="partitions-demo">
      <label className="block font-bold">Monthly report for customer 7
        <select className="field block w-full mt-1 !bg-card" value={month} onChange={e => start(Number(e.currentTarget.value))}>
          {months.slice(0, -1).map((m, i) => <option value={i} key={m}>{m} 2026</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 my-1 min-h-11 cursor-pointer font-bold text-sm">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={range}
          onChange={e => filter(e.currentTarget.checked)} />
        Filter on the partition date
      </label>
      <div className="grid grid-cols-2 gap-1 mb-2" role="group" aria-label="Upper date bound">
        <button className="demo-choice" type="button" aria-pressed={!end} disabled={!range} onClick={() => include(false)}>Before 1 {months[month + 1]}</button>
        <button className="demo-choice" type="button" aria-pressed={end} disabled={!range} onClick={() => include(true)}>Through 1 {months[month + 1]}</button>
      </div>
      <div className="rounded-xl p-3 bg-card text-sm" role="status" aria-atomic="true">
        <p>{range ? 'From 1 ' + months[month] + (end ? ' through ' : ' until just before ') + '1 ' + months[month + 1] : 'All orders for this customer'}</p>
        <ol className="grid grid-cols-3 gap-1 my-2">
          {months.map((label, i) => {
            const read = !range || i === month || (end && i === month + 1)
            return <li key={i} className={'rounded-md p-1.5 text-center ' + (read ? 'bg-teal-shadow text-card' : 'text-dim bg-paper-2')}>
              <strong className="block">{label}</strong>{read ? 'Read' : 'Skip'}
            </li>
          })}
        </ol>
        <strong>{!range ? '6 possible partitions' : end ? '2 possible partitions' : '1 possible partition'}</strong>
      </div>
    </div>
  )
}

export function RenameColumn() {
  const [legacy, old] = useState(true)
  const [filled, copy] = useState(false)
  const [readNew, switchRead] = useState(false)
  const [drop, remove] = useState(false)
  const controls = [
    { label: 'Finish replacing old servers', active: !legacy, change: (on: boolean) => old(!on) },
    { label: 'Copy existing addresses', active: filled, change: copy },
    { label: 'Read from shipping_address', active: readNew, change: switchRead },
    { label: 'Retire old writes and remove addr', active: drop, change: remove },
  ]
  return (
    <div className="card-demo" data-testid="rename-demo">
      <p className="font-bold">The new column exists. New servers write both names. Try removing addr first, then put the steps in a safe order.</p>
      <div className="my-1">
        {controls.map(({ active, label, change }) => <label key={label} className="flex gap-2 items-center min-h-11 cursor-pointer font-bold text-sm">
          <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={active}
            onChange={e => change(e.currentTarget.checked)} />{label}
        </label>)}
      </div>
      <div className="p-3 bg-card rounded-xl text-sm" role="status" aria-atomic="true">
        <p>Old server · {!legacy ? 'retired' : drop ? 'missing column' : 'reads addr'}</p>
        <p>New server · {readNew ? 'reads shipping_address' : drop ? 'missing column' : 'reads addr'}</p>
        <strong className="block mt-2">{drop && (legacy || !readNew) ? 'A running reader still needs addr.' :
          readNew && !filled ? 'Some older orders have no address in the new column.' :
            filled && legacy ? 'An old writer could still make the copy stale. Replace it and verify the data again.' :
              drop ? 'Both the data and the remaining code are ready for this schema.' :
                readNew ? 'Safe to retire addr once the rollback window closes.' :
                  'The current reader still uses addr. Keep it while the new column fills.'}</strong>
      </div>
      <p className="text-sm text-dim mt-2">Each combination tests a hypothetical deployment. No data is changed.</p>
    </div>
  )
}

export function MoveShard() {
  const [user, choose] = useState(42)
  const [moved, move] = useState(false)
  const shard = user % 4
  const machines = ['A', 'B', moved ? 'C' : 'A', 'B']
  return (
    <div className="card-demo" data-testid="shard-demo">
      <p className="font-bold">Use the remainder after division by four to find a logical shard. Then look up its host.</p>
      <div className="grid grid-cols-4 gap-1 my-2" role="group" aria-label="Customer ID">
        {[41, 42, 43, 46].map(n => <button type="button" key={n} className="demo-choice" aria-pressed={n === user}
          onClick={() => choose(n)}>{n}</button>)}
      </div>
      <div className="p-3 rounded-xl bg-card text-sm" role="status" aria-atomic="true">
        <p className="font-extrabold">Customer {user} → shard {shard} → host {machines[shard]}</p>
        <ol className="grid grid-cols-4 gap-1 mt-2">
          {machines.map((host, i) => <li key={i} className={'rounded-md py-2 text-center ' +
            (i === shard ? 'bg-teal-shadow text-card' : 'bg-paper-2')}>{i}<strong className="block">{host}</strong></li>)}
        </ol>
      </div>
      <label className="flex gap-2 items-center min-h-11 mt-1 cursor-pointer font-bold text-sm">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={moved}
          onChange={e => move(e.currentTarget.checked)} />
        Route shard 2 to C after copying it
      </label>
    </div>
  )
}
