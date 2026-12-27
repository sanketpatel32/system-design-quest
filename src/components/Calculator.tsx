import { useId, useRef, useState } from 'react'
import type { BossDeep } from '../content/types'
import { calculate, maxCalculationLength } from '../lib/interactive/calculator'
import './card-demo.css'

const keys = [['×', 'Multiply'], ['÷', 'Divide'], ['+', 'Add'], ['−', 'Subtract'], ['(', 'Open bracket'], [')', 'Close bracket'],
  ['k', 'Thousand'], ['M', 'Million'], ['B', 'Billion'], ['^', 'Power']] as const

const display = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 14 })

export function WorkedCalculation({ assumptions, steps, result }: BossDeep['capacity']) {
  return (
    <div className="deep-body">
      <div className="deep-callout deep-callout-maths">
        <p className="deep-label">Start with these assumptions</p>
        <ul className="deep-list">{assumptions.map(s => <li key={s}>{s}</li>)}</ul>
        <Calculator />
        <details className="mt-2">
          <summary className="cursor-pointer min-h-11 py-2 font-extrabold text-teal-shadow">Check your calculation</summary>
          <ol className="deep-maths">{steps.map(s => <li key={s}>{s}</li>)}</ol>
          <p className="mt-2 font-extrabold text-chalk">{result}</p>
        </details>
      </div>
    </div>
  )
}

type Props = {
  button?: string
  onApply?: (value: string, expression: string) => void
  nonNegative?: boolean
}

export function Calculator({ button = 'Use result', onApply, nonNegative }: Props) {
  const [expression, edit] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const disclosure = useRef<HTMLDetailsElement>(null)
  const id = useId()
  const value = calculate(expression)
  const negative = nonNegative && value !== null && value < 0
  function insert(key: string) {
    const input = field.current!
    const start = input.selectionStart ?? expression.length
    const end = input.selectionEnd ?? start
    if (expression.length - (end - start) >= maxCalculationLength) return
    input.setRangeText(key, start, end, 'end')
    edit(input.value)
    input.focus({ preventScroll: true })
  }
  function apply() {
    if (value === null || negative || !onApply) return
    disclosure.current!.open = false
    onApply(String(value), expression.trim())
  }
  return (
    <details ref={disclosure} className="max-w-md text-chalk" data-testid="calculator">
      <summary className="cursor-pointer text-sm font-extrabold text-teal-shadow min-h-11 py-2.5">
        Calculator
      </summary>
      <div className="rounded-2xl bg-sky-wash p-3">
        <label className="font-bold text-sm" htmlFor={id}>Your calculation</label>
        <input type="text" id={id} ref={field} className="field block w-full font-mono text-base"
          inputMode="decimal" spellCheck={false} autoComplete="off" maxLength={maxCalculationLength}
          placeholder="12,000 ÷ (2 × 60)" value={expression} aria-describedby={id + '-scale'}
          onChange={e => edit(e.currentTarget.value)} />
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {keys.map(([key, title]) =>
            <button key={key} type="button" className="demo-choice !text-lg" aria-label={key + ' · ' + title}
              onClick={() => insert(key)}>{key}</button>)}
        </div>
        <p id={id + '-scale'} className="text-xs font-bold text-dim my-2">k = thousand · M = million · B = billion</p>
        <p role="status" className="font-extrabold tabular-nums min-h-7 [overflow-wrap:anywhere]">
          {value === null ? <span className="text-sm text-dim">{expression.trim() ? 'Check the numbers, operators and brackets.' : 'Enter a calculation to see the result.'}</span>
            : '= ' + display.format(value)}
          {negative && <span className="block text-sm text-wrong-ink">This estimate can’t be negative.</span>}
        </p>
        <div className="mt-1 flex justify-between items-center flex-wrap gap-2">
          <button type="button" className="btn-text text-teal text-sm" onClick={() => { edit(''); field.current?.focus() }}>Clear</button>
          {onApply && <button type="button" className="demo-choice px-4" disabled={value === null || negative} onClick={apply}>{button}</button>}
        </div>
      </div>
    </details>
  )
}
