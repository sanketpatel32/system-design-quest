import type { Problem } from '../../content/types'
import { fmt } from './models'

export type Change = Problem['actions'][number]
/** The visitor's inputs, separate from graded or synced quiz progress. */
export type Trial = { action?: number; retries?: number; assignments?: number[]; alternate?: boolean; shot?: number; fields?: number[] }

export function trialResult(base: Problem, trial: Trial = {}) {
  const problem = base.experiment?.kind === 'scores' ? scoreDemand(base, trial.shot) : switchCondition(base, !!trial.alternate)
  const { action, retries = 1, assignments = [] } = trial
  const manual = trial.fields ? shareFields(problem, trial.fields) : dispatch(problem, assignments)
  const selected = action === undefined ? undefined : problem.actions[action]
  const control = problem.experiment
  const choice = manual ?? (control?.kind === 'checkout' && selected ? retryPayment(selected, control.amount, retries) : selected)
  const inProgress = !!(control?.kind === 'dispatch' && manual && assignments.length < control.jobs)
  return { problem, choice, manual, inProgress }
}

/** Select fields on the outgoing copy. An empty selection still counts as an attempt. */
export function shareFields(problem: Problem, fields: number[]): Change | undefined {
  const config = problem.experiment
  if (config?.kind !== 'share' && config?.kind !== 'pack') return
  const values = problem.before.map((value, i) => fields.includes(i) ? value : 'Omitted')
  const missing = config.required.filter(i => !fields.includes(i))
  const extra = fields.filter(i => !config.required.includes(i))
  const list = (indices: number[]) => indices.map(i => problem.labels[i]).join(' and ')
  if (config.kind === 'pack') {
    const size = packedMB(values)
    const over = size - config.capacity
    const solved = !missing.length && over <= 0
    const advice = [
      over > 0 && `The image is ${over} MB over budget. Leave ${list(extra)} on the build machine.`,
      missing.length && `The station still needs ${list(missing)} to display the train times.`,
    ].filter(Boolean).join(' ')
    return { values, label: size + ' MB packed', solved, feedback: solved ? problem.actions.find(a => a.solved)!.feedback : advice }
  }
  const solved = !missing.length && !extra.length
  const advice = [
    extra.length && `Remove ${list(extra)} from this copy. The recipient doesn’t need ${extra.length === 1 ? 'that field' : 'those fields'}.`,
    missing.length && `Include ${list(missing)} so the recipient can do the job.`,
  ].filter(Boolean).join(' ')
  return { values, label: 'Your field selection', solved, feedback: solved ? problem.actions.find(a => a.solved)!.feedback : advice }
}

export function packedMB(values: string[]) {
  return values.reduce((total, value) => total + (value === 'Omitted' ? 0 : parseInt(value, 10)), 0)
}

/** One delivery, three recorded bursts. The middle one is the authored opening. */
function scoreDemand(base: Problem, shot = 1): Problem {
  const config = base.experiment
  if (config?.kind !== 'scores' || shot === 1) return base
  const reads = config.demand[shot]
  if (reads === undefined) return base
  const { capacity, rates } = config
  const values = (load: number) => [fmt(reads), fmt(capacity), fmt(load)]
  return {
    ...base,
    before: values(reads),
    actions: base.actions.map((a, i) => {
      const rate = rates[i]!
      const db = reads * (100 - rate) / 100
      const spare = capacity - db
      const feedback = rate === 0 ? 'Caching logos leaves all ' + fmt(reads) + ' score requests for the database.' :
        spare < 0 ? `The cache handles ${fmt(reads - db)} reads per second. That leaves ${fmt(db)} for the database, ${fmt(-spare)} over its limit.` :
          spare === 0 ? `The database is serving all ${fmt(capacity)} reads it can handle each second. Another surge would put it over the limit.` :
            `The cache answers ${fmt(reads - db)} requests per second. The database has room for ${fmt(spare)} more. Try a bigger shot.`
      return { ...a, values: values(db), solved: spare >= 0, feedback }
    }),
  }
}

type Buyer = 'Meera' | 'Jay'
type Hold = { buyer: Buyer; until: number }
type SeatAction = { type: 'hold' | 'paid'; buyer: Buyer } | { type: 'wait'; minutes: number }
export interface SeatState {
  minute: number
  hold?: Hold
  booked?: Buyer
  pending: Partial<Record<Buyer, Hold>>
  message: string
}
export const emptySeat: SeatState = { minute: 0, pending: {}, message: 'Choose a buyer to hold B4 for ten minutes.' }

