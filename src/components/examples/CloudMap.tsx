import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function MeshCount() {
  const [size, setSize] = useState(4)
  const [hub, shared] = useState(false)
  const nodes = Array.from({ length: size }, (_, i) => {
    const angle = 2 * Math.PI * i / size
    return { x: 112 + 93 * Math.sin(angle), y: 112 - 93 * Math.cos(angle) }
  })
  const centre = { x: 112, y: 112 }
  return (
    <div className="card-demo" data-testid="mesh-count">
      <p className="font-bold">Connect every pair of networks. Add a site and compare how many new links each design needs.</p>
      <Choice label="Design" labels={['Direct links', 'Shared hub']} index={Number(hub)} choose={i => shared(!!i)} />
      <label className="flex items-center flex-wrap gap-x-3 text-sm font-bold">
        Networks · {size}
        <input type="range" min={3} max={15} step={1} value={size} onChange={e => setSize(e.currentTarget.valueAsNumber)}
          className="min-w-0 flex-auto h-11 accent-teal-shadow" />
      </label>
      <div className="bg-card rounded-xl p-3 flex items-center flex-wrap gap-3">
        <svg viewBox="0 0 224 224" className="w-44 max-w-full mx-auto" aria-hidden>
          {nodes.map(({ x, y }, i) => (hub ? [centre] : nodes.slice(0, i)).map((to, k) => (
            <line key={i + '-' + k} x1={x} y1={y} x2={to.x} y2={to.y}
              stroke={i === size - 1 ? 'var(--color-flame-ink-2)' : 'var(--color-teal-shadow)'}
              opacity={i === size - 1 || hub ? 1 : .5} strokeWidth={i === size - 1 ? 3 : 1.5} />
          )))}
          {hub && <rect x="95" y="95" rx="7" width="34" height="34" fill="var(--color-teal-shadow)" />}
          {nodes.map(({ x, y }, i) => <g key={i}>
            <circle cx={x} cy={y} r={13} fill={i === size - 1 ? 'var(--color-flame-ink-2)' : 'var(--color-teal-shadow)'} />
            <text textAnchor="middle" x={x} y={y + 5} fontWeight="800" fontSize="14" fill="var(--color-card)">{i + 1}</text>
          </g>)}
        </svg>
        <div className="text-sm flex-[1_1_9rem]" role="status" aria-atomic>
          <strong className="font-display text-xl">{hub ? size + ' attachments' : size * (size - 1) / 2 + ' peerings'}</strong>
          <p className="font-bold text-flame-ink-2">Site {size} added {hub ? 'one link' : size - 1 + ' links'}.</p>
          <p className="mt-1">{hub ? 'The hub still needs routing rules.' : size + ' × ' + (size - 1) + ' ÷ 2 counts each pair once.'}</p>
        </div>
      </div>
    </div>
  )
}

export function LunchRoute() {
  const [app, allow] = useState(true)
  const [reply, permit] = useState(false)
  const [route, connect] = useState(false)
  const reason = !app ? 'The database’s security group declines the app’s connection.' :
    !reply ? 'The database can receive the request. Its subnet ACL blocks the reply.' :
      'The database answers over the existing connection. The app gets an order number.'
  return (
    <div className="card-demo" data-testid="lunch-route">
      <p className="font-bold">A shop can take orders with a cached menu. Fix the order and the separate menu refresh.</p>
      <Toggle label="Database allows the app’s group" on={app} change={allow} />
      <Toggle label="Subnet ACL permits the reply" on={reply} change={permit} />
      <Toggle label="Worker can reach supplier via NAT" on={route} change={connect} />
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm">
        <p className="font-mono">Shop → App {app ? '→' : '×'} DB {app && (reply ? '→ App' : '× Reply')}</p>
        <p className="my-1 font-bold">Order · {app && reply ? 'Confirmed' : 'Timed out'}</p>
        <p>{reason}</p>
        <div className="border-t border-rail mt-2 pt-2">
          <p className="font-mono">Worker {route ? '→ NAT →' : '×'} Supplier</p>
          <p className="font-bold mt-1">Menu · {route ? 'Today' : 'Yesterday'}</p>
        </div>
      </div>
    </div>
  )
}
