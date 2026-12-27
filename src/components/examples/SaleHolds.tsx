import { useState } from 'react'

export function TicketHolds() {
  const [minutes, wait] = useState(9)
  const [paid, sell] = useState(false)
  const [cleaned, release] = useState(false)
  const [notice, report] = useState('')
  const sold = paid ? 8 : 7
  const expired = minutes >= 10
  return (
    <div className="card-demo" data-testid="ticket-holds">
      <p className="font-bold">Ten seats. Seven fans have paid and three holds expire at 10:10. Release the unpaid seats without losing a sale.</p>
      <div role="status" aria-atomic className="my-2 rounded-xl bg-card text-sm p-3">
        <strong>10:{String(minutes).padStart(2, '0')} · {cleaned ? 'Released' : expired ? 'Deadline reached' : 'Holds active'}</strong>
        <ol className="grid grid-cols-5 gap-2 my-3" aria-label="Ticket status">
          {Array.from({ length: 10 }, (_, i) =>
            <li key={i} className={'text-center rounded-t-lg font-extrabold py-1.5 border-b-4 ' +
              (i < sold ? 'bg-teal-shadow border-chalk text-card' : cleaned ?
                'bg-right-wash text-right-ink border-right-ink' : 'bg-gold-soft-2 text-gold-ink-2 border-gold-ink-2')}>
              {i + 1}<span className="sr-only"> · {i < sold ? 'Paid' : cleaned ? 'Available' : 'Held'}</span>
            </li>)}
        </ol>
        <p>{sold} paid · {cleaned ? 0 : 10 - sold} held · {cleaned ? 10 - sold : 0} available</p>
        {notice && <p className="mt-1">{notice}</p>}
      </div>
      <div className="grid gap-1">
        <button type="button" className="demo-choice" disabled={expired || paid} onClick={() => {
          sell(true); report('Seat 8 was paid for before the deadline. It belongs to the fan.')
        }}>Confirm payment for seat 8</button>
        <button type="button" className="demo-choice" disabled={expired} onClick={() => {
          wait(10); report('The timer ended. Check the payment state before releasing seats.')
        }}>Wait until 10:10</button>
        <button type="button" className="demo-choice" disabled={cleaned} onClick={() => {
          release(expired); report(expired ? 'Only unpaid holds returned to sale.' : 'The deadline hasn’t arrived. Leave the holds in place.')
        }}>Release expired holds</button>
        <button type="button" className="demo-choice" onClick={() => { wait(9); sell(false); release(false); report('') }}>Replay</button>
      </div>
    </div>
  )
}
