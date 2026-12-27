/** The scratchpad accepts numbers, units of scale and arithmetic only.
 * Its result is copied to the regular answer field on explicit request. */
const scales: Record<string, number> = { k: 1e3, K: 1e3, M: 1e6, B: 1e9 }
export const maxCalculationLength = 96

export function calculate(text: string): number | null {
  if (!text.trim() || text.length > maxCalculationLength) return null
  let rest = text.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').trim()

  function take(symbol: string) {
    if (!rest.startsWith(symbol)) return false
    rest = rest.slice(1).trimStart()
    return true
  }
  function operand(): number {
    if (take('(')) {
      const value = sum()
      return take(')') && Number.isFinite(value) ? value : NaN
    }
    const match = /^(?:(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3}|\d+)(?:\.\d+)?|\.\d+)([kKMB]?)/.exec(rest)
    if (!match) return NaN
    const token = match[0]
    const suffix = match[1]!
    const n = Number(token.slice(0, token.length - suffix.length).replaceAll(',', ''))
    rest = rest.slice(token.length).trimStart()
    return n * (scales[suffix] ?? 1)
  }
  function power(): number {
    const negative = take('-')
    const base = operand()
    if (!Number.isFinite(base)) return NaN
    const value = take('^') ? base ** power() : base
    if (!Number.isFinite(value)) return NaN
    return negative ? -value : value
  }
  function product() {
    let value = power()
    while (true) {
      if (take('*') || take('x')) value *= power()
      else if (take('/')) value /= power()
      else return value
    }
  }
  function sum() {
    let value = product()
    while (true) {
      if (take('+')) value += product()
      else if (take('-')) value -= product()
      else return value
    }
  }
  const result = sum()
  return !rest && Number.isFinite(result) ? Number(result.toPrecision(14)) : null
}
