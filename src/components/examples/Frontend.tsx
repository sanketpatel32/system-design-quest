import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const widths = [360, 720, 1080, 1440]

type State = 'Idle' | 'Sending' | 'Failed' | 'Sent'
const events = ['Submit', 'Success', 'Failure', 'Retry'] as const
type Signal = typeof events[number]
const transitions: Record<State, Partial<Record<Signal, State>>> = {
  Idle: { Submit: 'Sending' },
  Sending: { Success: 'Sent', Failure: 'Failed' },
  Failed: { Retry: 'Sending' },
  Sent: {},
}

export function StateMachine() {
  const [history, send] = useState<Signal[]>([])
  let current: State = 'Idle'
  let requests = 0
  let summary = 'Start with Submit.'
  for (const signal of history) {
    const next: State | undefined = transitions[current][signal]
    if (next === 'Sending') requests++
    summary = next ? `${signal} moved the form from ${current} to ${next}.` : `${current} ignores ${signal}. Nothing changes.`
    if (next) current = next
  }
  return (
    <div className="card-demo" data-testid="machine-demo">
      <p className="font-bold">Submit twice. Then try Failure, Retry and Success.</p>
      <div className="bg-card rounded-xl my-2 p-3" role="status" aria-atomic="true">
        <div className="flex flex-wrap justify-between font-extrabold">
          <span className="text-teal-shadow">{current}</span><span>Requests · {requests}</span>
        </div>
        <p className="my-1 text-sm font-semibold min-h-11">{summary}</p>
        <p className="text-sm text-dim font-bold">{current === 'Failed' ? 'Error · Couldn’t send' : current === 'Sent' ? 'Receipt · Message sent' : 'No error or receipt'}</p>
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Send a form event">
        {events.map(signal => (
          <button type="button" key={signal} className="demo-choice" onClick={() => send([...history, signal])}>{signal}</button>
        ))}
      </div>
      <div className="flex justify-between text-sm">
        <button type="button" disabled={!history.length} className="btn-text text-teal" onClick={() => send(history.slice(0, -1))}>Undo</button>
        <button type="button" disabled={!history.length} className="btn-text text-teal" onClick={() => send([])}>Start over</button>
      </div>
    </div>
  )
}

export function EventLoop() {
  const [micro, setMicro] = useState(false)
  const [output, log] = useState<string[]>([])
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function run() {
    window.clearTimeout(timer.current)
    const lines = ['Start']
    const stamp = (name: string) => {
      lines.push(name)
      log([...lines])
    }
    if (micro) queueMicrotask(() => stamp('A'))
    else timer.current = window.setTimeout(() => stamp('A'), 0)
    Promise.resolve().then(() => stamp('B'))
    stamp('End')
  }
  return (
    <div className="card-demo" data-testid="loop-demo">
      <p className="font-bold mb-2">Schedule A first. Will it print before B?</p>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Schedule A as">
        {['0 ms timer', 'Microtask'].map((label, i) => (
          <button type="button" key={label} className="demo-choice" aria-pressed={micro === !!i}
            onClick={() => { window.clearTimeout(timer.current); setMicro(!!i); log([]) }}>{label}</button>
        ))}
      </div>
      <ol className="my-3 bg-card rounded-xl p-3 list-decimal ps-8 font-mono text-sm">
        <li>Print Start</li>
        <li>Queue {micro ? 'microtask' : 'timer'} A</li>
        <li>Queue promise callback B</li>
        <li>Print End</li>
      </ol>
      <button className="demo-choice w-full" type="button" onClick={run}>Run in this browser</button>
      <p role="status" className="mt-3 text-center font-display text-teal-shadow min-h-7">
        {output.length ? output.join(' → ') : 'Waiting for a run'}
      </p>
    </div>
  )
}

