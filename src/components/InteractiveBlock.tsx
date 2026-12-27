import { useId, useMemo, useLayoutEffect, useRef, useState } from 'react'
import type { Interactive, InteractivePredict, InteractiveSlider } from '../content/types'
import { MODELS, fmt } from '../lib/interactive/models'
import { stepBucket } from '../lib/interactive/experiments'

/** In-lesson experiment (slider) or decision (predict / trade-off) with immediate feedback. */
export function InteractiveBlock({ item, onDone }: { item: Interactive; onDone?: () => void }) {
  return item.kind === 'slider' ? <Slider item={item} onDone={onDone} /> : <Predict item={item} onDone={onDone} />
}

/** Sample only positions a learner can reach. Readouts are formatted only after plotting. */
function RangePlot({ item, x }: { item: InteractiveSlider; x: number }) {
  const { min, max, step } = item.control
  const rows = useMemo(() => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, n) =>
    MODELS[item.model].run(Number((min + n * step).toFixed(8)), item.params).rows.find(row => row.plot !== undefined)!
  ), [item, min, max, step])
  const values = rows.map(r => r.plot!)
  const current = Math.round((x - min) / step)
  const row = rows[current]!
  const reference = row.reference
  const high = Math.max(...values, reference ?? 0)
  const low = Math.min(...values, reference ?? Infinity)
  const y = (n: number) => 80 - (n - low) / (high - low || 1) * 70
  const px = (n: number) => 6 + (n / (rows.length - 1)) * 388
  const points = values.map((value, index) => `${px(index)},${y(value)}`).join(' ')
  const first = rows[0]!
  const last = rows.at(-1)!
  return (
    <figure className="rounded-2xl bg-sky-wash px-3 pt-3 pb-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm font-bold text-teal-shadow">
        <span>{row.label}</span>
        <strong className="text-lg tabular-nums">{row.value}</strong>
      </figcaption>
      <div className="relative mt-2">
        <svg width="100%" height="90" className="block" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden>
          <polygon points={`6,80 ${points} 394,80`} fill="var(--color-sky-edge-soft)" />
          <polyline points={points} fill="none" stroke="var(--color-teal)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {reference !== undefined && <path d={`M6 ${y(reference)}H394`} stroke="var(--color-flame-ink-2)" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />}
          <path d={`M${px(current)} 80V${y(row.plot!)}`} stroke="var(--color-teal-shadow)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-teal-shadow ring-2 ring-teal-shadow"
          style={{ left: px(current) / 4 + '%', top: y(row.plot!) }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs font-bold text-teal-shadow tabular-nums">
        <span>{first.value}</span>
        {reference !== undefined && <span className="inline-flex items-center gap-1 text-flame-ink-2">
          <span className="w-4 border-t-2 border-dashed" aria-hidden />{row.legend}
        </span>}
        <span>{last.value}</span>
      </div>
    </figure>
  )
}

