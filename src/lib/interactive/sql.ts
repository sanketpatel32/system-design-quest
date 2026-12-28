import type { Database, Sqlite3Static, SqlValue } from '@sqlite.org/sqlite-wasm'

export type SqlExercise = {
  task: string
  setup: string
  starter: string
  /** A single decision learners can try without typing on a small screen. */
  variants: [label: string, original: string, ...alternatives: string[]]
  example: string
  /** After a write, inspect the table instead of comparing a textual diff. */
  inspect?: string
  /** For plan exercises the same rows must be found via a named index. */
  searchIndex?: string
  expected: (number | string | null)[][]
  /** Re-run a candidate on changed sample data, e.g. a newer version or a sold-out item. */
  checks?: { change: string; expected: SqlExercise['expected']; feedback: string }[]
  hint: string
  solved: string
}

export type SqlResult = {
  columns: string[]
  rows: (number | string | null)[][]
  more: boolean
  match: boolean
  changes?: number
  feedback?: string
  plan: string[]
}

export type SqlRequest = { exercise: SqlExercise; query: string }
export type SqlReply = SqlResult | { error: string }

export function quickEdits({ starter, variants: [, original, ...changes] }: SqlExercise) {
  return [original, ...changes].map(fragment => ({
    fragment, query: starter.replace(original, () => fragment),
  }))
}

function cell(value: SqlValue) {
  if (value === null || typeof value === 'number') return value
  if (typeof value === 'bigint') return value.toString()
  if (typeof value !== 'string') return 'Binary · ' + value.byteLength + ' bytes'
  return value.length > 160 ? value.slice(0, 159) + '…' : value
}

function execute(db: Database, query: string) {
  const statement = db.prepare(query)
  try {
    const columns = statement.columnCount ? statement.getColumnNames() : []
    const rows: SqlResult['rows'] = []
    while (statement.step()) {
      if (rows.length === 12) return { columns, rows, more: true }
      rows.push(statement.get([]).map(cell))
    }
    return { columns, rows, more: false }
  } finally {
    statement.finalize()
  }
}

/** Each attempt gets a fresh in-memory database. Never run student SQL against app storage. */
export function runSql(sqlite: Sqlite3Static, { exercise, query }: SqlRequest): SqlReply {
  const result = attempt(sqlite, { exercise, query })
  if ('error' in result || !result.match) return result
  for (const { change, expected, feedback } of exercise.checks ?? []) {
    const check = attempt(sqlite, { query, exercise: { ...exercise, setup: exercise.setup + '\n' + change, expected } })
    if ('error' in check || !check.match) return { ...result, match: false, feedback }
  }
  return result
}

function attempt(sqlite: Sqlite3Static, { exercise, query }: SqlRequest): SqlReply {
  const sql = query.trim().replace(/;$/, '')
  if (sql.length > 2000 || sql.includes(';') || sql.includes('\0')) return { error: 'Run one short statement at a time.' }
  const read = /^(SELECT|WITH|EXPLAIN QUERY PLAN)\b/i.test(sql)
  const write = /^(INSERT|DELETE|UPDATE)\b/i.test(sql)
  if (write && !exercise.inspect) return { error: 'This exercise is read-only. Start with SELECT or WITH.' }
  if (!read && !write) {
    const first = sql.match(/^[a-z]+/i)?.[0]
    const allowed = exercise.inspect ? ['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE'] : ['SELECT', 'WITH']
    const suggestion = first && first.length >= 3 && allowed.find(keyword => keyword.startsWith(first.toUpperCase()))
    if (suggestion) return { error: `Check the spelling of “${first}”. Did you mean ${suggestion}?` }
    const reason = first ? `“${first}” isn’t recognised here. Check the spelling. ` : ''
    return { error: `${reason}Try starting with ${allowed.join(', ')}.` }
  }
  const db = new sqlite.oo1.DB(':memory:', 'c')
  const api = sqlite.capi
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY; PRAGMA hard_heap_limit = 16777216;')
    db.exec(exercise.setup)
    if (read) db.exec('PRAGMA query_only = ON')
    api.sqlite3_limit(db, api.SQLITE_LIMIT_ATTACHED, 0)
    api.sqlite3_limit(db, api.SQLITE_LIMIT_LENGTH, 16384)
    api.sqlite3_limit(db, api.SQLITE_LIMIT_COLUMN, 24)
    let budget = 500
    api.sqlite3_progress_handler(db, 1000, () => Number(--budget <= 0), 0)
    const plan = read && !/^EXPLAIN/i.test(sql)
      ? execute(db, 'EXPLAIN QUERY PLAN ' + sql).rows.map(row => String(row.at(-1))) : []
    const direct = execute(db, sql)
    const inspect = !read && exercise.inspect
    const changes = inspect ? db.changes() : undefined
    const result = inspect ? execute(db, inspect) : direct
    const path = !exercise.searchIndex || plan.some(line => line.startsWith('SEARCH ') && line.includes(exercise.searchIndex!))
    const match = path && !result.more && (!exercise.inspect || !read) && JSON.stringify(result.rows) === JSON.stringify(exercise.expected)
    let feedback: string | undefined
    if (exercise.inspect && read) {
      feedback = 'This query only reads data. Change the sample rows to complete the task.'
    } else if (inspect && !match && (changes === 0 || !result.rows.length)) {
      feedback = changes === 0 ? 'No rows changed. Check the starting rows and which ones your statement affects.'
        : 'No rows remain in the result. Check which rows the task needs.'
    }
    return { ...result, match, plan, changes, feedback }
  } catch (e) {
    const error = e instanceof Error ? e.message.replace(/^SQLITE_\w+: sqlite3 result code \d+: /, '') : 'Check the SQL and try again.'
    return { error: /interrupted/i.test(error) ? 'Query stopped after too many steps. Try a smaller result or check the join.' : error.slice(0, 240) }
  } finally {
    db.close()
  }
}
