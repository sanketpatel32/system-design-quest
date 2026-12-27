import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

const moves = [
  ['Review a booking', 'Payment accepted. Ticket 42 exists. The new page shows a blank panel.'],
  ['Check the old display', 'The old view reads current bookings correctly in rehearsal.'],
  ['Restore the old view', 'The switch is back. Check what customers see before closing the incident.'],
  ['Verify both journeys', 'Ticket 42 is visible again. A new test booking also displays correctly.'],
] as const

export function TicketIncident() {
  const [done, log] = useState<number[]>([])
  const [note, notify] = useState('The coordinator and support lead are in place. Start with the evidence.')
  const [elapsed, advance] = useState(5)
  function act(i: number) {
    if (done.includes(i)) return
    advance(elapsed + 1)
    if (i === 2 && !(done.includes(0) && done.includes(1))) {
      notify('Change held. Confirm both the ticket record and compatibility of the earlier view first.')
    } else if (i === 3 && !done.includes(2)) {
      notify('The original ticket still looks blank. The view has not changed yet.')
    } else {
      log([...done, i])
      notify(moves[i]![1])
    }
  }
  return (
    <div className="card-demo" data-testid="ticket-incident">
      <p className="font-bold">Maya has paid but sees no ticket. Support promised an update by 10:15. Each action uses one simulated minute.</p>
      <div className="my-2 flex flex-wrap gap-1">
        {[3, 1, 2, 0].map(i => <button type="button" className="demo-choice grow" key={i} disabled={done.includes(i)}
          onClick={() => act(i)}>{done.includes(i) && '✓ '}{moves[i]![0]}</button>)}
      </div>
      <div className="bg-card rounded-xl text-sm p-3" role="status" aria-atomic>
        <strong>10:{String(elapsed).padStart(2, '0')} · {done.includes(3) ? 'Recovery verified' : done.includes(2) ? 'Change applied' : 'Ticket missing'}</strong>
        <p className="mt-1">{note}</p>
        <p className="font-bold mt-2">{elapsed >= 15 ? 'The support update is due. Include the latest evidence.' :
          done.includes(3) ? 'Support can now report the checks and ask Maya to confirm.' : (15 - elapsed) + ' min until the next update.'}</p>
      </div>
      <button type="button" className="btn-text text-teal text-sm mt-1" onClick={() => {
        log([]); advance(5); notify('Start with the evidence.')
      }}>Replay incident</button>
    </div>
  )
}

const alerts = [
  ['01:00', 'Today’s report is due at 08:00. One automatic rerun restored the file and all totals match.', 2,
    'Keep the event for diagnosis. This one needs no further action tonight.'],
  ['07:25', 'The report is missing after a retry. An engineer needs about 30 minutes to recover and check it.', 0,
    'Only 35 minutes remain. Delaying the response puts the 08:00 readers at risk.'],
  ['11:00', 'A certificate needs manual renewal in 21 days. The normal process takes two working days.', 1,
    'Give the renewal to an owner with a due date and an escalation if it slips.'],
] as const

export function RouteAlerts() {
  const [step, show] = useState(0)
  const [routed, choose] = useState<number[]>([])
  const [, problem, intended, why] = alerts[step]!
  const routes = ['Page', 'Ticket', 'Dashboard']
  const matches = alerts.filter(([, , expected], i) => routed[i] === expected).length
  return (
    <div className="card-demo" data-testid="route-alerts">
      <p className="font-bold">Three signals came in this shift. Decide which one should interrupt a person now.</p>
      <Choice label="Signal time" labels={alerts.map(a => a[0])} index={step} choose={show} />
      <p>{problem}</p>
      <Choice label="Send to" labels={routes} index={routed[step] ?? -1} choose={n => {
        const next = [...routed]
        next[step] = n
        choose(next)
      }} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <strong>{matches} of 3 routed by urgency</strong>
        {routed[step] !== undefined && <p className="mt-1">{routed[step] === intended ? routes[intended] + ' fits. ' : 'Review the timing. '}{why}</p>}
      </div>
    </div>
  )
}

export function Payback() {
  const [runs, change] = useState(40)
  const [care, maintain] = useState(false)
  const hours = runs / 4
  const saved = hours - (care ? 2 : 0)
  return (
    <div className="card-demo" data-testid="payback">
      <p className="font-bold">Each repair takes 15 minutes. A script costs 30 hours to build. How many repairs justify it within six months?</p>
      <label className="block text-sm mt-2 font-bold">Repairs per month · {runs}
        <input type="range" className="block w-full h-11 accent-teal-shadow" min="4" max="60" step="4" value={runs}
          onChange={e => change(e.currentTarget.valueAsNumber)} />
      </label>
      <Toggle label="Include two hours of upkeep each month" on={care} change={maintain} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>Manual work · {hours} h/month</p>
        <p>Net saving · {saved} h/month</p>
        <strong>{saved > 0 ? 'Break even after ' + +(30 / saved).toFixed(2) + ' months' : 'No time payback at this rate'}</strong>
        <p className="mt-1">{saved < 5 ? 'The team needs to save five hours a month to recover 30 in six months.' :
          saved === 5 ? 'Exactly six months. This is the lowest count that meets the target.' : 'It pays back sooner. Try fewer repairs.'}</p>
      </div>
    </div>
  )
}