/** A particular read can get lucky. Let the learner compare it with the worst possible read. */
function ReplicaRead({ item, selected, onSelect }: {
  item: InteractiveSlider
  selected: number[]
  onSelect: (next: number[]) => void
}) {
  const count = item.params.n!
  const written = item.params.w!
  const fresh = selected.filter(i => i < written).length
  const minimum = Math.max(0, selected.length + written - count)
  return (
    <fieldset className="min-w-0 rounded-2xl bg-sky-wash p-3">
      <legend className="sr-only">Replicas answering the read</legend>
      <p className="font-bold text-sm text-teal-shadow">Pick the replicas that reply. The first {written} have v2.</p>
      <div className="my-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${count}, minmax(0,1fr))` }}>
        {Array.from({ length: count }, (_, i) => {
          const on = selected.includes(i)
          const last = on && selected.length === 1
          return (
            <button type="button" key={i} aria-pressed={on} aria-disabled={last}
              className="cursor-pointer rounded-xl border-2 border-rail bg-card px-0.5 py-2 text-center text-chalk aria-pressed:border-teal-shadow aria-pressed:bg-teal-shadow aria-pressed:text-card"
              onClick={() => { if (!last) onSelect(on ? selected.filter(r => r !== i) : [...selected, i]) }}>
              <span className="sr-only">Replica </span>
              <span className="block font-display">{String.fromCharCode(65 + i)}</span>
              <span className="block font-mono text-xs font-extrabold">{i < written ? 'v2' : 'v1'}</span>
            </button>
          )
        })}
      </div>
      <div className="text-sm font-extrabold text-teal-shadow" role="status">
        This group has {fresh} new {fresh === 1 ? 'copy' : 'copies'}. The minimum for any group of {selected.length} is {minimum}.
      </div>
      <button className="btn-text text-sm text-teal" type="button"
        onClick={() => onSelect(Array.from({ length: selected.length }, (_, i) => count - 1 - i))}>
        Try the fewest fresh copies
      </button>
    </fieldset>
  )
}

function TokenBucket({ capacity, item }: { capacity: number; item: InteractiveSlider }) {
  const initial = { tokens: capacity, seconds: 0, served: 0, message: 'The bucket starts full. Send a batch.' }
  const [bucket, setBucket] = useState(initial)
  const { rate, burst } = item.params
  const step = (seconds: number) => setBucket(b => stepBucket(b, capacity, rate!, burst!, seconds))
  return (
    <div className="rounded-2xl bg-sky-wash px-3 pt-3 pb-1 text-sm font-bold text-teal-shadow">
      <div className="flex flex-wrap justify-between gap-x-3 font-extrabold tabular-nums">
        <span>{bucket.tokens} of {capacity} tokens</span>
        <span>{bucket.seconds} s elapsed</span>
      </div>
      <div className="my-2 grid grid-cols-10 gap-1" aria-hidden>
        {Array.from({ length: capacity / rate! }, (_, i) => (
          <span key={i} className={`h-6 rounded-md border-2 ${i < bucket.tokens / rate! ? 'border-teal-shadow bg-teal' : 'border-sky-edge bg-card'}`} />
        ))}
      </div>
      <p className="mb-2 text-xs">One block holds {rate} tokens. One block refills each second.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-quiet btn-sm flex-1" onClick={() => step(0)}>Send {burst}</button>
        <button type="button" className="btn-quiet btn-sm flex-1" onClick={() => step(1)}>Wait 1 s</button>
        <button type="button" className="btn-quiet btn-sm flex-1" onClick={() => step(burst! / rate!)}>Wait {burst! / rate!} s</button>
      </div>
      <div role="status" aria-atomic="true" className="mt-3">
        {bucket.message} <span className="sr-only">{bucket.tokens} tokens remaining at {bucket.seconds} {bucket.seconds === 1 ? 'second' : 'seconds'}.</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <span className="tabular-nums">{fmt(bucket.served)} passed in total</span>
        <button type="button" className="btn-text text-teal" onClick={() => setBucket(initial)}>Restart</button>
      </div>
    </div>
  )
}

