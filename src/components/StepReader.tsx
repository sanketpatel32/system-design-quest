import { useState } from 'react'
import { paragraphs } from '../lib/fun/fun'
import './card-demo.css'

export function ReadingText({ text }: { text: string }) {
  return <div className="space-y-2 [overflow-wrap:anywhere]">
    {paragraphs(text).map((part, i) => <p key={i}>{part}</p>)}
  </div>
}

/** Keep the controls above the text so their position stays put between steps. */
export function StepReader({ steps }: { steps: string[] }) {
  const [index, setIndex] = useState(0)
  const [all, showAll] = useState(false)
  const last = steps.length - 1
  return (
    <div className="text-chalk">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm font-extrabold">
        <span className="tabular-nums" style={{ color: 'var(--accent)' }}>
          {all ? `${steps.length} steps` : `Step ${index + 1} of ${steps.length}`}
        </span>
        <button type="button" className="btn-text text-teal" onClick={() => showAll(!all)}>
          {all ? 'One step at a time' : 'Show all steps'}
        </button>
      </div>
      {all ? (
        <ol className="deep-steps">
          {steps.map((s, i) => (
            <li key={i}>
              <span className="deep-step-n" aria-hidden>{i + 1}</span>
              <ReadingText text={s} />
            </li>
          ))}
        </ol>
      ) : (
        <>
          <div role="group" aria-label="Walkthrough" className="mb-3 flex items-center justify-between gap-2">
            <button type="button" className="demo-choice min-w-11 aria-disabled:cursor-default aria-disabled:opacity-50"
              aria-label="Previous step" aria-disabled={index === 0} onClick={() => index > 0 && setIndex(index - 1)}>
              <span className="text-xl leading-none align-middle" aria-hidden>←</span> <span className="hidden lg:inline">Back</span>
            </button>
            <div className="flex flex-1 items-center justify-center gap-1 sm:hidden" aria-hidden>
              {steps.map((_, i) => (
                <span key={i} className="max-w-16 h-1.5 flex-1 rounded-full bg-rail"
                  style={i <= index ? { background: 'var(--accent)' } : undefined} />
              ))}
            </div>
            <div className="hidden sm:flex gap-1">
              {steps.map((_, i) => (
                <button key={i} type="button" className="demo-choice min-w-11" aria-label={`Step ${i + 1}`}
                  aria-pressed={i === index} onClick={() => setIndex(i)}>{i + 1}</button>
              ))}
            </div>
            <button type="button" className="demo-choice min-w-11 aria-disabled:cursor-default aria-disabled:opacity-50"
              aria-label="Next step" aria-disabled={index === last} onClick={() => index < last && setIndex(index + 1)}>
              <span className="hidden lg:inline">Next </span><span className="text-xl leading-none align-middle" aria-hidden>→</span>
            </button>
          </div>
          <div role="status" aria-atomic="true">
            <span className="sr-only">Step {index + 1} of {steps.length}. </span>
            <ReadingText text={steps[index]!} />
          </div>
        </>
      )}
    </div>
  )
}
