import { IconCheck } from './icons/HudIcons'

/** One ordered set of steps for both the guided challenge and the timed interview. */
export function StageRail({ label, items, current, onChoose }: {
  label: string
  items: { text: string; done: boolean; detail?: string }[]
  current: number
  onChoose: (index: number) => void
}) {
  return (
    <ol className="stage-rail" aria-label={label}>
      {items.map(({ text, done, detail }, index) => (
        <li key={text}>
          <button type="button" onClick={() => onChoose(index)} data-done={done}
            aria-current={current === index ? 'step' : undefined}>
            <span className="step-count" aria-hidden>{done ? <IconCheck size={17} color="currentColor" /> : index + 1}</span>
            <span>
              <span className="sr-only">Stage {index + 1}. </span>{text}
              {done && <span className="sr-only">. Completed</span>}
              {detail && <span className="rail-detail">{detail}</span>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}
