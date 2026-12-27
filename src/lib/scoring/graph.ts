import type { ArchitectureRubric, CanvasComponentType } from '../../content/types'
import { SIGNED_UPLOAD, typeLabels } from '../../content/canvas'

export interface UserGraph {
  nodes: { id: string; type: CanvasComponentType; label: string }[]
  edges: { source: string; target: string; label?: string }[]
}

function acceptedTypes(type: CanvasComponentType, rubric: ArchitectureRubric) {
  // A substitute may stand in for a role, but one node cannot fill two required roles.
  return [type, ...(rubric.acceptableAlternatives[type] ?? []).filter(t => !rubric.requiredCapabilities.includes(t))]
}

function hasPath(
  graph: UserGraph,
  fromTypes: CanvasComponentType[],
  toTypes: CanvasComponentType[],
  fromId?: string,
): boolean {
  const fromNodes = graph.nodes.filter(n => fromTypes.includes(n.type) && (!fromId || fromId === n.id)).map(n => n.id)
  const toNodes = graph.nodes.filter((n) => toTypes.includes(n.type)).map((n) => n.id)
  if (fromNodes.length === 0 || toNodes.length === 0) return false

  const adj = new Map<string, string[]>()
  for (const e of graph.edges) {
    const list = adj.get(e.source) ?? []
    list.push(e.target)
    adj.set(e.source, list)
  }

  const visit = (start: string, targetSet: Set<string>): boolean => {
    const seen = new Set<string>()
    const stack = [start]
    while (stack.length > 0) {
      const cur = stack.pop()
      if (!cur || seen.has(cur)) continue
      seen.add(cur)
      if (cur !== start && targetSet.has(cur)) return true
      for (const n of adj.get(cur) ?? []) stack.push(n)
    }
    return false
  }

  const targets = new Set(toNodes)
  return fromNodes.some((f) => visit(f, targets))
}

// An unsafe flow is a direct edge that skips the layer in between (e.g. client wired straight to the DB).
// Reachability is not enough: in every layered design the client eventually reaches the DB through services.
function hasUnsafeShortcut(
  graph: UserGraph,
  fromType: CanvasComponentType,
  toType: CanvasComponentType,
): boolean {
  const typeOf = new Map(graph.nodes.map((n) => [n.id, n.type]))
  return graph.edges.some(e => {
    if (typeOf.get(e.source) !== fromType || typeOf.get(e.target) !== toType) return false
    // The same client needs a separate path to the service that grants upload permission.
    if (fromType === 'client' && toType === 'blob_storage' && e.label === SIGNED_UPLOAD) {
      const withoutUploads = graph.edges.filter(link => typeOf.get(link.target) !== 'blob_storage')
      return !hasPath({ ...graph, edges: withoutUploads }, ['client'], ['service'], e.source)
    }
    return true
  })
}

export interface GraphGrade {
  score: number
  max: number
  feedback: string[]
}

export function gradeArchitecture(
  graph: UserGraph,
  rubric: ArchitectureRubric,
  maxPoints = 30,
): GraphGrade {
  const feedback: string[] = []
  if (graph.nodes.length === 0) {
    return { score: 0, max: maxPoints, feedback: ['Add components and connect the request path.'] }
  }

  const capTotal = rubric.requiredCapabilities.length
  let capScore = 0
  for (const cap of rubric.requiredCapabilities) {
    const types = acceptedTypes(cap, rubric)
    if (graph.nodes.some(n => types.includes(n.type))) {
      capScore += 1
    } else {
      feedback.push(`Add ${types.map(type => typeLabels[type]).join(' or ')} to the diagram.`)
    }
  }

  const pathTotal = rubric.requiredPaths.length
  let pathScore = 0
  for (const p of rubric.requiredPaths) {
    const from = acceptedTypes(p.from, rubric)
    const to = acceptedTypes(p.to, rubric)
    if (hasPath(graph, from, to)) {
      pathScore += 1
    } else {
      feedback.push(p.from === p.to
        ? `Connect two different ${typeLabels[p.from]} nodes to show how they communicate.`
        : `Show a path from ${typeLabels[p.from]} to ${to.map(t => typeLabels[t]).join(' or ')}. Check the arrow direction.`)
    }
  }

  let reliability = 1
  for (const flow of rubric.unsafeFlows) {
    if (!hasUnsafeShortcut(graph, flow.from, flow.to)) continue
    reliability = 0.4
    feedback.push(flow.to === 'blob_storage'
      ? 'Route the upload through your service, or show a path to the service for permission and mark the transfer as a signed upload.'
      : `Remove the direct ${typeLabels[flow.from]} → ${typeLabels[flow.to]} connection. Show where the service checks access first.`)
  }

  const capRatio = capTotal === 0 ? 1 : capScore / capTotal
  const pathRatio = pathTotal === 0 ? 1 : pathScore / pathTotal
  const raw = (capRatio * 0.55 + pathRatio * 0.45) * reliability
  const score = Math.round(raw * maxPoints)

  if (feedback.length === 0) {
    feedback.push('Architecture covers required paths without unsafe shortcuts.')
  }

  return { score, max: maxPoints, feedback }
}
