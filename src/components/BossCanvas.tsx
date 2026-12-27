import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArchNode } from './canvas/ArchNode'
import { TypeGlyph } from './canvas/TypeGlyph'
import { Mascot } from './art/Mascot'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  MarkerType,
  useNodesState,
  useEdgesState,
  useNodesInitialized,
  useReactFlow,
  type Connection,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { CanvasComponentType } from '../content/types'
import { SIGNED_UPLOAD, typeLabels } from '../content/canvas'

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches)
  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)')
    if (!mq) return
    const on = () => setCoarse(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return coarse
}

const palette: CanvasComponentType[] = [
  'client', 'load_balancer', 'service', 'sql_db', 'cache', 'api_gateway',
  'nosql_db', 'queue', 'worker', 'cdn', 'blob_storage', 'search', 'dns',
]

export interface CanvasSnapshot {
  nodes: { id: string; type: CanvasComponentType; label: string; position: { x: number; y: number } }[]
  edges: { id: string; source: string; target: string; label?: string }[]
}

interface Props {
  initial?: CanvasSnapshot
  /** Omitting onChange displays a saved diagram without editing controls. */
  onChange?: (snap: CanvasSnapshot) => void
  suggested?: CanvasComponentType[]
}

const nodeName = (n: Node) => String(n.data.label)
const nodeTypes = { arch: ArchNode }
const fitOptions = { maxZoom: 1.1, padding: 0.18 }

/** Only reframe on changes to the set of components. Dragging or selecting should never reset zoom. */
function FitComponents({ count }: { count: number }) {
  const ready = useNodesInitialized()
  const { fitView } = useReactFlow()
  const last = useRef(0)
  useEffect(() => {
    if (!count) last.current = 0
    else if (ready && count !== last.current) {
      last.current = count
      void fitView(fitOptions)
    }
  }, [count, ready, fitView])
  return null
}

function addNode(type: CanvasComponentType, nodes: Node[], columns: number): Node {
  const max = nodes.reduce((m, n) => Math.max(m, Number(n.id.replace(/^n/, '')) || 0), 0)
  const base = typeLabels[type]
  let label = base
  for (let i = 2; nodes.some(n => nodeName(n) === label); i++) label = base + ' ' + i
  // Deleting a node can leave a hole. Reuse the first free position instead of overlapping a survivor.
  let slot = 0
  const point = (i: number) => ({ x: (i % columns) * 192, y: Math.floor(i / columns) * 118 })
  while (nodes.some(n => Math.abs(n.position.x - point(slot).x) < 158 && Math.abs(n.position.y - point(slot).y) < 88)) slot++
  return {
    id: 'n' + (max + 1), position: point(slot), type: 'arch', data: { label, componentType: type },
  }
}

function snapshot(nodes: Node[], edges: Edge[]): CanvasSnapshot {
  return {
    nodes: nodes.map(n => ({
      id: n.id, type: n.data.componentType as CanvasComponentType, label: nodeName(n), position: n.position,
    })),
    edges: edges.map(e => ({
      id: e.id, source: e.source, target: e.target, label: typeof e.label === 'string' ? e.label : undefined,
    })),
  }
}