/** One attempt per buyer. An expired hold can still get a late payment callback. */
export function seatStep(state: SeatState, action: SeatAction): SeatState {
  if (action.type === 'wait') {
    const minute = state.minute + action.minutes
    const expired = state.hold && minute >= state.hold.until
    return {
      ...state, minute, hold: expired ? undefined : state.hold,
      message: expired ? `${state.hold!.buyer}’s hold ended. B4 is free again.` :
        state.booked ? 'A completed booking has no hold deadline.' : 'The clock advanced. No hold expired.',
    }
  }
  const buyer = action.buyer
  if (action.type === 'hold') {
    const owner = state.booked ?? state.hold?.buyer
    if (owner) return { ...state, message: `${buyer} can’t take B4. It belongs to ${owner}.` }
    if (state.pending[buyer]) return { ...state, message: `${buyer} still has a payment in progress. Check it before trying again.` }
    const hold = { buyer, until: state.minute + 10 }
    return { ...state, hold, pending: { ...state.pending, [buyer]: hold }, message: `${buyer} can pay while the hold lasts. Try the other buyer.` }
  }
  const pending = { ...state.pending }
  const attempt = pending[buyer]
  if (!attempt) return state
  delete pending[buyer]
  if (state.hold?.buyer === buyer && state.hold.until === attempt.until && state.minute < attempt.until) {
    return { ...state, pending, hold: undefined, booked: buyer, message: `${buyer} has a confirmed ticket. A later payment cannot take it away.` }
  }
  return { ...state, pending, message: `${buyer} paid too late. Request a refund for that payment. The seat stays unchanged.` }
}

/** Download one complete segment while the previous buffer plays. Rates use Mbit/s throughout. */
export function fetchSegment(buffer: number, bitrate: number, network: number, seconds: number) {
  const download = seconds * bitrate / network
  const stall = Math.max(0, download - buffer)
  return { download, stall, buffer: Math.max(0, buffer - download) + seconds }
}

/** The catalogue numbers start at 1, as printed beside the titles. */
function terms(text: string) {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu))
}

export function makeIndex(titles: string[]) {
  const index = new Map<string, number[]>()
  titles.forEach((title, i) => {
    for (const term of terms(title)) {
      const ids = index.get(term) ?? []
      ids.push(i + 1)
      index.set(term, ids)
    }
  })
  return index
}

export function lookup(index: Map<string, number[]>, query: string, every: boolean) {
  const lists = [...terms(query)].map(term => ({ term, ids: index.get(term) ?? [] }))
  const matches = new Set(lists.flatMap(list => list.ids))
  if (every) {
    for (const id of matches) {
      if (!lists.every(list => list.ids.includes(id))) matches.delete(id)
    }
  }
  return { lists, matches }
}

export interface Bucket {
  tokens: number
  seconds: number
  served: number
  message: string
}

/** Advance only on a learner action. Wall time never changes the example. */
export function stepBucket(state: Bucket, capacity: number, rate: number, batch: number, seconds: number): Bucket {
  if (seconds > 0) {
    const tokens = Math.min(capacity, state.tokens + rate * seconds)
    return {
      ...state, tokens, seconds: state.seconds + seconds,
      message: tokens === state.tokens ? 'Already full. Unused refills don’t carry over.'
        : `Added ${tokens - state.tokens} tokens.${tokens === capacity ? ' The bucket is full.' : ''}`,
    }
  }
  const sent = Math.min(batch, state.tokens)
  return {
    ...state, tokens: state.tokens - sent, served: state.served + sent,
    message: sent === batch ? `All ${batch} requests passed.` : `${sent} passed. ${batch - sent} received 429.`,
  }
}

/** Change one requirement and run the very same actions against it. */
export function switchCondition(problem: Problem, alternate: boolean): Problem {
  const test = problem.experiment
  if (test?.kind !== 'test' || !alternate) return problem
  return {
    ...problem, prompt: test.prompt, before: test.before,
    actions: problem.actions.map(({ label }, i) => ({ label, ...test.outcomes[i]! })),
  }
}

/** Try a policy against the same lost response. Changing policy starts a fresh run. */
export function retryPayment(change: Change, amount: number, retries: number): Change {
  if (!change.retry || retries <= 1) return change
  const charges = change.retry === 'charge' ? retries + 1 : 1
  const total = '₹' + fmt(amount * charges)
  return {
    ...change,
    values: [change.values[0]!, charges === 1 ? change.values[1]! : `${retries} more charges`, total],
    feedback: charges === 1
      ? `${retries + 1} requests, one charge. Each retry finds the receipt saved against the original ID. Maya still pays ${total}.`
      : `${retries + 1} requests, ${charges} charges. Each new ID looks like a new purchase. Reuse the original ID to keep the bill at ₹${fmt(amount)}.`,
  }
}

/** Taps assign the next job to a real worker. Accept every allocation that meets the limit. */
export function dispatch(problem: Problem, assignments: number[]): Change | undefined {
  const config = problem.experiment
  if (config?.kind !== 'dispatch' || !assignments.length) return
  const load = problem.before.map(Number)
  for (const worker of assignments) load[worker]!++
  const waiting = load.reduce((sum, n) => sum + Math.max(0, n - config.capacity), 0)
  const left = config.jobs - assignments.length
  return {
    values: load.map(String),
    label: 'Your allocation',
    solved: !waiting && !left,
    feedback: waiting
      ? `${waiting} ${waiting === 1 ? 'job has' : 'jobs have'} to wait. Undo a move and look for a worker with fewer than ${config.capacity} jobs.`
      : left
        ? `${left} ${left === 1 ? 'job' : 'jobs'} left to send. Each worker can handle ${config.capacity}.`
        : `All ${config.jobs} jobs can start. Now compare your allocation with what happens when the workers take turns.`,
  }
}