export function Propagation() {
  const [stop, block] = useState(false)
  const [cancel, skip] = useState(false)
  const [log, record] = useState<string[]>([])
  const add = (line: string) => record(lines => [...lines, line])
  return (
    <div className="card-demo" data-testid="propagation-demo">
      <p className="font-bold mb-2">Change what Save does, then press it to trace the events. This form stays on the page.</p>
      <label className="flex items-center gap-2 min-h-11 font-bold text-sm">
        <input type="checkbox" checked={stop} onChange={e => { block(e.currentTarget.checked); record([]) }} />Stop the click from bubbling
      </label>
      <label className="flex items-center gap-2 min-h-11 font-bold text-sm">
        <input type="checkbox" checked={cancel} onChange={e => { skip(e.currentTarget.checked); record([]) }} />Cancel the button’s default action
      </label>
      <form className="p-3 rounded-xl bg-card" onSubmit={e => { e.preventDefault(); add('Form submit') }}
        onClickCapture={() => record(['Form capture'])} onClick={() => add('Form bubble')}>
        <button className="demo-choice w-full" type="submit" onClick={e => {
          add('Save click')
          if (stop) e.stopPropagation()
          if (cancel) e.preventDefault()
        }}>Save</button>
      </form>
      <p role="status" className="mt-2 text-sm font-extrabold text-teal-shadow">
        {log.length ? log.join(' → ') : 'Waiting for a click'}
      </p>
    </div>
  )
}

const items = ['Tea', 'Idli', 'Dosa']

