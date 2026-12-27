import type { BossDeep, Sketch } from '../content/types'
import { DiagramFigure } from './DiagramFigure'
import { SectionNav } from './SectionNav'
import { WorkedCalculation } from './Calculator'
import { ReadingText, StepReader } from './StepReader'

/** Boss study brief: requirements, capacity maths, reference architecture, deep dives and a rubric hint. */
export function BossDeepView({ brief, accent, topicId, sketch }: { brief: BossDeep; accent: string; topicId: number; sketch?: Sketch }) {
  const r = brief.requirements
  return (
    <section aria-labelledby="boss-brief-title" className="space-y-3" style={{ ['--accent' as string]: accent }}>
      <h2 id="boss-brief-title" className="font-display text-2xl text-chalk">Study brief</h2>
      <SectionNav sections={[{ id: 'brief-requirements', label: 'Requirements' }, { id: 'brief-capacity-maths', label: 'Capacity maths' }, { id: 'brief-reference-architecture', label: 'Reference architecture' }, { id: 'brief-deep-dives', label: 'Deep dives' }]} />
      <ReadingText text={brief.pitch} />

      <details id="brief-requirements" className="deep-card">
        <summary>What must the design do?</summary>
        <div className="deep-body grid gap-4 sm:grid-cols-3">
          <div>
            <p className="deep-label text-right-ink">Actions to support</p>
            <ul className="deep-list deep-list-yes">{r.functional.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <p className="deep-label">Performance and reliability</p>
            <ul className="deep-list">{r.nonFunctional.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <p className="deep-label text-wrong-text">Out of scope</p>
            <ul className="deep-list deep-list-no">{r.outOfScope.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </details>

      <details id="brief-capacity-maths" className="deep-card">
        <summary>Check your capacity estimate</summary>
        <WorkedCalculation {...brief.capacity} />
      </details>

      <details id="brief-reference-architecture" className="deep-card">
        <summary>Compare your sketch with one working design</summary>
        <div className="deep-body">
          <StepReader steps={brief.architecture.steps} />
          <DiagramFigure topicId={topicId} ascii={brief.architecture.diagram} sketch={sketch} label="Reference architecture" />
        </div>
      </details>

      <details id="brief-deep-dives" className="deep-card">
        <summary>Questions to expect</summary>
        <div className="deep-body space-y-3">
          <p>Try answering out loud, then open the question to compare.</p>
          {brief.deepDives.map((d) => (
            <details key={d.title} className="deep-pitfall">
              <summary className="min-h-11 cursor-pointer py-2 font-extrabold text-chalk">{d.title}</summary>
              <ReadingText text={d.body} />
            </details>
          ))}
        </div>
      </details>

      <div className="deep-takeaways">
        <p className="font-display text-lg text-chalk">Check your design</p>
        <ul className="deep-list deep-list-yes mt-1">{brief.rubric.map((s) => <li key={s}>{s}</li>)}</ul>
      </div>
    </section>
  )
}
