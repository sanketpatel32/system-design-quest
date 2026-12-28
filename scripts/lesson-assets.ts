import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { summarise } from '../src/content/summary.ts'
import type { Sketch, Topic } from '../src/content/types.ts'

/** Derive both the index and the individual lessons from the same audited file.
 * Use the same in-memory assets in dev. No extra generated copies in the checkout.
 */
export function lessonFiles(topics: Topic[], drawings: Record<string, Sketch>) {
  const assets = new Map<string, string>()
  function add(name: string, value: unknown) {
    const source = JSON.stringify(value)
    const digest = createHash('sha256').update(source).digest('hex').slice(0, 16)
    const url = `/assets/lessons/${name}-${digest}.json`
    assets.set(url, source)
    return url
  }
  const index = add('index', topics.map(t => summarise(t, add(String(t.id), { ...t, sketch: drawings[t.id] }))))
  return { index, assets }
}

export function lessonAssets(): Plugin {
  const dir = join(import.meta.dirname, '..', 'src/content/generated')
  const path = join(dir, 'topics.json')
  const drawings = join(dir, 'diagrams.json')
  const build = () => lessonFiles(JSON.parse(readFileSync(path, 'utf8')), JSON.parse(readFileSync(drawings, 'utf8')))
  let files: ReturnType<typeof build>
  return {
    name: 'lesson-assets',
    apply: (_config, env) => env.mode !== 'test',
    buildStart() {
      files = build()
      if (!this.meta.watchMode) {
        for (const [url, source] of files.assets) this.emitFile({ type: 'asset', fileName: url.slice(1), source })
      }
    },
    configureServer(server) {
      server.watcher.add([path, drawings])
      server.middlewares.use('/assets/lessons', (req, res) => {
        const key = '/assets/lessons' + req.url?.split('?')[0]
        const body = files.assets.get(key)
        res.setHeader('Content-Type', 'application/json')
        if (!body) res.statusCode = 404
        res.end(body ?? 'null')
      })
    },
    handleHotUpdate(ctx) {
      if (![path, drawings].includes(resolve(ctx.file))) return
      files = build()
      ctx.server.ws.send({ type: 'full-reload' })
      return []
    },
    transformIndexHtml(_html, { bundle }) {
      // Download the shell with the catalogue, but evaluate it only after initCatalog.
      const shell = Object.values(bundle ?? {}).find(file =>
        file.type === 'chunk' && file.facadeModuleId?.endsWith('/src/App.tsx'))
      return [{
        tag: 'link', attrs: { id: 'lesson-index', rel: 'preload', as: 'fetch', crossorigin: '', href: files.index },
        injectTo: 'head-prepend',
      }, ...(shell ? [{
        tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: '/' + shell.fileName },
      }] : [])]
    },
  }
}
