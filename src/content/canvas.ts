import type { CanvasComponentType } from './types'

export const SIGNED_UPLOAD = 'Signed upload'

export const typeLabels: Record<CanvasComponentType, string> = {
  client: 'Client',
  dns: 'DNS',
  load_balancer: 'Load Balancer',
  api_gateway: 'API Gateway',
  service: 'Service',
  cache: 'Cache',
  sql_db: 'SQL DB',
  nosql_db: 'NoSQL DB',
  queue: 'Queue',
  cdn: 'CDN',
  blob_storage: 'Blob Storage',
  search: 'Search',
  worker: 'Worker',
}
