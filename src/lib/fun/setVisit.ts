import type { ProblemSet } from '../../content/sets'
import { topicsById } from '../../content/catalog'
import { trialResult, type Trial } from '../interactive/experiments'

export type Visit = { step: number; attempts: Record<number, Trial> }

const key = 'sdq-set-visits-v1'

/** Only choices and step numbers, local to this tab. Never written to quiz
 * progress, sent to an account or used to award points. */
function read(): Record<string, Visit> {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || '{}')
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch { return {} }
}

export function rememberVisit(set: ProblemSet, visit: Visit) {
  const saved = read()
  if (Object.keys(visit.attempts).length) saved[set.slug] = visit
  else delete saved[set.slug]
  try { sessionStorage.setItem(key, JSON.stringify(saved)) } catch { /* Back still works in private mode. */ }
}

export function clearVisits() {
  try { sessionStorage.removeItem(key) } catch { /* Storage unavailable. */ }
}

export function setEntries(set: ProblemSet, visit: Visit) {
  return set.steps.map(([id, label]) => {
    const topic = topicsById.get(id)!
    const trial = visit.attempts[id]
    const { choice, inProgress } = trialResult(topic.problem, trial)
    return { topic, label, trial, result: inProgress ? undefined : choice }
  })
}

/** Drop stale controls when the questions in a set change. */
export function restoreVisit(set: ProblemSet, saved = read()): Visit {
  const visit = saved[set.slug]
  const attempts: Visit['attempts'] = {}
  const start = { step: 0, attempts }
  if (!visit || !Number.isInteger(visit.step) || visit.step < 0 || visit.step > set.steps.length) return start
  for (const [id] of set.steps) {
    const trial = visit.attempts?.[id]
    if (!trial || typeof trial !== 'object') continue
    const { actions, labels, experiment } = topicsById.get(id)!.problem
    if (trial.action !== undefined && Number.isInteger(trial.action) && actions[trial.action]) {
      attempts[id] = {
        action: trial.action, alternate: experiment?.kind === 'test' && trial.alternate === true,
        retries: [1, 2, 5, 10].includes(trial.retries ?? 0) ? trial.retries : undefined,
        shot: [0, 1, 2].includes(trial.shot ?? -1) ? trial.shot : undefined,
      }
    } else if (Array.isArray(trial.fields) && (experiment?.kind === 'share' || experiment?.kind === 'pack')) {
      attempts[id] = { fields: labels.flatMap((_, i) => trial.fields!.includes(i) ? [i] : []) }
    } else if (Array.isArray(trial.assignments) && experiment?.kind === 'dispatch' &&
        trial.assignments.length <= experiment.jobs && trial.assignments.every(n => Number.isInteger(n) && labels[n])) {
      attempts[id] = { assignments: trial.assignments }
    }
  }
  return Object.keys(attempts).length ? { step: visit.step, attempts } : start
}

export function visitProgress(sets: ProblemSet[]) {
  const saved = read()
  return sets.map(set => {
    const visit = restoreVisit(set, saved)
    const solved = setEntries(set, visit).filter(e => e.result?.solved).length
    return { set, visit, solved, started: Object.keys(visit.attempts).length > 0 }
  })
}
