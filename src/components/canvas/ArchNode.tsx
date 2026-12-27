import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { CanvasComponentType } from '../../content/types'
import { typeLabels } from '../../content/canvas'
import { TypeGlyph } from './TypeGlyph'
import { typeStyle } from './typeStyle'

export function ArchNode({ data }: NodeProps) {
  const componentType = (data as { componentType?: CanvasComponentType }).componentType ?? 'service'
  const label = String((data as { label?: string }).label ?? typeLabels[componentType])
  const st = typeStyle(componentType)
  return (
    <div className="arch-node" style={{ ['--node-bg' as string]: st.bg, ['--node-bd' as string]: st.bd }}>
      <Handle type="target" position={Position.Left} className="arch-handle" />
      <div className="arch-node-type flex items-center justify-center gap-1.5" style={{ color: st.ink }}>
        <TypeGlyph type={componentType} size={18} />
        {typeLabels[componentType]}
      </div>
      {label.toLowerCase() !== typeLabels[componentType].toLowerCase() && <div className="arch-node-label">{label}</div>}
      <Handle type="source" position={Position.Right} className="arch-handle" />
    </div>
  )
}
