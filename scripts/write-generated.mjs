import { existsSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

// Skip unchanged assets to avoid extra dev-server reloads. On Windows a reader
// (including a sync client) can briefly block replacing an open file.
export async function writeGenerated(out, content) {
  if (existsSync(out) && readFileSync(out, 'utf8') === content) return
  const temp = `${out}.${process.pid}.tmp`
  writeFileSync(temp, content)
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        renameSync(temp, out)
        break
      } catch (err) {
        if (process.platform !== 'win32' || !['EBUSY', 'EPERM', 'EACCES'].includes(err.code) || attempt >= 5) throw err
        await delay(50 * 2 ** attempt)
      }
    }
  } finally {
    rmSync(temp, { force: true })
  }
}
