import { readFileSync } from 'node:fs'
import { writeGenerated } from './write-generated.mjs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { sets } from '../src/content/sets.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const topics = JSON.parse(readFileSync(join(root, 'src/content/generated/topics.json'), 'utf8'))
const ORIGIN = 'https://system-design-quest-phi.vercel.app'

const sections = [
  'system-design', 'frontend', 'backend', 'networking',
  'databases', 'os-concurrency', 'security', 'cloud-devops',
]

const paths = [
  '/',
  '/find',
  '/sets',
  ...sets.map((s) => `/sets/${s.slug}`),
  ...sections.map((s) => `/s/${s}`),
  '/play',
  '/interview',
  '/revision',
  '/cheat-sheet',
  '/settings',
  ...topics.map((t) => `/topic/${t.slug}`),
  ...topics.filter((t) => t.kind !== 'boss').map((t) => `/quiz/${t.slug}`),
  ...topics.filter((t) => t.kind === 'boss').map((t) => `/boss/${t.slug}`),
]

const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  paths.map((p) => `  <url><loc>${ORIGIN}${p}</loc></url>`).join('\n') +
  '\n</urlset>\n'

await writeGenerated(join(root, 'public/sitemap.xml'), xml)
console.log(`sitemap.xml: ${paths.length} URLs`)