export function FocusExample() {
  const [cart, setCart] = useState(items)
  const [item, setItem] = useState('')
  const [status, announce] = useState('')
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const moveTo = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (item && !dialog.current?.open) dialog.current?.showModal()
  }, [item])
  useLayoutEffect(() => {
    if (moveTo.current === null) return
    const buttons = list.current!.querySelectorAll('button')
    const next = buttons[Math.min(moveTo.current, buttons.length - 1)] ?? heading.current
    next?.focus()
    moveTo.current = null
  }, [cart])
  function closeDialog() {
    setItem('')
    dialog.current?.close()
  }
  function remove() {
    closeDialog()
    moveTo.current = cart.indexOf(item)
    setCart(cart.filter(name => name !== item))
    announce(item + ' removed. ' + (cart.length === 1 ? 'The basket is empty.' : (cart.length - 1) + ' left.'))
  }
  return (
    <div className="card-demo" data-testid="focus-demo">
      <h3 ref={heading} tabIndex={-1} className="font-extrabold">Practice basket</h3>
      <p className="my-2 text-sm">Remove Idli. Try Escape first, then confirm. Where does focus land?</p>
      <ul className="grid gap-1.5" ref={list}>
        {cart.map(name => (
          <li className="flex justify-between items-center font-bold rounded-xl bg-card ps-3 pe-1" key={name}>
            {name}
            <button className="btn-text text-sm text-teal" type="button" aria-label={'Remove ' + name}
              onClick={e => {
                e.currentTarget.focus({ preventScroll: true })
                setItem(name)
              }}>Remove</button>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-2 font-bold text-sm">{status}</p>
      <button type="button" className="btn-text text-sm text-teal" disabled={cart.length === items.length}
        onClick={() => { moveTo.current = 0; setCart(items); announce('All three items restored.') }}>Reset basket</button>
      <dialog ref={dialog} className="confirm-dialog" aria-labelledby={id} onCancel={() => setItem('')}>
        <h3 id={id} className="font-display text-xl">Remove {item} from this basket?</h3>
        <div className="mt-4 flex gap-3 flex-wrap">
          <button type="button" className="btn-quiet" onClick={closeDialog}>Keep it</button>
          <button type="button" className="btn-danger" onClick={remove}>Remove {item}</button>
        </div>
      </dialog>
    </div>
  )
}

export function PhoneFit() {
  const [scroll, move] = useState(0)
  const [large, enlarge] = useState(false)
  const id = useId()
  const bottom = 348 + (large ? 24 : 0) - scroll
  const hidden = Math.max(0, bottom - 316)
  return (
    <div className="card-demo" data-testid="phone-fit-demo">
      <p className="text-sm font-bold">Move the form up until the whole error fits above the order bar.</p>
      <div className="mt-2 mx-auto border-2 border-chalk bg-card max-w-64 rounded-xl overflow-hidden text-sm" aria-hidden>
        <div className="relative h-52 overflow-hidden">
          <div className="absolute inset-x-3" style={{ bottom: 380 - bottom }}>
            <div className="text-dim font-bold mb-1">Postcode</div>
            <div className="border-2 rounded-lg border-focus p-2 font-bold">0210</div>
            <div className="text-wrong-ink font-bold leading-6">Enter five digits.{large && <><br />Keep the first zero.</>}</div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-16 grid place-items-center bg-teal-shadow text-card font-bold">Order bar · 64 px</div>
        </div>
        <div className="bg-rail p-2 text-center font-bold">Keyboard</div>
      </div>
      <label className="block font-bold mt-3 text-sm" htmlFor={id}>Move up · {scroll} px</label>
      <input type="range" id={id} min="0" max="80" step="8" value={scroll} aria-valuetext={scroll + ' pixels'}
        className="sdq-range block w-full" style={{ '--fill': scroll / 80 * 100 + '%' } as React.CSSProperties}
        onChange={e => move(e.currentTarget.valueAsNumber)} />
      <label className="flex items-center gap-2 min-h-11 text-sm font-bold">
        <input type="checkbox" checked={large} onChange={e => enlarge(e.currentTarget.checked)} />Try a two-line error
      </label>
      <p role="status" className="font-extrabold text-sm">
        Error ends at {bottom} px. {hidden ? `Move it up at least ${hidden} px more.` : `Visible with ${316 - bottom} px to spare.`}
      </p>
    </div>
  )
}

export function ToggleExample() {
  const [pressed, toggle] = useState(false)
  return (
    <div className="card-demo" data-testid="toggle-demo">
      <p className="font-bold text-sm">Tab to this button and press Space or Enter. You can also tap it.</p>
      <button type="button" className="demo-choice flex items-center justify-center gap-2 my-3 w-full"
        aria-pressed={pressed} onClick={() => toggle(!pressed)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill={pressed ? 'currentColor' : 'none'} stroke="currentColor"
          strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d="M5 3h14v18l-7-4-7 4Z" />
        </svg>
        Save this train
      </button>
      <dl className="rounded-xl bg-card p-3 text-sm font-bold grid grid-cols-[auto_1fr] gap-2">
        <dt className="text-dim">Role</dt><dd>Button</dd>
        <dt className="text-dim">Name</dt><dd>Save this train</dd>
        <dt className="text-dim">State</dt><dd role="status">{pressed ? 'Pressed · saved' : 'Not pressed'}</dd>
      </dl>
      <p className="mt-2 text-sm font-semibold">Only the state changes. The name stays the same each time.</p>
    </div>
  )
}

export function ValidationExample() {
  const id = useId()
  const [route, setRoute] = useState('Pune to Mumbai')
  const [count, setCount] = useState('8')
  const [invalidAttempts, reject] = useState(0)
  const [message, show] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const error = invalidAttempts > 0
  useLayoutEffect(() => {
    if (invalidAttempts) field.current?.focus()
  }, [invalidAttempts])
  return (
    <form className="card-demo grid gap-2" data-testid="validation-demo" noValidate onSubmit={event => {
      event.preventDefault()
      if (!field.current?.validity.valid) {
        reject(invalidAttempts + 1)
        return
      }
      show(`Ready to check seats for ${count} on the ${route} route.`)
    }}>
      <p className="font-bold text-sm">Try the form as it is, then fix the error. No booking will be sent.</p>
      <label htmlFor={id + '-route'} className="font-extrabold text-sm">Route</label>
      <select id={id + '-route'} className="field w-full min-w-0" value={route}
        onChange={e => { setRoute(e.currentTarget.value); show('') }}>
        <option>Pune to Mumbai</option>
        <option>Jaipur to Delhi</option>
      </select>
      <label htmlFor={id} className="font-extrabold text-sm">Passengers</label>
      <input id={id} ref={field} required type="text" inputMode="numeric" autoComplete="off" className="field w-full min-w-0"
        aria-invalid={error} aria-describedby={error ? id + '-error' : undefined} pattern="[1-6]" value={count}
        onChange={e => {
          setCount(e.currentTarget.value)
          if (e.currentTarget.validity.valid) reject(0)
          show('')
        }} />
      {error && <p className="text-wrong-ink font-bold text-sm" role="alert" id={id + '-error'}>Enter a number from 1 to 6.</p>}
      <button type="submit" className="demo-choice">Check seats</button>
      <p role="status" className="font-bold text-sm">{message}</p>
    </form>
  )
}

export function ImageSlot() {
  const [width, resize] = useState(360)
  const [ratio, choose] = useState(3)
  const target = width * ratio
  const pick = widths.find(w => w >= target) ?? widths.at(-1)!
  const id = useId()
  return (
    <div className="card-demo" data-testid="slot-demo">
      <label htmlFor={id} className="font-extrabold">Image slot · {width} CSS px</label>
      <input id={id} type="range" className="sdq-range block w-full" min="120" max="600" step="20" value={width}
        style={{ '--fill': (width - 120) / 480 * 100 + '%' } as React.CSSProperties}
        aria-valuetext={width + ' CSS pixels'} onChange={e => resize(e.currentTarget.valueAsNumber)} />
      <div role="group" aria-label="Device pixel ratio" className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map(n =>
          <button type="button" key={n} className="demo-choice" aria-pressed={ratio === n} onClick={() => choose(n)}>{n}×</button>)}
      </div>
      <div className="my-3 grid gap-2 font-bold text-sm" aria-hidden>
        {widths.map(w => <div key={w} className="flex items-center gap-2">
          <span className="w-12 shrink-0 font-mono text-end">{w}w</span>
          <span className="flex-1"><span className={`block rounded-md h-4 ${w === pick ? 'bg-teal-shadow' : 'bg-sky-edge-soft'}`}
            style={{ width: w / widths.at(-1)! * 100 + '%' }} /></span>
          <span className="min-w-5 text-teal-shadow">{w === pick && '✓'}</span>
        </div>)}
      </div>
      <p role="status" className="font-extrabold tabular-nums">
        {width} × {ratio} = {fmt(target)} px. {target > pick
          ? `The largest file, ${pick}w, is ${fmt(target - pick)} px short.`
          : `Try the ${pick}w file.`}
      </p>
      <p className="mt-1 text-sm text-dim font-semibold">This model picks the smallest file wide enough, or the largest available. Browsers can also consider network conditions.</p>
    </div>
  )
}

const locales = { 'en-IN': 'English (India)', 'fr-FR': 'French', 'ar-EG': 'Arabic', 'ja-JP': 'Japanese' }

export function LocaleExample() {
  const [locale, choose] = useState<keyof typeof locales>('en-IN')
  const [count, setCount] = useState(2)
  const form = new Intl.PluralRules(locale).select(count)
  const numbers = new Intl.NumberFormat(locale)
  const rtl = locale === 'ar-EG'
  return (
    <div className="card-demo" data-testid="locale-demo">
      <p className="font-extrabold mb-2">Keep the same numbers. Change the locale.</p>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Choose a locale">
        {(Object.keys(locales) as (keyof typeof locales)[]).map(key =>
          <button type="button" className="demo-choice" key={key} aria-pressed={locale === key} onClick={() => choose(key)}>{locales[key]}</button>)}
      </div>
      <p className="font-bold text-sm mt-3 mb-1">Message count</p>
      <div role="group" className="flex flex-wrap gap-1" aria-label="Message count">
        {[0, 1, 2, 3, 11, 100].map(n =>
          <button key={n} className="demo-choice grow min-w-11" type="button" aria-pressed={n === count} onClick={() => setCount(n)}>{n}</button>)}
      </div>
      <div role="status" aria-atomic="true" className="rounded-xl bg-card p-3 font-bold text-sm mt-3">
        <span className="text-dim">Example number · {locale}</span>
        <p dir={rtl ? 'rtl' : 'ltr'} lang={locale} className="text-xl font-extrabold py-1">{numbers.format(1234567.8)}</p>
        <p>{count} selects the <b className="font-mono text-teal-shadow">{form}</b> form.</p>
        <p>{rtl ? 'Right to left' : 'Left to right'}</p>
      </div>
      <p className="mt-2 text-sm font-semibold">Try 0 in French, then 2 and 11 in Arabic. The form tells the app which translation to use.</p>
    </div>
  )
}
