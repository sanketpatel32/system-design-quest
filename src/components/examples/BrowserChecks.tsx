import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function Referrer() {
  const [policy, apply] = useState(0)
  const [to, visit] = useState(1)
  const from = 'https://help.example/cases/42'
  const destinations = ['https://help.example/manual', 'https://vendor.example/', 'http://vendor.example/']
  const refer = policy === 2 ? null : policy === 1 ? (to ? null : from) :
    to === 2 ? null : to === 1 ? 'https://help.example/' : from
  return (
    <div className="card-demo" data-testid="referrer">
      <p className="font-bold">Follow a link from ticket 42. Which address can travel with the request?</p>
      <p className="my-1 font-mono text-sm">{from}</p>
      <Choice label="Referrer-Policy" labels={['Trim across sites', 'Local only', 'Send nothing']} index={policy} choose={apply} />
      <code className="block text-sm">{['strict-origin-when-cross-origin', 'same-origin', 'no-referrer'][policy]}</code>
      <Choice label="Destination" labels={['Help site', 'HTTPS vendor', 'HTTP vendor']} index={to} choose={visit} />
      <div role="status" className="p-3 rounded-xl bg-card text-sm" aria-atomic>
        <p>To <code>{destinations[to]}</code></p>
        <p className="mt-2 font-extrabold">Referer</p>
        <code className="block">{refer ?? 'Header omitted'}</code>
        <p className="mt-2">{refer === from ? 'The path includes ticket 42.' : refer ?
          'The vendor sees only the origin. The ticket path stays out.' : 'The request carries no referring address.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">Policy simulation. No links are opened. Assume no other browser rule upgrades or blocks a visit.</p>
    </div>
  )
}

export function FramePolicy() {
  const [page, change] = useState(0)
  const [nested, portal] = useState(false)
  const [allowed, approve] = useState(false)
  const visible = !page && (!nested || allowed)
  return (
    <div className="card-demo" data-testid="frame-policy">
      <p className="font-bold">The station lets the partner show its timetable. Settings must stay in the main app.</p>
      <Choice label="Page the partner wants to show" labels={['Timetable', 'Settings']} index={page} choose={change} />
      <Toggle label="Put the partner inside a company portal" on={nested} change={portal} />
      <Toggle label="Approve the portal for timetable embeds" on={allowed} change={approve} />
      <div className="text-sm bg-card p-3 rounded-xl" role="status" aria-atomic>
        <p className="font-bold">Page response</p>
        <code>frame-ancestors {page ? "'none'" : 'https://partner.example' + (allowed ? ' https://portal.example' : '')}</code>
        <div className={'rounded-xl my-2 font-bold ' + (nested ? 'border-2 p-2 border-lilac-shadow' : '')}>
          {nested && <p>Company portal</p>}
          <div className="rounded-lg bg-sky-wash p-2 mt-1">
            <p>Partner</p>
            <div className="bg-card rounded-lg p-2 mt-1">
              {visible ? '08:15 · Mumbai' : 'Embed blocked'}
            </div>
          </div>
        </div>
        <p>{page ? 'Settings refuse framing on any site, including partners.' :
          visible ? 'Each ancestor is approved.' : 'The immediate parent is approved. The outer portal is missing from the list.'}</p>
      </div>
      <p className="text-dim text-sm mt-2">A model of the browser’s decision using fictional sites.</p>
    </div>
  )
}

export function PreviewConfig() {
  const [template, fix] = useState(false)
  const [live, deploy] = useState(false)
  const [number, next] = useState(1)
  return (
    <div className="card-demo" data-testid="preview-config">
      <p className="font-bold">Fix the preview so a failed checkout shows a private support reference. Will the change survive the next deployment?</p>
      <Toggle label="Use references in the current preview" on={live} change={deploy} />
      <Toggle label="Use references in the shared template" on={template} change={fix} />
      <button type="button" className="demo-choice mt-1 mb-3 w-full" onClick={() => { deploy(template); next(number + 1) }}>Build another preview</button>
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        <strong>Preview {number} · Failed save</strong>
        <p className="my-2 p-2 rounded-lg bg-paper-2">
          {live ? 'Order not saved. Try again or give support reference R42.' : 'Internal details visible here'}
        </p>
        {live && template ? 'Both use support references. Try a fresh deployment.' :
          live ? 'This preview is fixed. The next one still uses the old template.' :
            template ? 'The template is ready. Deploy it to update the live preview.' :
              'The public error shows technical details. Check both the running view and its source.'}
      </div>
    </div>
  )
}
