import { describe, expect, it } from 'vitest'
import type { ArchitectureRubric } from '../../content/types'
import { gradeArchitecture, type UserGraph } from './graph'

const rubric: ArchitectureRubric = {
  requiredCapabilities: ['client', 'load_balancer', 'service', 'sql_db'],
  acceptableAlternatives: { sql_db: ['nosql_db'] },
  requiredPaths: [
    { from: 'client', to: 'load_balancer' },
    { from: 'load_balancer', to: 'service' },
    { from: 'service', to: 'sql_db' },
  ],
  unsafeFlows: [{ from: 'client', to: 'sql_db' }],
  minSeparation: [{ types: ['service', 'sql_db'], reason: 'layering' }],
  reliabilityChecks: [],
}

describe('graph grading', () => {
  it('penalizes unsafe client to db flow', () => {
    const graph: UserGraph = {
      nodes: [
        { id: 'c', type: 'client', label: 'c' },
        { id: 'db', type: 'sql_db', label: 'db' },
      ],
      edges: [{ source: 'c', target: 'db' }],
    }
    const g = gradeArchitecture(graph, rubric)
    expect(g.score).toBeLessThan(15)
    expect(g.feedback.join(' ')).toContain('Client → SQL DB')
  })

  it('accepts an alternative database for the connection as well as the node', () => {
    const graph: UserGraph = {
      nodes: [
        { id: 'app', type: 'service', label: 'API' },
        { id: 'db', type: 'nosql_db', label: 'Events' },
      ],
      edges: [{ source: 'app', target: 'db' }],
    }
    const test = { ...rubric, requiredCapabilities: ['service', 'sql_db'], requiredPaths: [{ from: 'service', to: 'sql_db' }] } satisfies ArchitectureRubric
    expect(gradeArchitecture(graph, test).score).toBe(30)
    expect(gradeArchitecture(graph, { ...test, requiredCapabilities: ['service', 'sql_db', 'nosql_db'] }).score).toBeLessThan(30)
  })

  it('requires a second service when the diagram calls for communication between services', () => {
    const test = { ...rubric, requiredCapabilities: ['service'], requiredPaths: [{ from: 'service', to: 'service' }] } satisfies ArchitectureRubric
    const graph: UserGraph = {
      nodes: [{ id: 'one', type: 'service', label: 'First' }],
      edges: [{ source: 'one', target: 'one' }],
    }
    expect(gradeArchitecture(graph, test).score).toBeLessThan(30)
    graph.nodes.push({ id: 'two', type: 'service', label: 'Second' })
    graph.edges.push({ source: 'one', target: 'two' })
    expect(gradeArchitecture(graph, test).score).toBe(30)
  })

  it('accepts a signed upload only with an independent permission path for the same client', () => {
    const rules = {
      ...rubric,
      requiredCapabilities: ['client', 'service', 'blob_storage'],
      requiredPaths: [],
      unsafeFlows: [{ from: 'client', to: 'blob_storage' }],
    } satisfies ArchitectureRubric
    const graph: UserGraph = {
      nodes: [
        { id: 'c', type: 'client', label: 'Phone' },
        { id: 'd', type: 'client', label: 'Second phone' },
        { id: 's', type: 'service', label: 'Upload service' },
        { id: 'o', type: 'blob_storage', label: 'Originals' },
      ],
      edges: [{ source: 'c', target: 'o', label: 'Signed upload' }, { source: 'o', target: 's' }, { source: 'd', target: 's' }],
    }
    expect(gradeArchitecture(graph, rules).score).toBeLessThan(30)
    graph.edges.push({ source: 'c', target: 's' })
    expect(gradeArchitecture(graph, rules).score).toBe(30)
    graph.edges[0]!.label = undefined
    expect(gradeArchitecture(graph, rules).score).toBeLessThan(30)
  })

  it('does not max score when adding every component', () => {
    const graph: UserGraph = {
      nodes: [
        { id: 'c', type: 'client', label: 'c' },
        { id: 'lb', type: 'load_balancer', label: 'lb' },
        { id: 's', type: 'service', label: 's' },
        { id: 'db', type: 'sql_db', label: 'db' },
        { id: 'x', type: 'worker', label: 'w' },
      ],
      edges: [
        { source: 'c', target: 'lb' },
        { source: 'lb', target: 's' },
        { source: 's', target: 'db' },
      ],
    }
    const g = gradeArchitecture(graph, rubric)
    expect(g.score).toBeLessThanOrEqual(30)
    expect(g.score).toBeGreaterThan(10)
  })

  it('does not flag a layered design whose client reaches the DB only through services', () => {
    const graph: UserGraph = {
      nodes: [
        { id: 'c', type: 'client', label: 'c' },
        { id: 'lb', type: 'load_balancer', label: 'lb' },
        { id: 's', type: 'service', label: 's' },
        { id: 'db', type: 'sql_db', label: 'db' },
      ],
      edges: [
        { source: 'c', target: 'lb' },
        { source: 'lb', target: 's' },
        { source: 's', target: 'db' },
      ],
    }
    const g = gradeArchitecture(graph, rubric)
    expect(g.score).toBe(30)
    expect(g.feedback.some((f) => f.startsWith('Unsafe'))).toBe(false)
  })
})
