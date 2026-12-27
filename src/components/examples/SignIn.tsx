import { useState } from 'react'

const grants = ['Sign-in only', 'Free/busy', 'Read events', 'Edit events']
export function CalendarGrant() {
  const [scope, permit] = useState(2)
  const [identity, confirm] = useState(true)
  return (
    <div className="card-demo" data-testid="calendar-grant">
      <p className="font-bold">Find an hour for Asha’s interview without giving the scheduler access to event names.</p>
      <fieldset className="my-2">
        <legend className="text-sm font-bold">Calendar grant</legend>
        <div className="grid grid-cols-2 gap-1 mt-1">
          {grants.map((label, i) => <button className="demo-choice" type="button" key={label}
            aria-pressed={scope === i} onClick={() => permit(i)}>{!i && !identity ? 'No grant' : label}</button>)}
        </div>
      </fieldset>
      <label className="min-h-11 flex gap-2 items-center cursor-pointer font-bold text-sm">
        <input type="checkbox" checked={identity} className="size-5 shrink-0 accent-teal-shadow"
          onChange={e => confirm(e.currentTarget.checked)} />
        Include a verified sign-in result
      </label>
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p>Profile · {identity ? 'Asha' : 'Not provided'}</p>
        <ul className="grid gap-1 my-2">
          {['Design review', '', 'Mentoring'].map((title, i) =>
            <li className="grid grid-cols-[auto_1fr] gap-3 items-center" key={i}>
              <span className="font-bold tabular-nums">{10 + i}:00</span>
              <span className={'rounded-lg px-2 py-1 font-bold ' +
                (!scope ? 'bg-paper-2' : title ? 'bg-lilac-soft text-lilac-shadow' : 'bg-right-wash text-right-ink')}>
                {!scope ? 'Unavailable to app' : title ? scope > 1 ? title : 'Busy' : 'Free'}
              </span>
            </li>)}
        </ul>
        <strong>{!scope ? 'No availability data. Ask for calendar permission separately.' : scope === 1 ?
          '11:00 works. The two meeting names stay private.' : scope === 2 ?
            'The app gets the meeting titles. It needs less access to find a free hour.' :
            'The app can also change events. A scheduling suggestion needs less access.'}</strong>
      </div>
      <p className="mt-2 text-dim text-sm">Two independent grants in this example. Calendar access stays in place if you remove the sign-in result.</p>
    </div>
  )
}

export function ServicePass() {
  const [audience, choose] = useState(false)
  const [write, permit] = useState(false)
  const [minute, wait] = useState(0)
  const expired = minute >= 10
  const valid = audience && !expired
  return (
    <div className="card-demo" data-testid="service-pass">
      <p className="font-bold">Can a station worker update the café menu? Try these fictional passes. All have a verified signature from the expected issuer.</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-extrabold">Pass audience</legend>
        <div className="mt-1 grid grid-cols-2 gap-1">
          {['Tickets', 'Café'].map((s, i) => <button type="button" key={s} className="demo-choice"
            onClick={() => choose(!!i)} aria-pressed={audience === !!i}>{s}</button>)}
        </div>
      </fieldset>
      <label className="min-h-11 my-1 flex gap-2 items-center text-sm cursor-pointer font-bold">
        <input type="checkbox" checked={write} className="size-5 shrink-0 accent-teal-shadow" onChange={e => permit(e.currentTarget.checked)} />
        Pass includes edit permission
      </label>
      <div role="status" aria-atomic className="text-sm">
        <div className="bg-card px-3 py-2 rounded-t-xl flex flex-wrap justify-between font-extrabold gap-x-2">
          <p>09:{String(minute).padStart(2, '0')} · Station</p><p>Expires 09:10</p>
        </div>
        <div className="rounded-b-xl p-3 border-t-2 border-dashed border-sky-edge bg-card">
          <p>1 · Audience {audience ? 'matches' : 'is wrong for this API'}</p>
          <p>2 · Time window {expired ? 'closed' : 'open'}</p>
          <p>3 · Permission {valid ? write ? 'granted' : 'read only' : 'not evaluated'}</p>
          <strong className="block mt-2">{!valid ? 'Pass rejected.' : !write ? 'Pass accepted. Editing denied.' : 'Menu update allowed.'}</strong>
        </div>
      </div>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => wait(expired ? 0 : minute + 5)}>
        {expired ? 'Replay from 09:00' : 'Wait 5 min'}
      </button>
    </div>
  )
}

const time = (minute: number) => Math.floor(minute / 60) + ':' + String(minute % 60).padStart(2, '0')
const absolute = 13 * 60
export function SessionClock() {
  const [now, advance] = useState(absolute - 20)
  const [last, activity] = useState(absolute - 20)
  const deadline = Math.min(absolute, last + 15)
  const ended = now >= deadline
  return (
    <div className="card-demo" data-testid="session-clock">
      <p className="font-bold">Signed in at 09:00. The session lasts at most four hours, with an idle limit of 15 minutes. Which clock expires first?</p>
      <div role="status" aria-atomic className="rounded-xl p-3 bg-card my-3 text-sm">
        <p className="font-display text-xl">{time(now)} · {ended ? 'Sign-in required' : 'Case open'}</p>
        {([['Idle', last + 15], ['Absolute', absolute]] as const).map(([label, end]) =>
          <div key={label} className="my-2">
            <p>{label} deadline · {time(end)}</p>
            <div className="h-2 mt-1 rounded-full bg-rail" aria-hidden>
              <div className={'h-full rounded-full ' + (label === 'Idle' ? 'bg-lilac-shadow' : 'bg-teal-shadow')}
                style={{ width: Math.max(0, end - now) * 5 + '%' }} />
            </div>
          </div>)}
        <strong>{!ended ? 'Sign in again at ' + time(deadline) + ' if nothing changes.' :
          deadline === last + 15 && deadline === absolute ? 'Both deadlines arrived together.' :
            deadline === absolute ? 'The absolute limit ended this session.' : 'The idle limit ended this session.'}</strong>
      </div>
      <div className="flex flex-wrap gap-1">
        <button className="demo-choice grow" type="button" disabled={ended} onClick={() => advance(now + 5)}>Wait 5 min</button>
        <button className="demo-choice grow" type="button" disabled={ended || last === now} onClick={() => activity(now)}>Edit the case</button>
        <button className="demo-choice grow" type="button" onClick={() => { advance(absolute - 20); activity(absolute - 20) }}>Replay</button>
      </div>
      <p className="mt-2 text-sm text-dim">Both bars use a 20-minute scale. Editing moves the idle deadline. Background saves leave both deadlines alone.</p>
    </div>
  )
}
