import { useLayoutEffect, useRef, useState } from 'react'
import type { BossContent } from '../content/types'
import { typeLabels } from '../content/canvas'
import { TypeGlyph } from './canvas/TypeGlyph'
import { typeStyle } from './canvas/typeStyle'

/** A worked route through a reference design, separate from the learner’s scored drawing. */
export function ReferencePath({ boss }: { boss: BossContent }) {
  const { referenceNodes: nodes, referenceEdges: edges } = boss
  const [steps, setSteps] = useState([nodes[0]!])
  const current = steps.at(-1)!
  const choices = edges.filter(edge => edge.from === current.id)
  const start = useRef<HTMLDivElement>(null)
  const changed = useRef(false)
  const family = typeStyle(current.type)
  const visit = (path: typeof steps) => {
    changed.current = true
    setSteps(path)
  }
  useLayoutEffect(() => {
    if (!changed.current) return
    changed.current = false
    start.current?.focus({ preventScroll: true })
    start.current?.scrollIntoView({ block: 'nearest' })
  }, [steps])
  return (
    <section className="card-demo" aria-label="Trace a request">
      <p className="font-extrabold text-sm text-teal-shadow">Follow the request</p>
      <ol aria-label="Path so far" className="flex flex-wrap my-2 gap-x-1.5 gap-y-1 font-bold text-sm">
        {steps.map((node, i) =>
          <li key={i} className={node === current ? 'text-teal-shadow' : 'text-dim'}>
            {!!i && <span aria-hidden>→ </span>}{node.label}
          </li>)}
      </ol>
      <div className="rounded-xl bg-card p-3 scroll-mt-24 scroll-mb-24" ref={start} tabIndex={-1} role="group"
        aria-label={`Step ${steps.length}. ${current.label}. ${current.result ?? ''}`}>
        <div className="flex items-center gap-2">
          <span className="size-11 shrink-0 grid place-items-center rounded-xl" style={{ background: family.bg }}>
            <TypeGlyph type={current.type} size={26} />
          </span>
          <div>
            <p className="font-display text-lg leading-tight">{current.label}</p>
            {current.label !== typeLabels[current.type] &&
              <p className="text-xs text-dim font-extrabold">{typeLabels[current.type]}</p>}
          </div>
        </div>
        {current.result && <p className="font-semibold mt-2">{current.result}</p>}
        {choices.length > 0 && (
          <div className="grid gap-2 mt-3">
            {choices.map(edge => {
              const dest = nodes.find(n => n.id === edge.to)!
              return (
                <button key={edge.to} className="demo-choice flex items-center justify-between gap-2 text-start" type="button"
                  onClick={() => visit([...steps, dest])}>
                  {edge.label} <span aria-hidden className="text-xl">→</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
      {steps.length > 1 && <div className="flex flex-wrap justify-between pt-1 text-sm">
        <button type="button" className="btn-text text-teal" onClick={() => visit(steps.slice(0, -1))}>Back one step</button>
        <button type="button" className="btn-text text-teal" onClick={() => visit([nodes[0]!])}>Start over</button>
      </div>}
    </section>
  )
}
