import { useState } from 'react'

// A fixed public test fixture generated with Web Crypto. The matching private key was discarded.
const notice = 'Platform 3 · 08:15 to Mumbai'
const publicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEwDd5QTQ2wVFhsitdkjGp9MqPi4dEPTWLFSH063YgRDoQJQHxgt7HtN7dbcVJfL9hoiFupEEfUBjqNm7hfW+qOA=='
const signature = 'jsxljxTxuqpfTH6HnnfW7UATE26kp5K9OPU9l5e6JtXERfhTJGU1eeK9HleQSA1wI/OocHm9mRAY23reafZ40Q=='
const decode = (base64: string) => Uint8Array.from(atob(base64), c => c.charCodeAt(0))

export function SignedBoard() {
  const [announcement, type] = useState(notice)
  const [result, show] = useState<'waiting' | 'checking' | 'valid' | 'invalid' | 'unavailable'>('waiting')
  const pending = result === 'checking'
  function edit(text: string) {
    type(text)
    show('waiting')
  }
  async function verify() {
    show('checking')
    try {
      const key = await crypto.subtle.importKey('spki', decode(publicKey),
        { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' },
        key, decode(signature), new TextEncoder().encode(announcement))
      show(ok ? 'valid' : 'invalid')
    } catch {
      show('unavailable')
    }
  }
  return (
    <div className="card-demo" data-testid="signed-board">
      <p className="font-bold">Check the signed announcement. Then change the platform and check again with the same signature.</p>
      <form className="mt-3" onSubmit={e => { e.preventDefault(); if (!pending) void verify() }}>
        <label className="font-bold text-sm">Station announcement
          <textarea rows={2} className="field w-full min-w-0 my-1 text-base" value={announcement} disabled={pending}
            spellCheck={false} autoComplete="off" maxLength={120} onChange={e => edit(e.currentTarget.value)} />
        </label>
        <div className="flex flex-wrap gap-2 my-2">
          <button type="button" className="demo-choice grow" disabled={pending} onClick={() => edit(notice.replace('3', '6'))}>Try platform 6</button>
          <button type="button" className="demo-choice grow" disabled={pending} onClick={() => edit(notice)}>Restore original</button>
        </div>
        <button type="submit" className="btn-cta w-full" aria-disabled={pending}>{pending ? 'Checking…' : 'Verify signature'}</button>
      </form>
      <div role="status" className="my-2 rounded-xl p-3 text-sm font-bold bg-card">
        {result === 'valid' ? 'Verified. The signed text matches. Check the date and version separately before relying on a real notice.' :
          result === 'invalid' ? 'Doesn’t match. The station’s original signature does not verify this text. Keep the last trusted notice.' :
            result === 'unavailable' ? 'Verification unavailable. This needs a browser with Web Crypto on HTTPS or localhost. Leave the notice unverified.' :
              result === 'checking' ? 'Checking the exact text…' : 'Unverified. Use the station’s public key to check this version.'}
      </div>
      <p className="text-dim text-sm">A real Web Crypto check on a fictional notice. The public key and signature come with this exercise. Your edits stay in this tab.</p>
    </div>
  )
}

const options = ['Use a common message', 'Use the same public status', 'Queue the decision for later']
export function PublicReply() {
  const [steps, apply] = useState([true, false, false])
  const [offline, interrupt] = useState(false)
  const [message, status, queue] = steps
  const failed = queue && offline
  return (
    <div className="card-demo" data-testid="public-reply">
      <p className="font-bold">Two visitors ask for help. Make the public replies consistent and keep the email private.</p>
      <fieldset className="my-2">
        <legend className="sr-only">Recovery flow changes</legend>
        {options.map((option, i) =>
          <label className="flex min-h-11 items-center gap-2 text-sm cursor-pointer font-bold" key={option}>
            <input type="checkbox" checked={steps[i]} className="size-5 shrink-0 accent-teal-shadow"
              onChange={() => apply(steps.map((v, n) => i === n ? !v : v))} />
            {option}
          </label>)}
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold cursor-pointer border-t border-sky-edge">
          <input type="checkbox" disabled={!queue} checked={!!queue && offline} className="size-5 shrink-0 accent-teal-shadow"
            onChange={e => interrupt(e.currentTarget.checked)} />
          Take the queue offline
        </label>
      </fieldset>
      <div role="status" aria-atomic className="text-sm">
        <div className="grid grid-cols-2 gap-1">
          {['Member', 'Visitor'].map((label, i) => (
            <div className="rounded-xl bg-card p-2" key={label}>
              <strong>{label}</strong>
              <p className="font-mono font-bold my-1">{failed ? 503 : !i || status ? 202 : 404} · {failed ? 40 : queue ? 45 : i ? 15 : 345} ms</p>
              <p>{failed ? 'Try again later.' : message ? 'Check your inbox if registered.' : i ? 'No account.' : 'Member found.'}</p>
            </div>
          ))}
        </div>
        <p className="font-bold mt-2">{failed ? 'Neither job was accepted. Everyone sees the same retry message.' :
          !message ? 'The words reveal membership.' : !status ? 'The words match, but the public statuses still differ.' :
            !queue ? 'The public handler still waits for mail on just one path.' :
              'Both jobs are accepted. Only the member gets a message from the private worker.'}</p>
      </div>
      <p className="text-sm text-dim mt-2">Illustrative timings. A similar public path can still vary in duration.</p>
    </div>
  )
}
