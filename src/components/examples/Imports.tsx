import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function BatchScope() {
  const [group, together] = useState(true)
  const [picked, toggle] = useState([true, true, true])
  const [ran, approve] = useState(false)
  const blocked = picked[1]
  const allowed = Number(picked[0]) + Number(picked[2])
  const approved = group && blocked ? 0 : allowed
  const count = allowed + Number(blocked)
  return (
    <div className="card-demo" data-testid="batch-scope">
      <p className="font-bold">Approve two Cedar orders without changing the order outside the manager’s branch.</p>
      <Choice label="Approval policy" index={group ? 0 : 1} labels={['All together', 'Item by item']}
        choose={i => { together(i === 0); approve(false) }} />
      <fieldset>
        <legend className="text-sm font-extrabold">Selection for this run</legend>
        {['Order A · Cedar', 'Order B · Outside assignment', 'Order C · Cedar'].map((label, i) =>
          <Toggle key={label} on={picked[i]!} label={label} change={on => {
            toggle(picked.map((v, n) => i === n ? on : v))
            approve(false)
          }} />)}
      </fieldset>
      <button type="button" className="demo-choice w-full" disabled={!count} onClick={() => approve(true)}>
        Run approval ({count})
      </button>
      <p role="status" className="rounded-xl p-3 text-sm bg-card font-bold mt-2">
        {ran ? approved + (approved === 1 ? ' order' : ' orders') + ' approved. ' + (blocked && group ? 'One item is outside Cedar. The entire selection remains unchanged.' :
          blocked ? 'Order B was excluded. The permitted items went through separately.' :
            'The selected orders all belong to Cedar.') : count ? 'Run the selection to see which orders change.' : 'Select an order first.'}
      </p>
    </div>
  )
}

const mockPhotos = [
  { route: 'Catalogue → Approved supplier', use: true, why: 'The photo passed the destination, type and size checks.' },
  { route: 'Catalogue → New supplier', use: false, why: 'Stop at the redirect. No connection to the new supplier is approved.' },
  { route: 'Catalogue → Approved supplier', use: false, why: 'The route is allowed, but the file exceeds the size limit. Discard the result.' },
]

export function ApprovedPhoto() {
  const [which, select] = useState(1)
  const photo = mockPhotos[which]!
  return (
    <div className="card-demo" data-testid="approved-photo">
      <p className="font-bold">The shop can display one approved photo under 2 MB. Try each catalogue delivery.</p>
      <Choice label="Delivery" labels={['Usual · 1 MB', 'Redirect', 'Usual · 3 MB']} index={which} choose={select} />
      <div role="status" aria-atomic className="text-sm">
        <div className="rounded-xl p-3 bg-card flex gap-3 flex-wrap items-center">
          <svg width="82" height="80" viewBox="0 0 82 80" aria-hidden fill="none">
            <rect width="82" height="80" rx="10" fill={photo.use ? 'var(--color-gold-soft-2)' : 'var(--color-paper-2)'} />
            {photo.use ? <g stroke="var(--color-teal-shadow)" strokeWidth="3.5">
              <path d="M56 31Q76 30 70 44Q67 51 55 52" />
              <path d="M17 24H59V48Q59 62 45 62H31Q17 62 17 48Z" fill="var(--color-sky-edge)" />
              <circle cx="38" cy="43" r="8" fill="var(--color-card)" />
            </g> : <g stroke="var(--color-dim)" strokeWidth="3.5">
              <rect x="18" y="20" width="46" height="40" rx="6" />
              <path d="M19 51L32 40L42 50L49 44L62 55" /><circle cx="49" cy="32" r="4" />
            </g>}
          </svg>
          <div className="grow">
            <strong className="block text-lg">Blue mug</strong>
            <p>₹180 · In stock</p>
            <p className="font-bold">{photo.use ? 'Catalogue image' : 'Default image'}</p>
          </div>
        </div>
        <p className="font-extrabold my-1">{photo.route}</p>
        <p>{photo.why}</p>
      </div>
      <p className="mt-2 text-dim text-sm">Local simulation. The exercise makes no requests to suppliers.</p>
    </div>
  )
}

export function UnpackBudget() {
  const [file, choose] = useState(1)
  const [count, run] = useState(0)
  const sizes = [12, 12, 12, 12, [2, 5, 12][file]!]
  const sum = (n: number) => sizes.slice(0, n).reduce((a, b) => a + b, 0)
  const failed = sum(count) > 50
  return (
    <div className="card-demo" data-testid="unpack-budget">
      <p className="font-bold">Publish five files with a combined 50 MB output limit. The first four are 12 MB each.</p>
      <Choice label="Final file" labels={['2 MB', '5 MB', '12 MB']} index={file} choose={i => { choose(i); run(0) }} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p className="font-bold">{failed ? 'Limit reached · partial files cleared' : sum(count) + ' of 50 MB unpacked'}</p>
        <div aria-hidden className="relative my-2 flex rounded-md overflow-hidden h-6 bg-paper-2">
          {sizes.map((size, i) => <span key={i} style={{ width: size / 60 * 100 + '%' }} className={i >= count ? '' :
            failed && i === 4 ? 'bg-wrong-soft' : 'bg-teal-shadow border-e border-card'} />)}
          <i className="absolute inset-y-0 left-[83.333%] border-l-2 border-dashed border-chalk" />
        </div>
        {count === 5 ? failed ? 'The full set needs ' + sum(5) + ' MB. The last file cannot fit. The previous catalogue stays online.' :
          'The complete set fits. The new catalogue can be published after validation.' :
            'File ' + (count + 1) + ' needs ' + sizes[count] + ' MB. There is ' + (50 - sum(count)) + ' MB left.'}
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        <button type="button" className="demo-choice grow" disabled={count === 5} onClick={() => run(count + 1)}>Unpack next</button>
        <button type="button" className="demo-choice grow" onClick={() => run(count === 5 ? 0 : 5)}>{count === 5 ? 'Restart' : 'Unpack all'}</button>
      </div>
      <p className="mt-2 text-dim text-sm">The line marks the limit. The blocks show space requested, including any file refused. No files are created.</p>
    </div>
  )
}
