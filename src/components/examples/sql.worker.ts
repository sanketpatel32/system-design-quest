import init from '@sqlite.org/sqlite-wasm'
import { runSql, type SqlRequest } from '../../lib/interactive/sql'

self.onmessage = async ({ data }: MessageEvent<SqlRequest>) => {
  try {
    const sqlite = await init()
    // A constraint violation is expected here. Report it to the learner without logging their SQL.
    sqlite.config.warn = () => {}
    self.postMessage(runSql(sqlite, data))
  } catch {
    self.postMessage({ error: 'SQLite couldn’t open. Check your connection and run the query again.' })
  }
}
