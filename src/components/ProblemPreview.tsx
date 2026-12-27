import type { Problem } from '../content/types'
import { PlayerDisplay } from './art/PlayerDisplay'
import { packedMB } from '../lib/interactive/experiments'

export function StationBoard({ values, config }: {
  values: string[]
  config: Extract<Problem['experiment'], { kind: 'pack' }>
}) {
  const size = packedMB(values)
  const over = size > config.capacity
  const ready = !over && config.required.every(i => values[i] !== 'Omitted')
  const status = over ? 'Too big' : ready ? '08:15 · Pune' : values[0] === 'Omitted' ? 'App missing' : 'Fonts missing'
  return (
    <div className="station-board" data-testid="station-board">
      <svg aria-hidden className="shrink-0" viewBox="0 0 113 76" width="104" fill="none" strokeWidth="2.5" strokeLinejoin="round" stroke="#223854">
        <path d="M18 14h62M36 26l9-12-13-9h27" strokeLinecap="round" />
        <path d="M2 69H108M14 74l4-5m12 5 4-5m13 5 4-5m13 5 4-5m13 5 4-5" strokeLinecap="round" />
        {[24, 72].map(x => <circle key={x} cx={x} cy="62" r="6" fill="#7C91A6" />)}
        <path d="M7 28q0-6 6-6h50c15 0 39 20 39 33 0 4-4 6-11 6H10q-3 0-3-4Z" fill="#F9FDFF" />
        <path d="M64 28c8 0 23 12 28 20H74q-5 0-6-4l-7-13q-1-3 3-3ZM14 30h15v15H14zm22 0h15v15H36z" fill="#6AC0E7" />
        <path d="M8 51h55c8 0 9 6 15 6h22q-3 4-11 4H8Z" fill={ready ? '#0C9672' : '#EA714E'} stroke="none" />
        <path d="M7 27v30q0 4 3 4h81q11 0 11-6" />
        <path d="m16 39 6-6m17 8 8-8m21 0 5 10" stroke="#E1F7FC" strokeLinecap="round" />
        <circle cx="90" cy="54" r="2.5" strokeWidth="1.5" fill="#FFD561" />
      </svg>
      <div className="grow">
        <p className="tabular-nums font-extrabold">{size} / {config.capacity} MB</p>
        <div className="bg-rail rounded-full h-2 my-1.5 overflow-hidden" aria-hidden>
          <div className={over ? 'h-full bg-flame-deep' : 'h-full bg-teal-shadow'} style={{ width: Math.min(100, size * 100 / config.capacity) + '%' }} />
        </div>
        <p className="rounded bg-chalk text-card py-1 px-2 text-sm font-mono">{status}</p>
      </div>
    </div>
  )
}

export function Scoreboard({ shot, onShot }: { shot: number; onShot: (i: number) => void }) {
  const runs = [1, 4, 6]
  return (
    <div className="mb-3 rounded-xl bg-card p-2.5">
      <div className="flex items-center gap-3">
        <svg width="70" height="50" className="shrink-0 max-w-[30%]" viewBox="0 0 84 60" fill="none" aria-hidden>
          <ellipse cx="42" cy="53" rx="39" ry="6" fill="var(--color-right-soft)" />
          <g transform="rotate(34 27 29)">
            <path d="M27 2v22" stroke="#344565" strokeWidth="7" strokeLinecap="round" />
            <path d="M27 15v10" stroke="#F2C269" strokeWidth="7" />
            <path d="M18 22Q27 13 36 22V52Q27 56 18 52Z" fill="#FFD986" stroke="#A85F23" strokeWidth="2.5" />
            <path d="M22 27v21" stroke="#FFF4CA" strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <g transform={['translate(61 43)', 'translate(63 30)', 'translate(70 15)'][shot]}>
            <path d="M-15 1L-25 7M-16 -5L-23 -1" stroke="var(--color-flame-ink-2)" strokeWidth="3" strokeLinecap="round" />
            <circle r="10.5" fill="#F35F43" stroke="#922B22" strokeWidth="2.5" />
            <path d="M-4 -9Q5 -2 4 9" stroke="#FFEFDD" strokeWidth="2.5" strokeDasharray="3 1" />
          </g>
        </svg>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <strong className="text-2xl font-display tabular-nums">{87 + runs[shot]!}/2</strong>
          <span className="text-sm text-dim">Final score</span>
        </div>
      </div>
      <div role="group" aria-label="Replay the last ball" className="grid grid-cols-3 gap-1 mt-2">
        {['Single', 'Four', 'Six'].map((label, i) => (
          <button type="button" key={label} className="shot" aria-pressed={shot === i} onClick={() => onShot(i)}>{label}</button>
        ))}
      </div>
    </div>
  )
}

