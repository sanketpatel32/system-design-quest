import '../card-demo.css'

/** Consistent touch targets and accessible labels for in-card experiments. */
export function Choice({ label, labels, index, choose }: {
  label: string; labels: string[]; index: number; choose: (n: number) => void
}) {
  return (
    <fieldset className="my-2">
      <legend className="font-extrabold text-sm">{label}</legend>
      <div className="mt-1 flex gap-1 flex-wrap">
        {labels.map((name, i) => <button key={name} type="button" className="demo-choice grow"
          aria-pressed={i === index} onClick={() => choose(i)}>{name}</button>)}
      </div>
    </fieldset>
  )
}

export function Toggle({ label, on, change }: { label: string; on: boolean; change: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm cursor-pointer font-bold">
      <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={on} onChange={e => change(e.currentTarget.checked)} />
      {label}
    </label>
  )
}

export function Range({ label, value, min, max, step = 1, unit = '', change }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; change: (value: number) => void
}) {
  return (
    <label className="block mt-2 text-sm font-bold">
      <span className="flex justify-between gap-2"><span>{label}</span><b className="tabular-nums">{value}{unit}</b></span>
      <input className="sdq-range block w-full" type="range" min={min} max={max} step={step} value={value}
        style={{ '--fill': (value - min) * 100 / (max - min) + '%' } as React.CSSProperties}
        aria-label={label} aria-valuetext={value + unit} onChange={e => change(e.currentTarget.valueAsNumber)} />
    </label>
  )
}
