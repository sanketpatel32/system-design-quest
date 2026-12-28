// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import init, { type Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import { sqlExercises } from '../../content/sqlExercises'
import { fullCatalog } from '../../test/topics'
import { quickEdits, runSql } from './sql'

describe('SQLite exercises', () => {
  let sqlite: Sqlite3Static
  beforeAll(async () => {
    sqlite = await init()
    sqlite.config.warn = () => {}
  })
  it('gives each SQL exercise a card and a runnable solution', () => {
    expect(fullCatalog.flatMap(t => t.cards.filter(c => c.demo === 'sql').map(c => c.id)).sort()).toEqual(Object.keys(sqlExercises).sort())
    for (const [id, exercise] of Object.entries(sqlExercises)) {
      const execute = (query: string) => runSql(sqlite, { exercise, query })
      expect(execute(exercise.starter), id).not.toMatchObject({ match: true })
      expect(execute(exercise.example), id).toMatchObject({ match: true })
      expect(execute(exercise.example), id).toMatchObject({ match: true })
    }
  })
  it('enforces constraints and starts fresh after a mistake', () => {
    const exercise = sqlExercises['t261-c3']!
    const execute = (query: string) => runSql(sqlite, { exercise, query })
    expect(execute(exercise.starter)).toMatchObject({ error: expect.stringMatching(/FOREIGN KEY/) })
    expect(execute('INSERT INTO orders VALUES (42, 8, 500)')).toMatchObject({ match: false, rows: [[42, 'Asha', 500]] })
    expect(execute('INSER INTO orders VALUES (42, 7, 500);')).toMatchObject({ error: expect.stringMatching(/spelling.*INSER.*Did you mean INSERT/) })
    expect(execute('SELECT * FROM orders')).toMatchObject({ match: false, rows: [], feedback: expect.stringContaining('only reads') })
    expect(execute('DELETE FROM orders;')).toMatchObject({ match: false, rows: [], changes: 0, feedback: expect.stringContaining('No rows changed') })
    expect(execute('SELECT 1; SELECT 2;')).toMatchObject({ error: expect.any(String) })
    expect(execute('WITH RECURSIVE t(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM t) SELECT sum(i) FROM t'))
      .toMatchObject({ error: expect.stringContaining('too many steps') })
    expect(execute('WITH RECURSIVE t(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM t) SELECT i FROM t'))
      .toMatchObject({ more: true, rows: expect.arrayContaining([[12]]) })
  })
  it('offers distinct one-tap edits with a working query and a useful counterexample', () => {
    for (const [id, exercise] of Object.entries(sqlExercises)) {
      const edits = quickEdits(exercise)
      expect(edits[0]?.query, id).toBe(exercise.starter)
      expect(new Set(edits.map(e => e.query)).size, id).toBeGreaterThanOrEqual(3)
      const replies = edits.map(({ query }) => runSql(sqlite, { exercise, query }))
      expect(replies.filter(r => 'match' in r && r.match), id).toHaveLength(1)
    }
  })
  it('tests the submitted logic again against sold-out inventory and a version conflict', () => {
    const exercise = sqlExercises['t267-c2']!
    for (const query of ['UPDATE stock SET quantity = 8', 'UPDATE stock SET quantity = quantity - 1']) {
      expect(runSql(sqlite, { exercise, query })).toMatchObject({ match: false, feedback: expect.any(String) })
    }
    expect(runSql(sqlite, { exercise: sqlExercises['t72-c3']!, query: "UPDATE menu SET label = 'vegan soup', version = version + 1" }))
      .toMatchObject({ match: false, feedback: expect.stringMatching(/newer version/) })
  })
})
