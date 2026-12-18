import { describe, expect, it } from 'vitest'
import { migrateState, parseImportedJson } from './migrate'

describe('storage migrate', () => {
  it.each(['{not json', '{}', 'null', '{"version":3,"xp":0,"topicProgress":{},"srs":null}'])('rejects invalid imports without replacing progress (%s)', (input) => {
    expect(() => parseImportedJson(input)).toThrow()
  })

  it('keeps only saved data when exporting and restoring progress', () => {
    const data = migrateState({ version: 2, xp: 42, topicProgress: {}, markActive() {} })
    expect(structuredClone(data)).toEqual(data)
    const restored = parseImportedJson(JSON.stringify({ ...data, markActive: 'untrusted' }))
    expect(restored).toEqual(data)
    expect(restored.xp).toBe(42)
  })

  it('migrates older versions', () => {
    const s = migrateState({ version: 1, xp: 10 })
    expect(s.version).toBeGreaterThanOrEqual(2)
    expect(s.unlockedTopicIds).toContain(1)
  })
})
