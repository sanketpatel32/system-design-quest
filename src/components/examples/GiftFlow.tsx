import { useState } from 'react'

const copies = ['Card printer', 'Courier app', 'Weekly export']

export function GiftFlow() {
  const [include, change] = useState([true, false, true])
  const safe = !include[1] && !include[2]
  return (
    <div className="card-demo" data-testid="gift-flow">
      <p className="font-bold">Deliver the note on the printed card. Keep it out of both copies sent to the courier.</p>
      <p className="text-center font-bold my-3 bg-card rounded-xl p-2">Shop · “It’s a trip!”</p>
      <fieldset>
        <legend className="font-bold text-sm">Send the note to</legend>
        {copies.map((label, i) =>
          <label className={'flex items-center gap-2 text-sm py-1.5 cursor-pointer min-h-12 ' +
            (i === 1 ? 'border-t-2 border-dashed border-teal-shadow' : '')} key={label}>
            <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={include[i]}
              onChange={() => change(include.map((value, n) => n === i ? !value : value))} />
            <span className="flex-1 font-extrabold">{label}<span className="block font-semibold">{i ? 'Outside the shop' : 'Inside the shop'}</span></span>
            <span className="text-end font-bold">{include[i] ? 'With note' : 'No note'}</span>
          </label>)}
      </fieldset>
      <p className="mt-2 bg-card rounded-xl text-sm p-3 font-bold" role="status">
        {!include[0] ? 'The printer gets a blank card. Restore its copy of the note.' :
          safe ? 'The card includes the message. Both courier copies are clear.' :
            include[1] && include[2] ? 'Both courier copies contain the note. Check each route.' :
              include[1] ? 'The report is clear. The app still gets the note.' : 'The courier app looks fine. The weekly spreadsheet still contains the note.'}
      </p>
    </div>
  )
}
