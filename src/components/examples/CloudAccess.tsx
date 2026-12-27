import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function ReportTrust() {
  const [request, permit] = useState(true)
  const [trust, accept] = useState(false)
  const [write, grant] = useState(false)
  const session = trust && request
  return (
    <div className="card-demo" data-testid="report-trust">
      <p className="font-bold">The report is ready. Can the tools account get a temporary session in the shop account and save it?</p>
      <Toggle label="Tools lets the job request the role" on={request} change={permit} />
      <Toggle label="Shop trusts the tools job" on={trust} change={accept} />
      <Toggle label="Shop role can write the report" on={write} change={grant} />
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        <p>Session · {session ? 'Issued' : 'Declined'}</p>
        <p className="font-extrabold">Report · {session && write ? 'Saved' : 'Waiting'}</p>
        <p className="mt-2">{!request ? 'Tools has not approved the request for this role.' :
          !trust ? 'The shop must also accept the tools job.' :
            !write ? 'The job has a session. It still needs permission to save the file.' :
              'Both accounts agree on the session and the role permits this write.'}</p>
      </div>
    </div>
  )
}

export function RotateConsumers() {
  const [fresh, reload] = useState(false)
  const [job, run] = useState(false)
  const [retired, retire] = useState(false)
  const remaining = 2 - Number(fresh) - Number(job)
  return (
    <div className="card-demo" data-testid="rotate-consumers">
      <p className="font-bold">Version B is live in the store. Retire A with all three consumers still working. These are version labels only.</p>
      <Toggle label="Reload the export worker from its file" on={fresh} change={reload} />
      <Toggle label="Update and test the overnight job" on={job} change={run} />
      <Toggle label="Retire version A" on={retired} change={retire} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        {['Sales', 'Export', 'Overnight'].map((name, i) => {
          const onB = [true, fresh, job][i]
          return <p key={name} className="flex items-baseline flex-wrap justify-between gap-x-1">
            {name}<span>{onB ? 'B · Accepted' : retired ? 'A · Refused' : 'A · Accepted'}</span>
          </p>
        })}
        <p className="font-bold mt-2">{remaining ? retired ? remaining + ' still on A. New calls fail.' :
          'Check the consumers still using A.' : retired ? 'All three work with A retired.' :
            'New calls use B. Try retiring A.'}</p>
      </div>
    </div>
  )
}

export function AccountLimits() {
  const [west, switchSite] = useState(false)
  const [access, grant] = useState(false)
  const [report, choose] = useState(false)
  const allowed = access && report
  return (
    <div className="card-demo" data-testid="account-limits">
      <p className="font-bold">The shop can store reports only in East. Make one upload work and confirm the job cannot change another file.</p>
      <Choice label="Region" labels={['East', 'West']} index={Number(west)} choose={i => switchSite(!!i)} />
      <Choice label="Requested write" labels={['Payroll', 'Sales report']} index={Number(report)} choose={i => choose(!!i)} />
      <Toggle label="Grant the job a sales report write" on={access} change={grant} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p>Organisation · {west ? 'Denied region' : 'Region permitted'}</p>
        <p>Role · {allowed ? 'Write granted' : 'No matching grant'}</p>
        <p className="font-bold mt-2">Upload · {west || !allowed ? 'Denied' : 'Saved'}</p>
        <p>{west ? 'The region rule applies even when the job has a grant.' : !allowed ?
          'An approved region alone gives the job no right to change this file.' : 'The location and the requested action both fit.'}</p>
      </div>
    </div>
  )
}

export function AdmissionMode() {
  const [mode, enforce] = useState(0)
  const [owner, identify] = useState(0)
  const [submitted, send] = useState(false)
  const fix = ['Missing team label', 'Unknown team', 'Owner confirmed'][owner]
  const blocked = owner !== 2
  const result = !blocked ? 'Accepted' : mode === 0 ? 'Accepted with warning' : 'Rejected'
  return (
    <div className="card-demo" data-testid="admission-mode">
      <p className="font-bold">Try a release with a missing, unknown or registered owner. Compare what changes for the service that was already running.</p>
      <Choice label="Rule" labels={['Warn', 'Enforce']} index={mode} choose={i => { enforce(i); send(false) }} />
      <Choice label="Team label" labels={['None', 'Unknown', 'Kitchen']} index={owner} choose={i => { identify(i); send(false) }} />
      <button type="button" className="demo-choice my-2" onClick={() => send(true)}>Submit release</button>
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p className="font-bold">New release · {submitted ? result : 'Not submitted'}</p>
        {submitted && <p>{fix}{blocked ? '. Set the team label to a registered owner.' : '.'}</p>}
        <p className="mt-2">Existing Pod · Still running</p>
        <p>Admission checks the submission. Starting a replacement comes later.</p>
      </div>
    </div>
  )
}
