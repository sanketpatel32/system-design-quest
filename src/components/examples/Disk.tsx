import { useState } from 'react'

const saves = ['Write the temporary file', 'Sync its contents', 'Rename it over settings', 'Sync the directory']
export function SaveFile() {
  const [step, save] = useState(0)
  const [failed, fail] = useState(false)
  const [cut, power] = useState(false)
  const error = step >= 2 && failed
  const published = step >= 3 && !error
  const durable = step === 4 && !error
  return (
    <div className="card-demo" data-testid="file-save">
      <p className="font-bold">The app has settings v1. Choose how far to save v2, then cut the power. Can the app promise v2 will come back?</p>
      <ol className="grid gap-1 mt-3">
        {saves.map((label, i) =>
          <li key={label}><button type="button" className="demo-choice w-full text-start" aria-pressed={step === i + 1}
            onClick={() => { save(i + 1); power(false) }} disabled={failed && i >= 2}>
            {i + 1}. {label}
          </button></li>)}
      </ol>
      <label className="my-1 flex gap-2 items-center min-h-11 cursor-pointer text-sm font-bold">
        <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={failed}
          onChange={e => { fail(e.currentTarget.checked); if (step > 2) save(2); power(false) }} />
        Simulate a failed file sync at step 2
      </label>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>New reads before power loss · {published ? 'v2' : 'v1'}</p>
        <p>{error ? 'File sync failed. The app stops before replacing v1.' :
          durable ? 'The file and its directory have both been synced.' :
            published ? 'The new name is visible. Its directory change still needs a sync.' :
              step === 2 ? 'The temporary file is durable. Its contents are still separate.' : 'The original settings are still in place.'}</p>
        {cut && <strong className="block mt-2">After restart · {durable ? 'v2 is durable.' :
          published ? 'v2 is not guaranteed at this path.' : 'The app still opens v1.'}</strong>}
      </div>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => power(!cut)}>
        {cut ? 'Back to the save' : 'Cut power and restart'}
      </button>
      <p className="text-sm mt-2 text-dim">One Linux directory, an already durable v1 and storage that honours sync requests. Each step includes the earlier ones.</p>
    </div>
  )
}

export function Names() {
  const [refs, toggle] = useState([true, true, true])
  const links = Number(refs[0]) + Number(refs[1])
  const used = links > 0 || refs[2]
  return (
    <div className="card-demo" data-testid="inode-demo">
      <p className="font-bold">A 40 GB log has two names, one open writer and a shortcut to the first name. Remove references until the data can go.</p>
      <fieldset className="my-2">
        <legend className="text-sm font-extrabold">Keep these references to inode 42</legend>
        {['app.log · original name', 'saved.log · hard link', 'Open writer · descriptor 7'].map((label, i) =>
          <label key={i} className="flex min-h-11 gap-2 items-center font-bold text-sm cursor-pointer">
            <input className="size-5 shrink-0 accent-teal-shadow" type="checkbox" checked={refs[i]}
              onChange={() => toggle(refs.map((value, n) => n === i ? !value : value))} />
            {label}
          </label>)}
      </fieldset>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p>Symbolic link → app.log · {refs[0] ? 'Works' : 'Broken'}</p>
        <p>Hard link count · {links}</p>
        <strong className="block mt-2">{used ? '40 GB still in use' : '40 GB available for reuse'}</strong>
        {links ? 'A directory entry still names the log.' : used ?
          'The last name is gone. The writer still has an open file.' : 'No name or writer needs the data. The shortcut alone cannot keep it.'}
      </div>
      <p className="text-sm mt-2 text-dim">Each selection replays the scenario from the start. Assume no snapshots, mappings or other references.</p>
    </div>
  )
}

const paths = [
  { method: 'read + write', steps: ['Page cache', 'App buffer', 'Socket'], copies: 2 },
  { method: 'mmap + write', steps: ['Mapped file page', 'Socket'], copies: 1 },
  { method: 'sendfile', steps: ['File in kernel', 'Socket'], copies: 0 },
]

export function SendFile() {
  const [path, choose] = useState(0)
  const [size, transfer] = useState(2)
  const selected = paths[path]!
  return (
    <div className="card-demo" data-testid="sendfile-demo">
      <p className="font-bold">Send an unchanged video. Count full copies into and out of application memory in a simplified Linux transfer.</p>
      <fieldset className="my-2">
        <legend className="font-bold text-sm">Transfer method</legend>
        <div className="flex flex-wrap gap-1 mt-1">
          {paths.map((p, i) => <button type="button" key={i} className="demo-choice grow"
            aria-pressed={path === i} onClick={() => choose(i)}>{p.method}</button>)}
        </div>
      </fieldset>
      <fieldset className="mb-3">
        <legend className="text-sm font-bold">File size</legend>
        <div className="flex gap-1 flex-wrap mt-1">
          {[1, 2, 8].map(n => <button key={n} type="button" className="demo-choice grow" aria-pressed={size === n}
            onClick={() => transfer(n)}>{n} GB</button>)}
        </div>
      </fieldset>
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        <p>{selected.steps.join(' → ')}</p>
        <strong className="block my-1">{size * selected.copies} GB copied across the app boundary</strong>
        {path === 0 ? 'Read into an app buffer, then write the bytes back to the kernel.' :
          path === 1 ? 'The mapped page avoids the first copy. An ordinary socket write can still copy the bytes.' :
            'The file stays on the kernel path. The device and kernel may still move or copy data internally.'}
      </div>
    </div>
  )
}
