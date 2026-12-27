import type { SpotBottleneckQuestion } from '../../content/types'

export type Component = SpotBottleneckQuestion['diagramNodes'][number]

/** Each arrow spans one row. Walking in both directions keeps a second source
 * aligned with its target even when it joins a longer chain of requests. */
export function flowRows({ diagramNodes, diagramEdges }: SpotBottleneckQuestion) {
  const levels = new Map<string, number>()
  const pending = [diagramNodes[0]!.id]
  levels.set(pending[0]!, 0)
  for (const id of pending) {
    for (const { from, to } of diagramEdges) {
      if (from !== id && to !== id) continue
      const other = from === id ? to : from
      if (!levels.has(other)) {
        levels.set(other, levels.get(id)! + (from === id ? 1 : -1))
        pending.push(other)
      }
    }
  }
  const first = Math.min(...levels.values())
  const rows: Component[][] = []
  for (const n of diagramNodes) {
    const level = (levels.get(n.id) ?? first) - first
    const row = rows[level] ?? []
    row.push(n)
    rows[level] = row
  }
  return rows
}