function GridTracks({ width, item, share }: { width: number; item: InteractiveSlider; share: number }) {
  const fixed = item.params.fixedPx!
  const gap = item.params.gapPx!
  const parts = ['Fixed', '1fr', '2fr']
  const values = [fixed, share, 2 * share]
  return (
    <figure className="rounded-2xl bg-sky-wash p-3" data-testid="grid-tracks">
      <figcaption className="font-bold text-sm mb-2">Two {gap} px gaps · widths to scale</figcaption>
      <div className="grid text-center text-sm font-bold text-card"
        style={{ columnGap: gap / width * 100 + '%', gridTemplateColumns: fixed / width * 100 + '% minmax(0, 1fr) minmax(0, 2fr)' }}
        aria-hidden>
        {['A', 'B', 'C'].map((name, i) =>
          <div key={name} className={`py-3 rounded-lg ${i === 1 ? share < 120 ? 'bg-wrong-ink' : 'bg-right-ink' : 'bg-teal-shadow'}`}>{name}</div>
        )}
      </div>
      <dl className="grid grid-cols-3 gap-1 mt-2 text-sm font-bold">
        {parts.map((label, i) => (
          <div key={label}>
            <dt className="text-dim">{'ABC'[i]} · {label}</dt>
            <dd className="tabular-nums">{fmt(values[i]!, 1)} px</dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

function Slider({ item, onDone }: { item: InteractiveSlider; onDone?: () => void }) {
  const id = useId()
  const { initial, label, min, max, step, log10, unit } = item.control
  const [x, setX] = useState(initial)
  const [moved, setMoved] = useState(false)
  const [responders, setResponders] = useState<number[]>()
  const out = MODELS[item.model].run(x, item.params)
  const display = (value: number) => log10 ? fmt(10 ** value) : fmt(value, 4)
  const shown = display(x) + (unit && unit !== '%' && unit !== '×' ? ' ' : '') + (unit ?? '')
  const result = out.rows.find(r => r.plot !== undefined)!
  const details = out.rows.filter(r => !r.repeated && (r.plot === undefined || item.model === 'token-bucket'))
  const update = (value: number, group?: number[]) => {
    setResponders(group)
    setX(Math.min(max, Math.max(min, Number(value.toFixed(8)))))
    if (!moved) {
      setMoved(true)
      onDone?.()
    }
  }
  return (
    <div className="space-y-4" data-testid="interactive" data-kind="slider">
      <p className="text-chalk font-semibold text-[1.0625rem] leading-relaxed">{item.prompt}</p>
      <div className="space-y-3">
        {item.model === 'token-bucket'
          ? <TokenBucket key={x} item={item} capacity={x} />
          : item.model === 'fr-tracks'
          ? <GridTracks item={item} width={x} share={result.plot!} />
          : item.model === 'quorum'
          ? <ReplicaRead item={item} selected={responders ?? Array.from({ length: x }, (_, i) => item.params.n! - i - 1)}
            onSelect={group => update(group.length, group)} />
          : <RangePlot item={item} x={x} />}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 font-extrabold">
          <label htmlFor={id}>{label}</label>
          <span className="tabular-nums text-teal" data-testid="interactive-value">{shown}</span>
        </div>
        <div className="flex items-start gap-3">
          <button type="button" className="btn-quiet btn-sm w-11 shrink-0 !px-0 !text-xl" aria-label={`Decrease ${label}`} disabled={x <= min} onClick={() => update(x - step)}>−</button>
          <div className="flex-1 min-w-0">
            <input id={id} type="range" aria-valuetext={`${shown}, ${result.label} ${result.value}`} className="sdq-range block w-full"
              style={{ '--fill': `${((x - min) / (max - min)) * 100}%` } as React.CSSProperties}
              min={min} max={max} step={step} value={x} onChange={(e) => update(e.currentTarget.valueAsNumber)} />
            <div className="flex justify-between gap-1 text-xs font-bold text-dim tabular-nums" aria-hidden>
              <span>{display(min)}</span>
              <span>{display(max)}</span>
            </div>
          </div>
          <button type="button" className="btn-quiet btn-sm w-11 shrink-0 !px-0 !text-xl" aria-label={`Increase ${label}`} disabled={x >= max} onClick={() => update(x + step)}>+</button>
        </div>
        <div role="status" className="text-sm font-extrabold">
          {out.verdict && (
            <p className={`rounded-xl px-3 py-2 ${out.verdict.neutral ? 'bg-sky-wash text-teal-shadow' : out.verdict.ok ? 'bg-right-wash text-right-ink' : 'bg-wrong-wash text-wrong-ink'}`}
              data-testid="interactive-verdict" data-ok={out.verdict.ok}>
              {out.verdict.neutral ? '→ ' : out.verdict.ok ? '✓ ' : '✗ '}{out.verdict.text}
            </p>
          )}
        </div>
        {details.length > 0 && <dl className="grid gap-1.5">
          {details.map(r => (
            <div key={r.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt className="text-dim font-bold">{r.label}</dt>
              <dd className={`tabular-nums ${r.strong ? 'font-display text-lg' : 'font-extrabold'}`}>{r.value}</dd>
            </div>
          ))}
        </dl>}
      </div>
      {moved && (
        <div className="rounded-2xl bg-paper-2 p-4 pb-1" data-testid="interactive-takeaway">
          <p>{item.takeaway}</p>
          <button type="button" className="btn-text text-sm text-teal" onClick={() => {
            setX(initial)
            setMoved(false)
            setResponders(undefined)
            document.getElementById(id)?.focus()
          }}>Reset to {display(initial)} {unit}</button>
        </div>
      )}
    </div>
  )
}

function Predict({ item, onDone }: { item: InteractivePredict; onDone?: () => void }) {
  const [picked, setPicked] = useState<string | null>(null)
  // Authored with the answer first; shuffle once per visit so position gives nothing away
  const [order] = useState(() => item.choices.map((c) => ({ c, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.c))
  const choice = item.choices.find((c) => c.id === picked)
  const right = picked === item.correctId
  const feedback = useRef<HTMLDivElement>(null)
  const lastChoice = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const target = picked ? feedback.current : lastChoice.current
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
  }, [picked])
  return (
    <div className="space-y-4" data-testid="interactive" data-kind={item.kind}>
      <p className="text-chalk font-semibold text-[1.0625rem] leading-relaxed">{item.prompt}</p>
      {item.setup && item.setup.length > 0 && (
        <ul className="space-y-1 rounded-2xl bg-paper-2 p-3 text-[0.9375rem] font-bold text-chalk">
          {item.setup.map((s) => (
            <li key={s} className="flex gap-2">
              <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-dim-warm" />
              {s}
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-2" role="group" aria-label={item.kind === 'tradeoff' ? 'Choose a trade-off' : 'Make a prediction'}>
        {order.map((c) => {
          const state = c.id !== picked ? 'idle' : right ? 'right' : 'wrong'
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === picked}
              onClick={(event) => {
                lastChoice.current = event.currentTarget
                setPicked(c.id)
                onDone?.()
              }}
              data-testid={`interactive-choice-${c.id}`}
              className={`rounded-2xl border-2 px-4 py-3 text-left font-bold transition-colors ${
                state === 'right' ? 'border-hero bg-right-wash text-right-ink' : state === 'wrong' ? 'border-heart bg-wrong-wash text-wrong-ink' : 'border-[var(--color-rail)] bg-white text-chalk hover:bg-paper-2'
              } disabled:cursor-default`}
            >
              {c.label}
            </button>
          )
        })}
      </div>
      {choice && (
        <div ref={feedback} tabIndex={-1} className="scroll-mt-20 space-y-2" aria-live="polite" data-testid="interactive-feedback">
          <p className={`font-extrabold ${right ? 'text-hero-deep' : 'text-wrong-text'}`}>
            {!/^(?:right|correct|wrong|incorrect)[:.]/i.test(choice.feedback) && (right ? 'Correct. ' : 'Not quite. ')}
            {choice.feedback}
          </p>
          {right ? <p className="rounded-2xl bg-paper-2 p-4 font-semibold text-chalk">{item.reveal}</p> : (
            <details className="recall">
              <summary>Show the solution</summary>
              <p><strong>{item.choices.find(c => c.id === item.correctId)?.label}</strong></p>
              <p>{item.reveal}</p>
            </details>
          )}
          <button type="button" className="btn-text text-sm text-teal" onClick={() => setPicked(null)}>
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
