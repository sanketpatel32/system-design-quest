import type { DeepLesson, Sketch } from '../content/types'
import { DiagramFigure } from './DiagramFigure'
import { WorkedCalculation } from './Calculator'
import { ReadingText, StepReader } from './StepReader'

/** "Go deeper" material under the card deck: collapsible cards, callouts and a comparison table. */
export function DeepLessonView({ deep, topicId, sketch }: { deep: DeepLesson; topicId: number; sketch?: Sketch }) {
  return (
    <section aria-labelledby="deep-title" className="space-y-3">
      <h2 id="deep-title" className="font-display text-2xl text-chalk">Go deeper</h2>
      <DiagramFigure topicId={topicId} ascii={deep.diagram} sketch={sketch} label="Diagram" />
      <details id="deep-how-it-works" className="deep-card">
        <summary>{deep.mechanism.title}</summary>
        <div className="deep-body">
          <StepReader steps={deep.mechanism.steps} />
        </div>
      </details>

      <details id="deep-when-to-use" className="deep-card">
        <summary>When does this approach fit?</summary>
        <div className="deep-body grid gap-4 sm:grid-cols-2">
          <div>
            <p className="deep-label text-hero-deep">Use it when</p>
            <ul className="deep-list deep-list-yes">{deep.useWhen.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <p className="deep-label text-wrong-text">Avoid it when</p>
            <ul className="deep-list deep-list-no">{deep.avoidWhen.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </details>

      <details id="deep-trade-offs" className="deep-card">
        <summary>Compare the options</summary>
        <div className="deep-body overflow-x-auto">
          <table className="deep-table" aria-label="Trade-offs">
            <thead>
              <tr>{deep.tradeoffs.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {deep.tradeoffs.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} data-label={deep.tradeoffs.columns[j]}>{c}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details id="deep-do-the-maths" className="deep-card">
        <summary>{deep.numbers.title}</summary>
        <WorkedCalculation {...deep.numbers} />
      </details>

      <details id="deep-india-example" className="deep-card">
        <summary>{deep.india.title}</summary>
        <div className="deep-body">
          <div className="deep-callout deep-callout-india">
            <span className="deep-badge">{deep.india.label}</span>
            <div className="mt-2 text-chalk"><ReadingText text={deep.india.body} /></div>
          </div>
        </div>
      </details>

      <details id="deep-interview-pitfalls" className="deep-card">
        <summary>Common mistakes</summary>
        <div className="deep-body space-y-3">
          <p className="font-bold">What would you change in each case?</p>
          {deep.pitfalls.map((p, i) => (
            <div key={p.trap} className="deep-pitfall">
              <p><span className="deep-label text-wrong-ink">Mistake {i + 1}</span> {p.trap}</p>
              <details>
                <summary className="min-h-11 py-2 font-extrabold cursor-pointer text-teal">
                  Check the fix<span className="sr-only"> for mistake {i + 1}</span>
                </summary>
                <div className="rounded-xl bg-right-wash p-3 text-chalk"><ReadingText text={p.say} /></div>
              </details>
            </div>
          ))}
        </div>
      </details>

      <details className="deep-card">
        <summary>What to remember</summary>
        <ul className="deep-list deep-list-yes deep-body">{deep.takeaways.map((s) => <li key={s}>{s}</li>)}</ul>
      </details>
    </section>
  )
}
