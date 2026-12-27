import type { CanvasComponentType } from '../../content/types'
import { TYPE_FAMILY, typeStyle } from './typeStyle'

export function TypeGlyph({ type, size = 22 }: { type: CanvasComponentType; size?: number }) {
  const c = typeStyle(type).ink
  const g: Record<string, React.ReactNode> = {
    edge: <><rect x="4" y="4" width="16" height="12" rx="3" fill={c} /><rect x="9" y="17" width="6" height="3" rx="1.5" fill={c} /></>,
    traffic: <><circle cx="6" cy="12" r="3.2" fill={c} /><path d="M9 12h3M12 12l6-6M12 12l6 6M12 12h7" stroke={c} strokeWidth="2.4" strokeLinecap="round" /></>,
    compute: <><rect x="4" y="5" width="16" height="6" rx="2.5" fill={c} /><rect x="4" y="13" width="16" height="6" rx="2.5" fill={c} opacity="0.7" /><circle cx="16.5" cy="8" r="1.3" fill="var(--color-card)" /></>,
    cache: <path d="M13 2 5 13h6l-1 9 8-11h-6z" fill={c} />,
    data: <><ellipse cx="12" cy="6" rx="7" ry="3" fill={c} /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6c0 1.7-3.1 3-7 3S5 7.7 5 6z" fill={c} opacity="0.7" /></>,
    queue: <><rect x="3" y="8" width="5" height="8" rx="2" fill={c} /><rect x="9.5" y="8" width="5" height="8" rx="2" fill={c} opacity="0.8" /><rect x="16" y="8" width="5" height="8" rx="2" fill={c} opacity="0.6" /></>,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      {g[TYPE_FAMILY[type] ?? 'compute']}
    </svg>
  )
}
