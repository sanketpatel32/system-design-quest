import { expect, it } from 'vitest'
import { fullCatalog } from '../test/topics'
import { flowRows } from '../lib/ui/flowRows'

const diagrams = fullCatalog.flatMap(t => t.questions).filter(q => q.type === 'spot_bottleneck')

it.each(diagrams)('$id draws every arrow between adjacent rows with one selectable answer', q => {
  const rows = flowRows(q)
  const depth = new Map(rows.flatMap((row, i) => row.map(n => [n.id, i] as const)))
  expect(depth.size).toBe(q.diagramNodes.length)
  expect(q.correctNodeIds).toHaveLength(1)
  expect(depth.has(q.correctNodeIds[0]!)).toBe(true)
  for (const { from, to } of q.diagramEdges) expect(depth.get(to)).toBe(depth.get(from)! + 1)
})
