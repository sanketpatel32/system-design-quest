import { useEffect, useId, useRef, useState } from 'react'
import { sqlExercises } from '../../content/sqlExercises'
import type { LessonCard } from '../../content/types'
import { quickEdits, type SqlReply, type SqlRequest, type SqlResult } from '../../lib/interactive/sql'

function Rows({ result, previous }: { result: SqlResult; previous?: boolean }) {
  const caption = previous ? 'Previous SQL results' : 'SQL results'
  return (
    <div className="mt-2 rounded-xl bg-card max-h-64 overflow-auto max-w-full" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm text-start tabular-nums border-separate border-spacing-0">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-paper-2"><tr>{result.columns.map((key, i) =>
          <th key={i} scope="col" className="text-start whitespace-nowrap p-2">{key}</th>)}</tr></thead>
        <tbody>{result.rows.map((row, i) => <tr key={i}>{row.map((v, k) =>
          <td key={k} className="p-2 whitespace-nowrap border-t border-rail">{v === null ? <i>NULL</i> : v}</td>
        )}</tr>)}</tbody>
      </table>
      {!result.rows.length && <p className="p-2 text-sm">No rows</p>}
    </div>
  )
}

export function SqlLab({ card }: { card: LessonCard }) {
  const exercise = sqlExercises[card.id]!
  const [query, edit] = useState(exercise.starter)
  const [request, run] = useState<SqlRequest | null>(null)
  const [reply, show] = useState<SqlReply>()
  const [previous, keep] = useState<{ query: string; reply: SqlReply }>()
  const variants = quickEdits(exercise)
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const result = useRef<HTMLDivElement>(null)

  // No SQLite download on a passive visit. Hiding the card also releases the worker.
  useEffect(() => {
    if (!request) return
    const done = (answer: SqlReply) => {
      run(null)
      show(answer)
    }
    let worker: Worker
    try {
      worker = new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      done({ error: 'This browser couldn’t start SQLite. You can still compare your query with the example.' })
      return
    }
    const timer = window.setTimeout(() => done({ error: 'SQLite took too long. Check your connection or try a shorter query.' }), 12000)
    worker.onmessage = (e: MessageEvent<SqlReply>) => done(e.data)
    worker.onerror = () => done({ error: 'SQLite couldn’t open. Check your connection and try again.' })
    worker.postMessage(request)
    return () => {
      window.clearTimeout(timer)
      worker.terminate()
    }
  }, [request])

  useEffect(() => {
    const region = result.current
    if (reply && region && region.getBoundingClientRect().bottom > window.innerHeight - 72) {
      region.scrollIntoView({ block: 'nearest' })
    }
  }, [reply])

  function change(text: string) {
    if (reply) keep({ query, reply })
    edit(text)
    show(undefined)
  }
  function replace(text: string) {
    change(text)
    field.current?.focus()
  }
  function start() {
    if (request || !query.trim()) return
    show(undefined)
    run({ exercise, query })
  }
  return (
    <div className="card-demo" data-testid="sql-lab">
      <p className="font-bold">{exercise.task}</p>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-extrabold text-teal-shadow">See tables and starting rows</summary>
        <pre className="rounded-xl bg-card p-3 whitespace-pre-wrap mb-3">{exercise.setup}</pre>
        {exercise.inspect && <p className="mb-3">After a write, you’ll see the result of <code>{exercise.inspect}</code>.</p>}
      </details>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-extrabold">Your SQL</label>
        <button className="btn-text text-sm !px-0 text-teal" type="button" disabled={!!request}
          onClick={() => replace(exercise.starter)}>Restore starter</button>
      </div>
      <textarea ref={field} id={id} className="field block w-full resize-y !font-mono !font-medium !text-base !p-3 !bg-card"
        value={query} spellCheck={false} autoCapitalize="none" autoCorrect="off" autoComplete="off"
        maxLength={2000} readOnly={!!request} rows={Math.max(3, exercise.starter.split('\n').length + 1)}
        onChange={e => change(e.currentTarget.value)}
        onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            start()
          }
        }} />
      {variants.some(v => v.query === query) && (
        <fieldset className="mt-2 min-w-0" disabled={!!request}>
          <legend className="font-extrabold text-sm">Quick edit · {exercise.variants[0]}</legend>
          <div className="mt-1 flex gap-1 flex-wrap">
            {variants.map(v => <button type="button" key={v.fragment} aria-controls={id} aria-pressed={v.query === query}
              className="demo-choice grow min-w-11 text-start" onClick={() => { if (query !== v.query) change(v.query) }}>
              <code className="block text-center">{v.fragment}</code>
            </button>)}
          </div>
        </fieldset>
      )}
      <div className="my-3 flex flex-wrap gap-2 items-center">
        <button className="btn-cta btn-sm min-h-11 max-sm:grow" type="button" onClick={start}
          aria-disabled={!!request || !query.trim()} aria-keyshortcuts="Control+Enter Meta+Enter">
          {request ? 'Running…' : 'Run SQL'}
        </button>
        <p className="text-sm text-dim flex-[1_1_12rem]">SQLite runs here in your browser. Each run starts fresh.</p>
      </div>
      <div ref={result} className="scroll-mb-24 scroll-mt-20">
        <div role="status" aria-atomic="true" className="font-bold text-sm">
          {request && <span>Opening a fresh database…</span>}
          {reply && ('error' in reply ?
            <p className="p-3 bg-wrong-wash text-chalk rounded-xl">
              {reply.error.includes('FOREIGN KEY') ? 'That ID has no matching row in the other table.' :
                reply.error.includes('UNIQUE') ? 'That key is already in use.' :
                  reply.error.includes('CHECK constraint') ? 'This value breaks a rule on the row.' :
                    reply.error.includes('starting keyword') ? 'Check the first word.' : 'SQLite couldn’t run that.'}
              <code className="block mt-1">{reply.error}</code>
            </p> :
            <p className={'rounded-xl p-3 ' + (reply.match ? 'bg-right-wash' : 'bg-card')}>
              <strong className="block">{reply.match ? exercise.searchIndex ? 'Rows and plan match the goal' : 'Rows match the goal' :
                reply.changes !== undefined ? reply.changes === 1 ? '1 row affected' : reply.changes + ' rows affected' :
                reply.more ? 'First 12 rows' :
                reply.rows.length === 1 ? '1 row returned' : reply.rows.length + ' rows returned'}</strong>
              {reply.match ? exercise.solved : reply.feedback ?? exercise.hint}
            </p>)}
        </div>
        {reply && 'rows' in reply && reply.plan.length > 0 &&
          <details className="text-sm" open={!!exercise.searchIndex}>
            <summary className="min-h-11 cursor-pointer content-center font-extrabold text-teal-shadow">How SQLite read it</summary>
            <ol className="rounded-xl bg-card px-3 py-2 font-mono text-sm space-y-1">
              {reply.plan.map((line, i) => <li key={i}>{line}</li>)}
            </ol>
            <p className="mt-1 text-dim">SEARCH narrows the lookup. SCAN walks a table or index. Measure execution time separately.</p>
          </details>}
        {reply && 'rows' in reply && reply.columns.length > 0 && <Rows result={reply} />}
      </div>
      {previous && previous.query !== query && (
        <details className="text-sm" key={previous.query}>
          <summary className="min-h-11 cursor-pointer content-center text-teal-shadow font-extrabold">
            {reply ? 'Compare with the previous run' : 'See the previous run'}
          </summary>
          <pre className="rounded-xl bg-card p-3 whitespace-pre-wrap">{previous.query}</pre>
          {'error' in previous.reply ? <p className="mt-1 font-bold">{previous.reply.error}</p> :
            <>
              <Rows result={previous.reply} previous />
              {exercise.searchIndex && <p className="mt-1 font-mono">{previous.reply.plan.join(' · ')}</p>}
            </>}
          <button type="button" className="btn-text !px-0 text-teal" disabled={!!request}
            onClick={() => replace(previous.query)}>Use the previous query</button>
        </details>
      )}
      <details className="mt-1 text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-teal-shadow font-extrabold">Get a hint</summary>
        <p>{exercise.hint}</p>
        <button type="button" className="btn-text !px-0 text-teal" disabled={!!request} onClick={() => replace(exercise.example)}>Load a working example</button>
      </details>
    </div>
  )
}
