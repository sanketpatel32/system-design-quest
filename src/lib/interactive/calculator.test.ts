import { expect, it } from 'vitest'
import { calculate, maxCalculationLength } from './calculator'

it.each([
  ['25M ÷ 4', 6_250_000],
  ['50M * 40 / 86,400 / 1k', 23.148148148148],
  ['1,00,00,000 x 3 / (5 × 60)', 100_000],
  ['(2 + 3) × (4 + 5) - 8 ÷ 2', 41],
  ['0.1 + 0.2', 0.3],
  ['2^10 + 2*3^2', 1042],
  ['1B / 1K / 1M', 1],
  ['8 − 10', -2],
  ['2 × .5', 1],
  ['2 − 2', 0],
] as const)('evaluates %s in the scratchpad', (text, expected) => {
  expect(calculate(text)).toBeCloseTo(expected, 10)
})

it.each(['', '  ', '1 / 0', '0/0', '1 *', '3 5', '1,23', '1.', '1,234,56', '3 ** 4', '1++2', '2()', '(3+4',
  '12+alert(0)', '2 MB', '1/0 + 1', '^0', '1/(2^9999)', '()^0', '2^9999', '2'.repeat(maxCalculationLength + 1)])('ignores invalid input %s', text => {
  expect(calculate(text)).toBeNull()
})
