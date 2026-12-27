import { Fragment, useId } from 'react'
import type { SpotBottleneckQuestion } from '../content/types'
import { flowRows, type Component } from '../lib/ui/flowRows'
import './bottleneck.css'

function Links({ row, next, edges }: {
  row: Component[]
  next: Component[]
  edges: SpotBottleneckQuestion['diagramEdges']
}) {
  const centre = (list: Component[], id: string) => (list.findIndex(n => n.id === id) + 0.5) / list.length * 100
  return (
    <div className="flow-links" aria-hidden>
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" width="100%" height="100%">
        {edges.filter(e => row.some(n => n.id === e.from)).map(({ from, to }) => {
          const a = centre(row, from)
          const b = centre(next, to)
          return <path key={from + to} d={`M${a} 0 C${a} 13 ${b} 8 ${b} 21`} stroke="currentColor" fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        })}
      </svg>
      {next.map(n => <i key={n.id} style={{ left: centre(next, n.id) + '%' }} />)}
    </div>
  )
}

export function BottleneckDiagram({ question, picked, disabled, reveal, onPick }: {
  question: SpotBottleneckQuestion
  picked: string[]
  disabled: boolean
  reveal: boolean
  onPick: (id: string) => void
}) {
  const group = useId()
  const rows = flowRows(question)
  const targets = (id: string) => question.diagramEdges.filter(e => e.from === id)
    .map(e => question.diagramNodes.find(n => n.id === e.to)!.label)
  return (
    <div className="bottleneck" role="group" aria-label="Request path diagram">
      <p className="text-sm font-bold text-dim mb-3">Follow the arrows. Choose one component.</p>
      <div className="flow-map" data-linear={rows.every(row => row.length === 1)}>
        {rows.map((row, i) => (
          <Fragment key={row[0]!.id}>
            <div className="flow-layer">
              {row.map(n => {
                const selected = picked.includes(n.id)
                const right = reveal && question.correctNodeIds.includes(n.id)
                const message = right ? selected ? 'Your answer · correct' : 'Correct answer' :
                  reveal && selected ? 'Your answer' : selected ? 'Selected' : undefined
                const state = right ? 'right' : reveal && selected ? 'wrong' : selected ? 'selected' : ''
                const to = targets(n.id)
                const hint = group + n.id
                return (
                  <div className="flow-cell" key={n.id}>
                    <button type="button" aria-disabled={disabled} aria-pressed={selected} aria-label={n.label}
                      tabIndex={disabled ? -1 : 0} aria-describedby={hint}
                      className={`choice-row ${state ? 'choice-row-' + state : ''}`}
                      onClick={() => { if (!disabled) onPick(n.id) }}>
                      {n.label}
                      {message && <span className="flow-badge" aria-hidden>{right ? '✓' : reveal ? '×' : '●'}</span>}
                    </button>
                    <span className="sr-only" id={hint}>
                      {message && message + '. '}{to.length > 0 ? 'Leads to ' + to.join(', ') + '.' : 'End of this path.'}
                    </span>
                  </div>
                )
              })}
            </div>
            {rows[i + 1] && <Links row={row} next={rows[i + 1]!} edges={question.diagramEdges} />}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
