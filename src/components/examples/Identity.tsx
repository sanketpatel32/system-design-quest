import { useState } from 'react'

/** All session and policy values here belong to the fictional orders service. */
export function Sessions() {
  const [shared, share] = useState(false)
  const [active, signIn] = useState(true)
  const [message, setMessage] = useState('A signed the customer in. Send the next request to B.')
  return (
    <div className="card-demo" data-testid="sessions-demo">
      <p className="font-bold">One browser, two app servers</p>
      <div className="grid grid-cols-2 gap-2 my-2" role="group" aria-label="Where the session lives">
        {['A’s memory', 'Shared store'].map((name, i) =>
          <button key={name} type="button" className="demo-choice" aria-pressed={shared === !!i}
            onClick={() => { share(!!i); signIn(true); setMessage('New sign-in on A. Try B, then restart A.') }}>{name}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {['A', 'B'].map((node, i) => {
          const found = active && (shared || i === 0)
          return (
            <div key={node} className="grid gap-1 p-2 rounded-xl text-center bg-card font-bold">
              <p>Server {node}</p>
              <span className={'text-sm ' + (found ? 'text-right-ink' : 'text-wrong-ink')}>{found ? 'Can find it' : 'No session'}</span>
              <button type="button" className="demo-choice" onClick={() =>
                setMessage(node + (found ? ' recognises the signed-in customer.' : ' asks the customer to sign in.'))}>Ask {node}</button>
            </div>
          )
        })}
      </div>
      <p role="status" className="mt-2 min-h-16 font-bold text-sm">{message}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="demo-choice" disabled={!active} onClick={() => {
          if (!shared) signIn(false)
          setMessage(shared ? 'A restarted. The session is still in the shared store.' : 'A restarted. Its private session record is gone.')
        }}>Restart A</button>
        <button type="button" className="demo-choice" onClick={() => {
          signIn(!active)
          setMessage(active ? 'The service revoked the session. Try either server now.' : 'A signed the customer in again.')
        }}>{active ? 'Revoke session' : 'Sign in on A'}</button>
      </div>
      <p className="mt-2 text-sm text-dim">This model uses current reads with no local copies. Choosing a store starts a new sign-in.</p>
    </div>
  )
}

const roles = ['Viewer', 'Support', 'Finance']

export function RefundPolicy() {
  const [role, select] = useState(1)
  const [amount, change] = useState(8000)
  const [assigned, assign] = useState(true)
  const refusal = !assigned ? 'The order belongs to a different branch.' :
    role === 0 ? 'Viewers can inspect orders but cannot refund them.' :
    role === 1 && amount > 5000 ? 'Support can refund up to ₹5,000. Refer this one to Finance.' : null
  return (
    <div className="card-demo" data-testid="refund-demo">
      <p className="font-extrabold">Who can approve the refund for order 88?</p>
      <p className="text-sm mt-1">The example policy requires a branch match. Support has a ₹5,000 limit. Finance can approve either amount.</p>
      <div className="flex gap-1 flex-wrap my-2" role="group" aria-label="Staff role">
        {roles.map((label, i) =>
          <button type="button" className="demo-choice grow" key={label} aria-pressed={role === i} onClick={() => select(i)}>{label}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Refund amount">
        {[5000, 8000].map(n =>
          <button type="button" className="demo-choice" key={n} aria-pressed={amount === n} onClick={() => change(n)}>₹{n.toLocaleString('en-IN')}</button>)}
      </div>
      <label className="flex gap-2 items-center min-h-11 text-sm font-bold cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={assigned} onChange={e => assign(e.currentTarget.checked)} />
        Order belongs to this branch
      </label>
      <div className="rounded-xl p-3 bg-card text-sm font-semibold" role="status" aria-atomic="true">
        <p>Signed in · {roles[role]}</p>
        <strong className={refusal ? 'text-wrong-ink' : 'text-right-ink'}>{refusal ? 'Refund denied' : 'Refund allowed'}</strong>
        <p>{refusal ?? 'The branch, role and amount all meet the policy.'}</p>
      </div>
    </div>
  )
}

const fields = ['name', 'photo', 'bio', 'email', 'staffNote']
const views = [
  { name: 'Public card', required: ['name', 'photo'], rule: 'Show the name and photo to shoppers.' },
  { name: 'Owner profile', required: ['name', 'photo', 'bio', 'email'], rule: 'Show the owner their name, photo, bio and email.' },
]

export function FieldPolicy() {
  const [view, select] = useState(0)
  const [picked, edit] = useState(['name', 'email'])
  const { rule, required } = views[view]!
  const missing = required.filter(key => !picked.includes(key))
  const extra = picked.filter(key => !required.includes(key))
  return (
    <div className="card-demo" data-testid="fields-demo">
      <p className="font-extrabold">Build a response for the selected reader</p>
      <div className="grid grid-cols-2 gap-2 mt-2 mb-3" role="group" aria-label="Choose a view">
        {views.map((item, i) => <button key={item.name} type="button" className="demo-choice" aria-pressed={view === i}
          onClick={() => select(i)}>{item.name}</button>)}
      </div>
      <p className="text-sm font-bold">{rule}</p>
      <div className="flex flex-wrap gap-x-4 my-1">
        {fields.map(key => {
          const checked = picked.includes(key)
          return <label key={key} className="flex items-center min-h-11 cursor-pointer gap-2 font-mono text-sm">
            <input type="checkbox" className="size-5 accent-teal-shadow" checked={checked}
              onChange={() => edit(checked ? picked.filter(k => k !== key) : [...picked, key])} />{key}
          </label>
        })}
      </div>
      <div className="bg-card rounded-xl p-3 font-bold text-sm" role="status" aria-atomic="true">
        <p className="mb-2 font-mono">{'{ ' + picked.join(', ') + ' }'}</p>
        {extra.length > 0 && <p className="text-wrong-ink">Remove · {extra.join(', ')}</p>}
        {missing.length > 0 && <p>Missing · {missing.join(', ')}</p>}
        {!extra.length && !missing.length && <strong className="text-right-ink">Exact match for this view.</strong>}
      </div>
    </div>
  )
}
