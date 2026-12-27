import { describe, expect, it } from 'vitest'
import { fullCatalog as allTopics } from '../test/topics'
import { calculate } from '../lib/interactive/calculator'

/**
 * Recomputes the arithmetic written in lesson text, explanations and worked answers.
 * Fails when a sentence claims e.g. "2,800,000 / 86,400 ≈ 28" (it is ≈ 32.4).
 */
// A scale suffix ends at a word boundary. In "1,000 KB", KB is a unit.
const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)(?:\s*([KMBk]|million|billion|lakh|crore)\b)?`
const SCALE: Record<string, number> = { K: 1e3, k: 1e3, M: 1e6, million: 1e6, B: 1e9, billion: 1e9, lakh: 1e5, crore: 1e7 }
const num = (n: string, u?: string) => Number(n.replace(/,/g, '')) * (u ? SCALE[u] ?? 1 : 1)

function texts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = []
  for (const t of allTopics) {
    const push = (where: string, text?: string) => text && out.push({ where: `topic ${t.id} ${where}`, text })
    t.cards.forEach(c => {
      push(`card ${c.id}`, c.body)
      c.steps?.forEach(s => push(`card ${c.id} step`, s))
      push(`card ${c.id} note`, c.note)
      push(`card ${c.id} rehearsal`, c.rehearsal?.example)
    })
    t.problem.actions.forEach(a => push('problem feedback', a.feedback))
    const test = t.problem.experiment
    if (test?.kind === 'test') test.outcomes.forEach(a => push('alternate feedback', a.feedback))
    if (t.interactive?.kind === 'slider') push('slider', t.interactive.takeaway)
    if (t.interactive && t.interactive.kind !== 'slider') push('practice', t.interactive.reveal)
    t.flashcards.forEach((f) => push(`flashcard ${f.id}`, f.back))
    const qs = [...t.questions, ...(t.bossStages ?? []).flatMap((s) => s.questions)]
    for (const q of qs) {
      push(`question ${q.id}`, q.explanation)
      if (q.type === 'estimation') {
        push(`question ${q.id} worked`, q.workedAnswer)
        q.assumptions.forEach((a) => push(`question ${q.id} assumption`, a))
      }
    }
    if (t.boss) push('boss estimate', t.boss.workedEstimate)
    if (t.deep) {
      const d = t.deep
      ;[...d.mechanism.steps, ...d.numbers.assumptions, ...d.numbers.steps, d.numbers.result, d.india.body, ...d.pitfalls.flatMap((p) => [p.trap, p.say]), ...d.takeaways, ...d.tradeoffs.rows.flat()].forEach((x, i) => push(`deep ${i}`, x))
    }
    if (t.bossDeep) {
      const b = t.bossDeep
      ;[b.pitch, ...b.capacity.assumptions, ...b.capacity.steps, b.capacity.result, ...b.architecture.steps, ...b.deepDives.map((d) => d.body), ...b.rubric].forEach((x, i) => push(`boss brief ${i}`, x))
    }
  }
  return out
}

export function arithmeticErrors(text: string): string[] {
  const errors: string[] = []
  const div = new RegExp(`(?<![÷/]\\s*)${NUM}(?:\\s+[a-z]+)?(?:/day)?(?:\\s*÷\\s*(\\d+))?\\s*[÷/]\\s*(86,?400|10\\^5|10⁵)\\s*(?:s)?\\s*≈\\s*${NUM}`, 'g')
  for (const m of text.matchAll(div)) {
    const a = num(m[1]!, m[2]) / (m[3] ? Number(m[3]) : 1)
    const d = /86/.test(m[4]!) ? 86400 : 1e5
    const claimed = num(m[5]!, m[6])
    const actual = a / d
    if (Math.abs(actual - claimed) / actual > 0.1) errors.push(`"${m[0]}" but ${a}/${d} = ${actual.toFixed(2)}`)
  }
  // Match the whole expression. A baseline such as 60 + 80 × 2.5 must count too.
  const equation = new RegExp(String.raw`(${NUM}(?:\s*[+−×÷/]\s*${NUM})+)\s*=\s*${NUM}(?:\s*%)?`, 'g')
  for (const m of text.matchAll(equation)) {
    const [expression, result] = m[0].split('=')
    const normalised = expression!.replace(new RegExp(NUM, 'g'), (_, n, unit) => String(num(n, unit)))
    const actual = calculate(normalised)
    const claim = new RegExp(NUM).exec(result!)!
    // Some examples start from percentage points (100 ÷ 5), others from a fraction (1 ÷ 5).
    const ratio = result!.endsWith('%') && actual !== null && Math.abs(actual) <= 1 && !/×\s*100\s*$/.test(expression!)
    const claimed = num(claim[1]!, claim[2]) / (ratio ? 100 : 1)
    if (actual === null || Math.abs(actual - claimed) > Math.abs(actual) * 0.1) errors.push(`"${m[0]}" evaluates to ${actual}`)
  }
  return errors
}

describe('content arithmetic', () => {
  it('catches a wrong division claim', () => {
    expect(arithmeticErrors('2,800,000 / 86,400 ≈ 28 QPS')).toHaveLength(1)
    expect(arithmeticErrors('2,800,000 / 86,400 ≈ 32 QPS')).toHaveLength(0)
    expect(arithmeticErrors('70M ÷ 7 ÷ 86,400 ≈ 116/s')).toHaveLength(0)
    expect(arithmeticErrors('2.8M reads/day ÷ 86,400 ≈ 28')).toHaveLength(1)
    expect(arithmeticErrors('50M × 40 = 2B/day')).toHaveLength(0)
    expect(arithmeticErrors('40M × 6 = 300M')).toHaveLength(1)
  })

  it('evaluates chained multiplication and division without treating KB as thousand', () => {
    expect(arithmeticErrors('60 + 80 × 2.5 = 260 MB')).toHaveLength(0)
    expect(arithmeticErrors('60 + 80 × 2.5 = 200 MB')).toHaveLength(1)
    expect(arithmeticErrors('200 − 80 = 120 ms')).toHaveLength(0)
    expect(arithmeticErrors('200 − 80 = 280 ms')).toHaveLength(1)
    expect(arithmeticErrors('8 ÷ 40 = 20%')).toHaveLength(0)
    expect(arithmeticErrors('8 ÷ 40 = 30%')).toHaveLength(1)
    expect(arithmeticErrors('8 ÷ 40 × 100 = 20%')).toHaveLength(0)
    expect(arithmeticErrors('100 ÷ 5 = 20%')).toHaveLength(0)
    expect(arithmeticErrors('16 × 16 × 4,000 = 1,024,000 requests')).toHaveLength(0)
    expect(arithmeticErrors('16 × 16 × 4,000 = 64,000 requests')).toHaveLength(1)
    expect(arithmeticErrors('12,000 ÷ 1,000 × 0.5 = 6 expected bugs')).toHaveLength(0)
    expect(arithmeticErrors('12,000 ÷ 1,000 × 0.5 = 12 expected bugs')).toHaveLength(1)
    expect(arithmeticErrors('3 × 200 × 50 = 30,000 series')).toHaveLength(0)
    expect(arithmeticErrors('5,000 ÷ 250 × 1.2 = 24 replicas')).toHaveLength(0)
    expect(arithmeticErrors('5,000 ÷ 250 × 1.2 = 20 replicas')).toHaveLength(1)
    expect(arithmeticErrors('500 × 2 = 1,000 KB')).toHaveLength(0)
    expect(arithmeticErrors('500 × 2 = 1 KB')).toHaveLength(1)
  })

  it('every worked answer and explanation agrees with its own numbers', () => {
    const problems = texts().flatMap(({ where, text }) => arithmeticErrors(text).map((e) => `${where}: ${e}`))
    expect(problems).toEqual([])
  })

  it('boss estimation targets match their scenario', () => {
    for (const t of allTopics.filter((x) => x.kind === 'boss')) {
      const s = (t.boss as unknown as { scenario: { dau?: number; actions?: number; daily?: number; windowSeconds?: number; peak: number } }).scenario
      const daily = s.daily ?? s.dau! * s.actions!
      const peak = (daily / (s.windowSeconds ?? 86400)) * s.peak
      const q = t.bossStages!.flatMap((st) => st.questions).find((x) => x.type === 'estimation')
      expect(q && q.type === 'estimation' ? Math.abs(q.target - peak) / peak : 1).toBeLessThan(0.06)
    }
  })
})