function Office({ usable, devices }: { usable: number; devices: number }) {
  const connected = Math.min(usable, devices)
  return (
    <div className="office-network">
      <p className="text-sm font-extrabold">{connected} of {devices} devices connected</p>
      <div className="flex gap-1 mt-2" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => {
          const fill = Math.max(0, Math.min(1, connected / devices * 10 - i))
          return <div className="grow grid justify-items-center gap-0.5" key={i}>
            <div className="w-full h-4 bg-wrong-soft border-2 rounded border-chalk overflow-hidden">
              <div className="h-full bg-teal-shadow" style={{ width: fill * 100 + '%' }} />
            </div>
            <div className="w-2/3 h-0.5 bg-chalk" />
          </div>
        })}
      </div>
    </div>
  )
}

/** Small, local demonstrations. Only the predefined states below affect the DOM. */
export function ProblemPreview({ preview, index, values, alternate }: {
  preview: NonNullable<Problem['preview']>
  index: number
  values: string[]
  alternate: boolean
}) {
  const state = 'states' in preview ? preview.states[index + 1] : undefined
  switch (preview.kind) {
    case 'player': return (
      <div className="mx-3 mt-3 bg-sky-wash rounded-lg p-2.5">
        <PlayerDisplay playing={values[0] === 'Playing'} title="Track 03"
          art={alternate ? 'loading' : values[1] === 'Default cover' ? 'default' : 'missing'} />
      </div>
    )
    case 'office': return <Office usable={Number(values[1]!.replaceAll(',', ''))} devices={alternate ? 900 : 500} />
    case 'customers': return (
      <div className="px-3 pt-3">
        <p className="text-sm">Customers on file</p>
        <ul className="flex gap-1.5 mt-1 flex-wrap text-sm">
          {['7 · Maya', '8 · Asha'].map(owner => <li key={owner}
            className="bg-sky-wash text-teal-shadow px-2.5 py-1.5 rounded-lg">{owner}</li>)}
        </ul>
      </div>
    )
    case 'literal': return (
      <div className="p-3 pb-1 text-sm font-semibold">
        <p className="text-dim">Typed in a comment</p>
        <code className="block mb-2">{'<em>Ada</em>'}</code>
        <div className="rounded-xl bg-paper-2 p-3 text-base" data-testid="literal-preview">
          {state === 'plain' ? '<em>Ada</em>' : state === 'twice' ? '&lt;em&gt;Ada&lt;/em&gt;' :
            state === 'stripped' ? 'Ada' : <em>Ada</em>}
        </div>
      </div>
    )
    case 'badge': return (
      <div className="px-3 pt-3" data-layer-example={state}>
        <div className="rounded-xl bg-paper-2 flex items-center gap-2 justify-between flex-wrap p-2.5">
          Weekend fare
          <span className="example-fare rounded-md px-2.5 py-1 text-card">Save ₹200</span>
        </div>
      </div>
    )
    case 'columns': return (
      <div className="p-3 pb-1">
        <div data-testid="columns-preview" className="overflow-hidden grid rounded-lg bg-paper-2"
          style={{ gridTemplateColumns: state === 'fraction' ? 'repeat(4, minmax(0, 1fr))' : 'repeat(4, 25%)',
            gap: state === 'flush' ? 0 : state === 'double' ? 24 : 12 }}>
          {['8', '9', '10', '11'].map(day => (
            <span key={day} className="bg-teal-shadow text-card rounded-lg text-center py-2.5">{day}</span>
          ))}
        </div>
      </div>
    )
    case 'coupon': return (
      <div className="px-3 pt-3" data-testid="coupon-preview">
        <div className="flex justify-between items-center gap-2 pb-2">
          <span>Lunch combo</span><span>₹180</span>
        </div>
        <div className="rounded-lg bg-gold-soft text-gold-ink-2 text-center text-sm mb-2 py-2"
          style={{ display: state === 'none' ? 'none' : undefined, visibility: state === 'hidden' ? 'hidden' : undefined,
            opacity: state === 'transparent' ? 0 : undefined }}>
          Coupon expired
        </div>
        <div className="flex justify-between border-t-2 border-dashed border-rail py-2">
          <span>Total</span><span>₹180</span>
        </div>
      </div>
    )
    case 'waterfall': {
      const rows: [string, number][] = state === 'parallel'
        ? [['HTML', 0], ['Base CSS', 1], ['Theme', 1]]
        : state === 'extra' ? [['HTML', 0], ['Base CSS', 1], ['Colours', 2], ['Theme', 3]]
          : [['HTML', 0], ['Base CSS', 1], ['Theme', 2]]
      return (
        <div className="p-3 grid gap-y-1.5 gap-x-2 text-sm font-bold grid-cols-[auto_repeat(4,minmax(0,1fr))]"
          aria-label="One column per 100 milliseconds" role="group">
          <span className="text-dim">End (ms)</span>
          {[100, 200, 300, 400].map(n => <span className="text-center text-xs text-dim" key={n}>{n}</span>)}
          {rows.map(([name, slot], i) => (
            <div key={name} className="contents">
              <span style={{ gridColumn: 1, gridRow: i + 2 }}>{name}</span>
              <span className="bg-teal-shadow rounded-md" style={{ gridColumn: slot + 2, gridRow: i + 2 }}>
                <span className="sr-only">Start {slot * 100} ms, finish {(slot + 1) * 100} ms.</span>
              </span>
            </div>
          ))}
        </div>
      )
    }
  }
}
