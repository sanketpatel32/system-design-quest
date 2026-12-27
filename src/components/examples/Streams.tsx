import { useState } from 'react'

export function FileLimit() {
  const [jobs, attempt] = useState(0)
  const [safe, close] = useState(false)
  const [live, hold] = useState(1)
  const spare = 10 - 4 - 2 * live
  const leaked = safe ? 0 : Math.min(jobs, spare)
  const free = spare - leaked
  return (
    <div className="card-demo" data-testid="file-limit">
      <p className="font-bold">A proxy has ten slots. Four are in use before anyone connects. Each client needs two more. What happens after a failed upload?</p>
      <div className="flex items-center flex-wrap gap-2 mt-2">
        <p className="font-extrabold text-sm">Clients</p>
        {[1, 2, 3].map(n => <button type="button" className="demo-choice grow min-w-11" aria-pressed={live === n}
          key={n} onClick={() => hold(n)}>{n}</button>)}
      </div>
      <label className="min-h-11 my-1 text-sm font-bold flex items-center gap-2 cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={safe}
          onChange={e => close(e.currentTarget.checked)} />
        Replay with files closed on error
      </label>
      <div className="rounded-xl p-3 bg-card text-sm" role="status" aria-atomic>
        <strong>{10 - free} used · {free} free · {leaked} leaked</strong>
        <ol className="my-2 grid grid-cols-5 gap-1" aria-label="File descriptors by number">
          {Array.from({ length: 10 }, (_, n) => {
            const name = n < 4 ? 'Base' : n < 4 + 2 * live ? 'Link' : n < 10 - free ? 'Leak' : 'Free'
            return <li className={'rounded-md text-center font-extrabold p-0.5 ' +
              (name === 'Free' ? 'bg-paper-2' : name === 'Leak' ? 'bg-wrong-wash text-wrong-ink' :
                name === 'Link' ? 'bg-teal-shadow text-card' : 'bg-sky-wash')} key={n}>
              {n}<span className="block text-xs">{name}</span>
            </li>
          })}
        </ol>
        <p>{jobs} failed uploads · {free ? safe ? 'The next upload can reuse its file slot.' : 'Try another upload.' :
          'The next open will fail with EMFILE.'}</p>
      </div>
      <button type="button" className="demo-choice w-full mt-2" disabled={!free} onClick={() => attempt(jobs + 1)}>Fail an upload</button>
      <p className="text-sm mt-2 text-dim">Changing the client count reruns the same attempts. Each upload needs one temporary file.</p>
    </div>
  )
}

type State = { sent: number; processed: number; read: number }
const empty = { sent: 0, processed: 0, read: 0 }

function Pipe({ label, count, start }: { label: string; count: number; start: number }) {
  return (
    <div className="flex items-center flex-wrap gap-1">
      <span className="grow font-bold">{label} · {count}/2</span>
      {[1, 2].map(n => <span key={n} aria-hidden className={'grid place-items-center rounded-lg size-8 font-extrabold ' +
        (count >= n ? 'text-card bg-teal-shadow' : 'bg-paper-2')}>{count >= n ? start + n : '·'}</span>)}
    </div>
  )
}

export function Pipes() {
  const [history, change] = useState<State[]>([empty])
  const state = history.at(-1)!
  const { sent, processed, read } = state
  const input = sent - processed
  const output = processed - read
  const stuck = sent < 6 && input === 2 && output === 2
  const move = (key: keyof State) => change([...history, { ...state, [key]: state[key] + 1 }])
  return (
    <div className="card-demo" data-testid="pipe-demo">
      <p className="font-bold">Send six frames to a converter and read six results. Each pipe holds two frames. The converter needs a free output slot to take an input.</p>
      <div className="rounded-xl my-3 p-3 text-sm bg-card space-y-2" role="status" aria-atomic>
        <Pipe label="To converter" count={input} start={processed} />
        <Pipe label="Back to app" count={output} start={read} />
        <strong className="block">Sent {sent} · Converted {processed} · Read {read}</strong>
        <p>{stuck ? 'Both pipes are full. Waiting to send everything before reading would stall both sides.' :
          read === 6 ? 'All six frames arrived in order. Neither pipe needed a bigger buffer.' :
            output === 2 ? 'Read a result to make room for the converter.' :
              input === 2 ? 'The input pipe is full. Let the converter take a frame.' :
                sent === 6 ? 'Finish the conversions and read the remaining results.' : 'You can send another frame.'}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        <button className="demo-choice grow" type="button" disabled={input === 2 || sent === 6} onClick={() => move('sent')}>Send</button>
        <button className="demo-choice grow" type="button" disabled={!input || output === 2} onClick={() => move('processed')}>Convert</button>
        <button className="demo-choice grow" type="button" disabled={!output} onClick={() => move('read')}>Read</button>
      </div>
      <div className="flex flex-wrap justify-between font-bold text-sm">
        <button type="button" className="btn-text text-teal !px-0" onClick={() => change([empty, { sent: 4, processed: 2, read: 0 }])}>Load the stall</button>
        <button type="button" className="btn-text text-teal !px-0" disabled={history.length < 2} onClick={() => change(history.slice(0, -1))}>Undo</button>
      </div>
    </div>
  )
}

export function Readiness() {
  const [arrived, deliver] = useState(1)
  const [read, take] = useState(0)
  const [edge, trigger] = useState(true)
  const [waiting, sleep] = useState(false)
  const messages = ['BO', 'OK', '!']
  const unread = arrived - read
  const ready = unread > 0 && (!edge || !waiting)
  const complete = read === messages.length
  return (
    <div className="card-demo" data-testid="readiness-demo">
      <p className="font-bold">A request ends at the exclamation mark in BOOK! Read it from a non-blocking socket, two bytes at a time.</p>
      <label className="min-h-11 text-sm font-bold flex gap-2 items-center my-1 cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={edge}
          onChange={e => { trigger(e.currentTarget.checked); sleep(false) }} />
        Notify on new data only
      </label>
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p>Unread bytes · <code>{messages.slice(read, arrived).join('') || 'None'}</code></p>
        <p>App has · <code>{messages.slice(0, read).join('') || 'Nothing'}</code></p>
        <strong className="block mt-2">{complete ? 'Request complete' : ready ? 'Readiness reported' :
          unread ? 'Unread bytes, no fresh notification' : 'No bytes available yet'}</strong>
        <p>{complete ? 'The handler can now process the booking.' :
          ready ? 'Try a read. The message may still be incomplete.' :
            unread ? 'Waiting again can stall. Keep reading until you would block or the message is complete.' :
              'A read now would return EAGAIN. Wait for more data.'}</p>
      </div>
      <div className="mt-2 flex gap-1 flex-wrap">
        <button type="button" className="demo-choice grow" disabled={!unread} onClick={() => { take(read + 1); sleep(true) }}>Read up to 2</button>
        <button type="button" className="demo-choice grow" disabled={arrived === 3} onClick={() => { deliver(3); sleep(false) }}>Deliver OK!</button>
      </div>
      <p className="mt-2 text-sm text-dim">One client and one reader. Each delivery produces a single notification in this simplified edge-triggered trace.</p>
    </div>
  )
}
