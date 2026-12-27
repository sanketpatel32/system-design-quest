#!/usr/bin/env node
/**
 * Assemble scripts/authored/*.json into src/content/generated/topics.json
 */
import { readFileSync, readdirSync } from 'node:fs'
import { writeGenerated } from './write-generated.mjs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const authoredDir = join(root, 'scripts/authored')
const out = join(root, 'src/content/generated/topics.json')

const files = readdirSync(authoredDir)
  .filter((f) => f.endsWith('.json'))
  .sort()

const topics = []
for (const f of files) {
  const chunk = JSON.parse(readFileSync(join(authoredDir, f), 'utf8'))
  if (!Array.isArray(chunk)) throw new Error(`${f} must be a JSON array`)
  topics.push(...chunk)
}

// Merge deep lessons (scripts/authored/deep/*.json: { "<topicId>": { ...DeepLesson, extraQuestions?: Question[] } })
const deepDir = join(authoredDir, 'deep')
let deepCount = 0
try {
  for (const f of readdirSync(deepDir).filter((x) => x.endsWith('.json')).sort()) {
    const chunk = JSON.parse(readFileSync(join(deepDir, f), 'utf8'))
    for (const [id, entry] of Object.entries(chunk)) {
      const t = topics.find((x) => x.id === Number(id))
      if (!t) throw new Error(`${f}: unknown topic ${id}`)
      const { extraQuestions = [], ...deep } = entry
      t.deep = deep
      const have = new Set(t.questions.map((q) => q.id))
      for (const q of extraQuestions) if (!have.has(q.id)) t.questions.push(q)
      deepCount += 1
    }
  }
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}

// Merge in-lesson interactives (scripts/authored/interactive/*.json: { "<topicId>": Interactive })
const interDir = join(authoredDir, 'interactive')
let interCount = 0
try {
  for (const f of readdirSync(interDir).filter((x) => x.endsWith('.json')).sort()) {
    const chunk = JSON.parse(readFileSync(join(interDir, f), 'utf8'))
    for (const [id, entry] of Object.entries(chunk)) {
      const t = topics.find((x) => x.id === Number(id))
      if (!t) throw new Error(`${f}: unknown topic ${id}`)
      if (t.interactive) throw new Error(`${f}: topic ${id} has two interactives`)
      t.interactive = entry
      interCount += 1
    }
  }
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}

// Merge boss study briefs (scripts/authored/boss-deep/*.json: { "<topicId>": BossDeep })
const bossDeepDir = join(authoredDir, 'boss-deep')
let bossDeepCount = 0
try {
  for (const f of readdirSync(bossDeepDir).filter((x) => x.endsWith('.json')).sort()) {
    const chunk = JSON.parse(readFileSync(join(bossDeepDir, f), 'utf8'))
    for (const [id, entry] of Object.entries(chunk)) {
      const t = topics.find((x) => x.id === Number(id))
      if (!t || t.kind !== 'boss') throw new Error(`${f}: ${id} is not a boss topic`)
      t.bossDeep = entry
      bossDeepCount += 1
    }
  }
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}

// Scenario-specific interview reference data: API sketch, out-of-scope list and the key trade-off per boss
const interviewFile = join(authoredDir, 'boss-interview', 'interview.json')
try {
  const ref = JSON.parse(readFileSync(interviewFile, 'utf8'))
  for (const [id, r] of Object.entries(ref)) {
    const t = topics.find((x) => x.id === Number(id))
    if (!t || t.kind !== 'boss') throw new Error(`boss-interview: ${id} is not a boss topic`)
    t.boss.exampleApi = r.api.join('\n')
    t.boss.exclusions = r.outOfScope
    t.boss.tradeoffAnalysis = r.tradeoff
    if (t.bossDeep) t.bossDeep.requirements.outOfScope = r.outOfScope
  }
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}

// Option-length balance edits (scripts/option-balance.json: { "<questionId>": [["old label", "new label"], ...] }).
// Hand-written rewrites so the correct option does not stand out by length; a stale entry fails the build.
{
  const edits = JSON.parse(readFileSync(join(root, 'scripts/option-balance.json'), 'utf8'))
  const byId = new Map()
  for (const t of topics) for (const q of [...(t.questions ?? []), ...(t.bossStages ?? []).flatMap((st) => st.questions ?? [])]) byId.set(q.id, [...(byId.get(q.id) ?? []), q])
  for (const [qid, pairs] of Object.entries(edits)) {
    const qs = byId.get(qid)
    if (!qs) throw new Error(`option-balance.json: unknown question ${qid}`)
    for (const [from, to] of pairs) {
      let hit = false
      for (const q of qs) for (const c of q.choices ?? []) if (c.label === from) { c.label = to; hit = true }
      if (!hit) throw new Error(`option-balance.json: ${qid} has no option "${from}"`)
    }
  }
}

// Render powers as real superscripts everywhere (10^5 -> 10⁵); the source keeps the ASCII form
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const supify = (v) =>
  typeof v === 'string'
    ? v.replace(/(\d)\^(\d+)/g, (_, b, e) => b + [...e].map((d) => SUP[d]).join(''))
    : Array.isArray(v)
      ? v.map(supify)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'diagram' && typeof x === 'string' && x.startsWith('<svg') ? x : supify(x)]))
        : v
for (let i = 0; i < topics.length; i++) topics[i] = supify(topics[i])

topics.sort((a, b) => a.id - b.id)
await writeGenerated(out, JSON.stringify(topics, null, 2))
console.log(`Assembled ${topics.length} topics from ${files.length} files (+${deepCount} deep lessons, +${bossDeepCount} boss briefs, +${interCount} interactives) -> ${out}`)
