import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cachedLesson, loadLesson } from '../content/lessons'
import type { TopicSummary } from '../content/types'

/** Leave the course picker, round and saved answers intact if one file fails to load. */
export function useLesson(entry?: TopicSummary) {
  const [failure, failed] = useState<number>()
  const [, refresh] = useState(0)
  const topic = entry && cachedLesson(entry.id)
  if (failure !== undefined && entry?.id !== failure) failed(undefined)
  useEffect(() => {
    if (!entry || topic || failure !== undefined) return
    let active = true
    loadLesson(entry).then(() => {
      if (active) refresh(n => n + 1)
    }, () => {
      if (active) failed(entry.id)
    })
    return () => { active = false }
  }, [entry, topic, failure])

  if (!entry || topic) return { topic, notice: null }
  const notice = failure === entry.id ? (
    <div role="alert" className="panel p-5 text-center my-5">
      <h2 className="text-xl">Couldn’t open “{entry.title}”</h2>
      <p className="mt-2 text-dim">Check your connection. If the course has just changed, refresh the page to get the latest lessons.</p>
      <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
        <button type="button" className="btn-cta" onClick={() => failed(undefined)}>Try again</button>
        <Link to="/" className="btn-text text-teal">Back to learning</Link>
      </div>
    </div>
  ) : <p className="py-12 text-center font-extrabold text-dim" role="status">Opening {entry.title}…</p>
  return { topic: undefined, notice }
}
