import type { CanvasComponentType } from '../../content/types'

/** Pastel family per component role (see DESIGN.md "Boss canvas") */
const FAMILY = {
  edge: { bg: 'var(--color-sky)', bd: 'var(--color-sky-edge)', ink: 'var(--color-teal)' },
  traffic: { bg: 'var(--color-lilac-soft)', bd: 'var(--color-lilac-edge)', ink: 'var(--color-lilac-deep)' },
  compute: { bg: 'var(--color-right-wash-2)', bd: 'var(--color-right-edge-2)', ink: 'var(--color-hero-deep)' },
  cache: { bg: 'var(--color-cache-soft)', bd: 'var(--color-cache-edge)', ink: 'var(--color-cache-ink)' },
  data: { bg: 'var(--color-flame-wash)', bd: 'var(--color-data-edge)', ink: 'var(--color-flame-deep)' },
  queue: { bg: 'var(--color-queue-soft)', bd: 'var(--color-queue-edge)', ink: 'var(--color-queue-ink)' },
} as const

export const TYPE_FAMILY: Record<CanvasComponentType, keyof typeof FAMILY> = {
  client: 'edge',
  dns: 'edge',
  cdn: 'edge',
  load_balancer: 'traffic',
  api_gateway: 'traffic',
  service: 'compute',
  worker: 'compute',
  cache: 'cache',
  sql_db: 'data',
  nosql_db: 'data',
  blob_storage: 'data',
  search: 'data',
  queue: 'queue',
}

export function typeStyle(t: CanvasComponentType) {
  return FAMILY[TYPE_FAMILY[t] ?? 'compute']
}