export function BossCanvas({ initial, onChange, suggested = [] }: Props) {
  const coarse = useCoarsePointer()
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    (initial?.nodes ?? []).map(n => ({
      id: n.id, position: n.position, data: { label: n.label, componentType: n.type }, type: 'arch',
    })),
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial?.edges ?? [])
  const [more, showMore] = useState(false)
  const [chain, setChain] = useState(false)
  const [source, setSource] = useState('')
  const [target, setTarget] = useState('')
  const [history, remember] = useState<{ nodes: Node[]; edges: Edge[] }[]>([])
  const [message, say] = useState('')
  const editable = !!onChange
  const board = useRef<HTMLDivElement>(null)
  const nameById = new Map(nodes.map(n => [n.id, nodeName(n)]))
  const from = nameById.has(source) ? source : nodes.at(-2)?.id ?? nodes[0]?.id ?? ''
  const to = nameById.has(target) ? target : nodes.at(-1)?.id ?? ''
  const duplicate = edges.some(e => e.source === from && e.target === to)
  const uploads = edges.filter(e =>
    nodes.find(n => n.id === e.source)?.data.componentType === 'client' &&
    nodes.find(n => n.id === e.target)?.data.componentType === 'blob_storage')
  const shortlist = new Set(suggested)
  const ordered = [...palette.filter(p => shortlist.has(p)), ...palette.filter(p => !shortlist.has(p))]

  // Pointer selection, measured dimensions and viewport changes are not edits to the saved diagram.
  const last = useRef(JSON.stringify(snapshot(nodes, edges)))
  const emit = useEffectEvent((current: CanvasSnapshot) => onChange?.(current))
  useEffect(() => {
    const current = snapshot(nodes, edges)
    const serialised = JSON.stringify(current)
    if (serialised === last.current) return
    last.current = serialised
    emit(current)
  }, [nodes, edges])

  const checkpoint = () => remember(before => [...before.slice(-29), { nodes, edges }])
  const undo = () => {
    const previous = history.at(-1)
    if (!previous) return
    setNodes(previous.nodes)
    setEdges(previous.edges)
    remember(history.slice(0, -1))
    setSource('')
    setTarget('')
    say('Undid the last diagram change.')
  }
  const connect = (connection: Pick<Connection, 'source' | 'target'>) => {
    if (connection.source === connection.target ||
        edges.some(e => e.source === connection.source && e.target === connection.target)) return
    checkpoint()
    setEdges(addEdge({ ...connection, id: 'e-' + connection.source + '-' + connection.target }, edges))
    say(`Connected ${nameById.get(connection.source)} to ${nameById.get(connection.target)}.`)
  }
  const add = (type: CanvasComponentType) => {
    checkpoint()
    const next = addNode(type, nodes, (board.current?.clientWidth ?? 600) < 460 ? 2 : 3)
    const previous = nodes.at(-1)
    setNodes([...nodes, next])
    setSource(previous?.id ?? next.id)
    setTarget(next.id)
    if (chain && previous) {
      setEdges(addEdge({ source: previous.id, target: next.id, id: 'e-' + previous.id + '-' + next.id }, edges))
      say(`Added ${nodeName(next)} after ${nodeName(previous)}.`)
    } else say(`Added ${nodeName(next)}.`)
  }
  const removeNode = (id: string) => {
    checkpoint()
    setNodes(nodes.filter(n => n.id !== id))
    setEdges(edges.filter(e => e.source !== id && e.target !== id))
    say(`Removed ${nameById.get(id)} and its connections.`)
  }
  const removeEdge = (edge: Edge) => {
    checkpoint()
    setEdges(edges.filter(e => e.id !== edge.id))
    say(`Removed the connection from ${nameById.get(edge.source)} to ${nameById.get(edge.target)}.`)
  }

  return (
    <div className="builder space-y-3">
      {editable && <div className="flex items-center flex-wrap justify-between gap-x-2">
        <label className="flex min-h-11 gap-2 items-center text-sm font-extrabold cursor-pointer">
          <input type="checkbox" checked={chain} onChange={e => setChain(e.currentTarget.checked)} />
          Connect as I add
        </label>
        <button type="button" className="btn-text text-sm text-teal" disabled={!history.length} onClick={undo}>Undo</button>
      </div>}
      <div className={editable ? 'builder-grid' : ''}>
        {editable && <aside className="builder-tools" aria-label="Canvas tools" data-more={more}>
          <div className="builder-palette">
            {ordered.map(type =>
              <button type="button" key={type} className={`palette-btn ${shortlist.has(type) ? 'palette-btn-suggested' : ''}`}
                onClick={() => add(type)}>
                <TypeGlyph type={type} />
                <span className="sr-only">+ </span>
                {typeLabels[type]}
              </button>)}
          </div>
          <button type="button" aria-expanded={more} className="btn-text text-teal text-sm" onClick={() => showMore(!more)}>
            {more ? 'Fewer components' : 'All components'}
          </button>
        </aside>}
        <div className="min-w-0">
          <div className="flex items-start justify-between mb-2 flex-wrap gap-x-2 text-sm font-bold text-dim">
            <span role="status" className="text-teal-shadow">{message || (nodes.length ? 'Your diagram' : 'Add a component to start.')}</span>
            <span>{nodes.length} {nodes.length === 1 ? 'node' : 'nodes'} · {edges.length} {edges.length === 1 ? 'arrow' : 'arrows'}</span>
          </div>
          <div ref={board} className={`boss-flow relative h-[440px] max-sm:h-[min(340px,47dvh)] rounded-[20px] ${coarse ? 'boss-flow-touch' : ''} border-2 border-rail overflow-hidden bg-paper-2`}>
            {nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-5 text-center">
                <div className="max-w-56">
                  <Mascot mood="think" size={72} className="mx-auto" />
                  <p className="font-display text-lg text-chalk mt-1">Where does it start?</p>
                  <p className="text-sm font-semibold text-dim mt-1">Add the caller, then the part that receives its request.</p>
                </div>
              </div>
            )}
            <ReactFlow
              nodeTypes={nodeTypes} nodes={nodes} edges={edges}
              onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={editable ? connect : undefined}
              nodesDraggable={editable} nodesConnectable={editable} elementsSelectable={editable}
              deleteKeyCode={editable ? ['Backspace', 'Delete'] : null}
              onNodeDragStart={checkpoint} minZoom={0.15}
              onBeforeDelete={async () => { checkpoint(); say('Removed the selection.'); return true }}
              isValidConnection={e => e.source !== e.target}
              colorMode="light" panOnDrag={!coarse} preventScrolling={false}
              fitView fitViewOptions={fitOptions}
              defaultEdgeOptions={{ style: { stroke: 'var(--color-slate-soft)', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--color-slate-soft)' } }}
            >
              <FitComponents count={nodes.length} />
              <Background color="var(--color-canvas-dot)" gap={24} size={2} />
              <MiniMap pannable zoomable nodeColor="var(--color-minimap-node)" maskColor="var(--color-minimap-mask)" style={{ background: 'var(--color-card)' }} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
          {coarse && editable && <p className="mt-2 text-sm font-bold text-dim" data-testid="canvas-touch-hint">
            Drag a component to move it. Pinch to zoom or swipe the empty canvas to scroll.
          </p>}
          {editable && nodes.length >= 2 && (
            <div className="mt-3">
              <div className="builder-connect">
                <label className="block min-w-0 text-sm font-extrabold">
                  From
                  <select className="mt-1 w-full field" value={from} onChange={e => setSource(e.currentTarget.value)}>
                    {nodes.map(n => <option key={n.id} value={n.id}>{nodeName(n)}</option>)}
                  </select>
                </label>
                <label className="block min-w-0 text-sm font-extrabold">
                  To
                  <select className="mt-1 w-full field" value={to} onChange={e => setTarget(e.currentTarget.value)}>
                    {nodes.map(n => <option key={n.id} value={n.id}>{nodeName(n)}</option>)}
                  </select>
                </label>
                <button type="button" className="btn-sky btn-sm" disabled={duplicate || from === to}
                  onClick={() => connect({ source: from, target: to })}>
                  {duplicate ? 'Connected' : 'Connect'}
                </button>
              </div>
              <p className="text-sm font-bold text-dim mt-2">
                {from === to ? 'Choose two different components.' : 'Use the menus or drag from a right dot to a left dot.'}
              </p>
              {uploads.map(link => (
                <label key={link.id} className="flex items-center gap-2 min-h-11 mt-2 cursor-pointer font-bold text-sm">
                  <input type="checkbox" checked={link.label === SIGNED_UPLOAD} onChange={event => {
                    checkpoint()
                    const label = event.currentTarget.checked ? SIGNED_UPLOAD : undefined
                    setEdges(edges.map(e => e === link ? { ...e, label } : e))
                  }} />
                  {nameById.get(link.source)} → {nameById.get(link.target)} uses a signed upload from the service
                </label>
              ))}
            </div>
          )}
          {editable && nodes.length > 0 && (
            <details className="mt-2 text-sm">
              <summary className="min-h-11 py-3 cursor-pointer font-extrabold text-teal-shadow">Edit components and connections</summary>
              <ul className="divide-y-2 divide-rail">
                {nodes.map(n => (
                  <li key={n.id} className="flex gap-2 items-center">
                    <TypeGlyph type={n.data.componentType as CanvasComponentType} />
                    <span className="flex-1 font-bold">{nodeName(n)}</span>
                    <button type="button" className="btn-text text-wrong-ink font-bold" aria-label={`Remove ${nodeName(n)}`} onClick={() => removeNode(n.id)}>Remove</button>
                  </li>
                ))}
                {edges.map(e =>
                  <li className="flex items-center gap-2" key={e.id}>
                    <span className="flex-1 font-bold">{nameById.get(e.source)} → {nameById.get(e.target)}</span>
                    <button type="button" aria-label={`Disconnect ${nameById.get(e.source)} from ${nameById.get(e.target)}`}
                      className="btn-text text-wrong-ink" onClick={() => removeEdge(e)}>Remove</button>
                  </li>)}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
