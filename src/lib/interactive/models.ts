/**
 * Small, exact models behind the in-lesson sliders. Each takes the slider value `x` and the
 * lesson's fixed parameters and returns rows to show plus an optional verdict against a goal.
 * Keep these pure and unit-tested: the lesson text quotes their results.
 */
export type ModelId =
  | 'peak-qps'
  | 'servers'
  | 'rtt-handshake'
  | 'dns-ttl'
  | 'cache-hit'
  | 'cdn-offload'
  | 'quorum'
  | 'ring-moves'
  | 'availability'
  | 'token-bucket'
  | 'retry-amplification'
  | 'raft-majority'
  | 'gossip-rounds'
  | 'queue-backlog'
  | 'btree-levels'
  | 'transfer-time'
  | 'cidr-hosts'
  | 'pool-size'
  | 'n-plus-one'
  | 'bdp-window'
  | 'frame-budget'
  | 'thread-pool'
  | 'backoff'
  | 'context-switch'
  | 'hash-cost'
  | 'rollout'
  | 'fr-tracks'
  | 'heap-growth'
  | 'offset-scan'
  | 'deadline-chain'
  | 'capacity'
  | 'load-shed'
  | 'virtual-list'
  | 'layout-thrash'
  | 'long-task'
  | 'amdahl'

export interface ModelRow {
  label: string
  value: string
  strong?: boolean
  /** Plot one unrounded result against the slider. The reference shares its units. */
  plot?: number
  reference?: number
  legend?: string
  /** The slider or the chart already shows this row. */
  repeated?: boolean
}
export interface ModelOutput {
  rows: ModelRow[]
  /** neutral: an observation, not a pass/fail (rendered without a tick or cross) */
  verdict?: { ok: boolean; text: string; neutral?: boolean }
}
type Params = Record<string, number>

// Range plots evaluate a whole series. Share formatters across the samples.
const formats = new Map<number, Intl.NumberFormat>()
export function fmt(n: number, digits = 0) {
  if (!formats.has(digits)) formats.set(digits, new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }))
  return formats.get(digits)!.format(n)
}

/** Format large rates with K/M so they read like the lessons (23K/s, 6.25M/s) */
export function short(n: number) {
  if (n >= 1e6) return `${fmt(n / 1e6, 2)}M`
  if (n >= 1e4) return `${fmt(n / 1e3, 0)}K`
  if (n >= 1e3) return `${fmt(n / 1e3, 1)}K`
  return fmt(n, n < 10 ? 1 : 0)
}

export const MODELS: Record<ModelId, { params: string[]; run: (x: number, p: Params) => ModelOutput }> = {
  // Lesson 2: average from DAU, then the peak you assume
  'peak-qps': {
    params: ['dau', 'actions', 'capacity'],
    run: (x, p) => {
      const avg = (p.dau! * p.actions!) / 86_400
      const peak = avg * x
      return {
        rows: [
          { label: 'Average', value: `${short(avg)}/s` },
          { label: 'Requests at peak', value: `${short(peak)}/s`, strong: true, plot: peak, reference: p.capacity, legend: `Capacity ${short(p.capacity!)}/s` },
        ],
        verdict: peak <= p.capacity!
          ? { ok: true, text: `Fits the ${short(p.capacity!)}/s you provisioned` }
          : { ok: false, text: `Above the ${short(p.capacity!)}/s you provisioned` },
      }
    },
  },
  // Lesson 3 / 119: servers = peak ÷ per-server, plus headroom, plus spares
  servers: {
    params: ['perServer', 'headroomPct', 'spares', 'budget'],
    run: (x, p) => {
      // epsilon: 60,000 ÷ 2,000 × 1.3 is 39.000000000000004 in floating point, which must stay 39
      const base = Math.ceil(x / p.perServer! - 1e-9)
      const withHeadroom = Math.ceil((x / p.perServer!) * (1 + p.headroomPct! / 100) - 1e-9)
      const total = withHeadroom + p.spares!
      return {
        rows: [
          { label: 'Peak ÷ per-server capacity', value: `${base}` },
          { label: `With ${p.headroomPct}% headroom`, value: `${withHeadroom}` },
          { label: `Total with ${p.spares} spare`, value: `${total} servers`, strong: true, plot: total, reference: p.budget, legend: `Budget ${p.budget} servers` },
        ],
        verdict: total <= p.budget!
          ? { ok: true, text: `Within the budget of ${p.budget} servers` }
          : { ok: false, text: `Over the budget of ${p.budget} servers` },
      }
    },
  },
  // Lessons 4, 7: round trips before the first byte of a cold HTTPS request
  'rtt-handshake': {
    params: ['roundTrips', 'budgetMs'],
    run: (x, p) => {
      const ms = x * p.roundTrips!
      return {
        rows: [
          { label: 'One round trip', repeated: true, value: `${fmt(x)} ms` },
          { label: `${p.roundTrips} round trips before the first byte`, value: `${fmt(ms)} ms`, strong: true, plot: ms, reference: p.budgetMs, legend: `Budget ${fmt(p.budgetMs!)} ms` },
        ],
        verdict: ms <= p.budgetMs!
          ? { ok: true, text: `Inside a ${fmt(p.budgetMs!)} ms budget` }
          : { ok: false, text: `Over a ${fmt(p.budgetMs!)} ms budget: move the edge closer or reuse connections` },
      }
    },
  },
  // Lesson 6: worst-case time users keep a cached record after you change it
  'dns-ttl': {
    params: ['detectS', 'budgetS'],
    run: (x, p) => {
      const worst = x + p.detectS!
      return {
        rows: [
          { label: 'TTL', repeated: true, value: `${fmt(x)} s` },
          { label: 'Detection + full TTL (worst case)', value: `${fmt(worst)} s`, strong: true, plot: worst, reference: p.budgetS, legend: `Target ${fmt(p.budgetS!)} s` },
        ],
        verdict: worst <= p.budgetS!
          ? { ok: true, text: `Failover completes within ${fmt(p.budgetS!)} s` }
          : { ok: false, text: `Some users stay on the dead address past ${fmt(p.budgetS!)} s` },
      }
    },
  },
  // Lesson 15: reads that miss the cache land on the database
  'cache-hit': {
    params: ['reads', 'dbCapacity'],
    run: (x, p) => {
      // Subtract percentage points first. 20,000 × (1 - 0.85) would narrowly exceed 3,000.
      const db = p.reads! * (100 - x) / 100
      return {
        rows: [
          { label: 'Hit rate', repeated: true, value: `${fmt(x, 1)}%` },
          { label: 'Reads reaching the database', value: `${fmt(Math.round(db))}/s`, strong: true, plot: db, reference: p.dbCapacity, legend: `Database limit ${fmt(p.dbCapacity!)}/s` },
        ],
        verdict: db <= p.dbCapacity!
          ? { ok: true, text: `Within capacity. ${fmt(p.dbCapacity! - db)} reads/s to spare.` }
          : { ok: false, text: `${fmt(db - p.dbCapacity!)} reads/s over capacity. Raise the hit rate.` },
      }
    },
  },
  // Lesson 19: origin egress = total × miss ratio
  'cdn-offload': {
    params: ['totalGbps', 'originGbps'],
    run: (x, p) => {
      const origin = p.totalGbps! * (100 - x) / 100
      return {
        rows: [
          { label: 'Edge hit ratio', repeated: true, value: `${fmt(x, 1)}%` },
          { label: 'Egress from your origin', value: `${fmt(origin, 1)} Gbps`, strong: true, plot: origin, reference: p.originGbps, legend: `Uplink ${fmt(p.originGbps!)} Gbps` },
        ],
        verdict: origin <= p.originGbps!
          ? { ok: true, text: `Within the origin’s ${fmt(p.originGbps!)} Gbps uplink` }
          : { ok: false, text: `More than the origin’s ${fmt(p.originGbps!)} Gbps uplink` },
      }
    },
  },
  // Lesson 29: a read is guaranteed to overlap the latest write when R + W > N
  quorum: {
    params: ['n', 'w'],
    run: (x, p) => {
      const ok = x + p.w! > p.n!
      return {
        rows: [
          { label: 'R + W', value: `${x} + ${p.w} = ${x + p.w!}` },
          { label: 'N', value: `${p.n}` },
          { label: 'Replicas each read waits for', value: `${x}`, strong: true, plot: x },
        ],
        verdict: ok
          ? { ok: true, text: 'Every read set overlaps every write set' }
          : { ok: false, text: 'A read can miss the latest write' },
      }
    },
  },
  // Lesson 31: keys that move when one node joins N existing nodes
  'ring-moves': {
    params: [],
    run: (x) => ({
      rows: [
        { label: 'Nodes before the new one joins', repeated: true, value: `${x}` },
        { label: 'Hash ring: keys that move', value: `${fmt((1 / (x + 1)) * 100, 1)}%`, strong: true, plot: 100 / (x + 1) },
        { label: 'hash mod N: keys that move', value: `≈ ${fmt((x / (x + 1)) * 100, 1)}%` },
      ],
    }),
  },
  // Lesson 55: n independent replicas in parallel
  availability: {
    params: ['nodePct', 'targetPct'],
    run: (x, p) => {
      const a = 1 - Math.pow(1 - p.nodePct! / 100, x)
      const downMin = (1 - a) * 365 * 24 * 60
      return {
        rows: [
          { label: 'Replicas', repeated: true, value: `${x}` },
          { label: 'Availability (independent failures)', value: `${fmt(a * 100, 4)}%`, strong: true, plot: a * 100, reference: p.targetPct, legend: `Target ${p.targetPct}%` },
          { label: 'Expected downtime per year', value: downMin >= 120 ? `${fmt(downMin / 60, 1)} h` : `${fmt(downMin, 1)} min` },
        ],
        verdict: a * 100 >= p.targetPct!
          ? { ok: true, text: `Meets ${p.targetPct}% on paper, if failures really are independent` }
          : { ok: false, text: `Below the ${p.targetPct}% target` },
      }
    },
  },
  // Lesson 41: requests allowed in the first `seconds` from a full bucket
  'token-bucket': {
    params: ['rate', 'seconds', 'burst'],
    run: (x, p) => ({
      rows: [
        { label: 'Bucket capacity (burst)', repeated: true, value: `${x}` },
        { label: `Sustained rate`, value: `${p.rate}/s` },
        { label: `Most requests in the first ${p.seconds} s`, value: `${x + p.rate! * p.seconds!}`, strong: true, plot: x + p.rate! * p.seconds! },
      ],
      verdict: x >= p.burst!
        ? { ok: true, text: `A full bucket can accept all ${p.burst} requests together.` }
        : { ok: false, text: `Even a full bucket can only accept ${x} of ${p.burst} requests at once.` },
    }),
  },
  // Lesson 53: retries multiply across layers
  'retry-amplification': {
    params: ['attempts', 'limit'],
    run: (x, p) => {
      const calls = Math.pow(p.attempts!, x)
      return {
        rows: [
          { label: 'Layers that retry', repeated: true, value: `${x}` },
          { label: `Worst-case calls to the bottom service`, value: `${fmt(calls)}`, strong: true, plot: calls, reference: p.limit, legend: `Limit ${p.limit} calls` },
        ],
        verdict: calls <= p.limit!
          ? { ok: true, text: `At most ${p.limit} calls per user request` }
          : { ok: false, text: `More than ${p.limit} calls per user request: a retry storm` },
      }
    },
  },
  // Lesson 45: tolerate f failures with 2f + 1 nodes
  'raft-majority': {
    params: [],
    run: (x) => ({
      rows: [
        { label: 'Failures to survive', repeated: true, value: `${x}` },
        { label: 'Nodes needed', value: `${2 * x + 1}`, strong: true, plot: 2 * x + 1 },
        { label: 'Acks needed per write (majority)', value: `${x + 1}` },
      ],
    }),
  },
  // Lesson 48: news roughly doubles each round, so rounds ≈ log2(N)
  'gossip-rounds': {
    params: [],
    run: (x) => {
      const n = Math.pow(10, x)
      return {
        rows: [
          { label: 'Cluster size', repeated: true, value: fmt(n) },
          { label: 'Rounds until everyone knows (≈ log₂ N)', value: `${Math.ceil(Math.log2(n))}`, strong: true, plot: Math.ceil(Math.log2(n)) },
        ],
      }
    },
  },
  // Lesson 36: backlog after a spike with x workers
  'queue-backlog': {
    params: ['arrivalsPerMin', 'perWorkerPerMin', 'minutes'],
    run: (x, p) => {
      const drain = x * p.perWorkerPerMin!
      const backlog = Math.max(0, (p.arrivalsPerMin! - drain) * p.minutes!)
      return {
        rows: [
          { label: 'Workers', repeated: true, value: `${x}` },
          { label: 'Processed per minute', value: fmt(drain) },
          { label: `Backlog after ${p.minutes} min`, value: `${fmt(backlog)} jobs`, strong: true, plot: backlog },
        ],
        verdict: backlog === 0
          ? { ok: true, text: 'Workers keep up with the spike' }
          : { ok: false, text: 'The queue grows every minute. New jobs wait longer.' },
      }
    },
  },
  // Lesson 23: levels ≈ ceil(log_fanout(rows))
  'btree-levels': {
    params: ['fanout'],
    run: (x, p) => {
      const rows = Math.pow(10, x)
      // small epsilon so exact powers (100^4 = 10^8) don't round up from floating error
      const levels = Math.max(1, Math.ceil(Math.log(rows) / Math.log(p.fanout!) - 1e-9))
      return {
        rows: [
          { label: 'Rows', repeated: true, value: fmt(rows) },
          { label: `Levels with fan-out ${p.fanout}`, value: `${levels}`, strong: true, plot: levels },
          { label: 'Full scan instead', value: `${fmt(rows)} rows` },
        ],
      }
    },
  },
  // Fundamentals · Networking: time = round trips × RTT + size ÷ bandwidth
  'transfer-time': {
    params: ['rttMs', 'roundTrips', 'mbps'],
    run: (x, p) => {
      const latency = p.roundTrips! * p.rttMs!
      const transfer = (x * 8 * 1000) / p.mbps! // x in MB → ms
      return {
        rows: [
          { label: `Waiting on ${p.roundTrips} round trips`, value: `${fmt(latency)} ms` },
          { label: `Sending ${fmt(x, 2)} MB at ${p.mbps} Mbit/s`, value: `${fmt(transfer)} ms` },
          { label: 'Total', value: `${fmt(latency + transfer)} ms`, strong: true, plot: latency + transfer },
        ],
        verdict: { ok: true, neutral: true, text: Math.abs(latency - transfer) < 0.01
          ? 'An even split. The round trips and the transfer take the same time.'
          : latency > transfer ? 'Most of this wait comes from round trips. Look for requests you can overlap.' :
            'Transferring the bytes takes longer. Try reducing the file size.' },
      }
    },
  },
  // Fundamentals · Networking: a /x IPv4 prefix leaves 32 − x host bits
  'cidr-hosts': {
    params: ['need'],
    run: (x, p) => {
      const total = Math.pow(2, 32 - x)
      // /31 (RFC 3021) and /32 are special; for ordinary subnets the network and broadcast addresses are not usable
      const usable = x >= 31 ? total : total - 2
      return {
        rows: [
          { label: 'Prefix', repeated: true, value: `/${x}` },
          { label: 'Addresses in the block', value: fmt(total) },
          { label: 'Usable host addresses', value: fmt(usable), strong: true, plot: usable, reference: p.need, legend: `Need ${fmt(p.need!)} hosts` },
        ],
        verdict: usable >= p.need!
          ? { ok: true, text: `Room for the ${fmt(p.need!)} hosts you need` }
          : { ok: false, text: `Too small for ${fmt(p.need!)} hosts` },
      }
    },
  },
  // Fundamentals · Databases: Little's law, connections busy = arrival rate × time each holds one
  'pool-size': {
    params: ['qps', 'pool'],
    run: (x, p) => {
      const busy = (p.qps! * x) / 1000
      return {
        rows: [
          { label: 'Connection hold time', repeated: true, value: `${fmt(x)} ms` },
          { label: 'Average connections needed', value: fmt(busy, 1), strong: true, plot: busy, reference: p.pool, legend: `Pool of ${fmt(p.pool!)}` },
          { label: 'Pool size', repeated: true, value: fmt(p.pool!) },
        ],
        verdict: busy < p.pool!
          ? { ok: true, text: 'Average demand fits. A burst can still cause a wait.' }
          : { ok: false, text: busy === p.pool ? 'No spare slots at the average rate.' : 'Demand exceeds the pool. Requests have to wait or fail.' },
      }
    },
  },
  // Fundamentals · Databases: one query per parent row vs one batched query
  'n-plus-one': {
    params: ['rttMs'],
    run: (x, p) => {
      const naive = (x + 1) * p.rttMs!
      const batched = 2 * p.rttMs!
      return {
        rows: [
          { label: 'Rows on the page', repeated: true, value: fmt(x) },
          { label: `N + 1 queries (${fmt(x + 1)} round trips)`, value: `${fmt(naive, 1)} ms`, strong: true, plot: naive, reference: 100, legend: `Budget 100 ms` },
          { label: 'Two queries (list, then all children at once)', value: `${fmt(batched, 1)} ms` },
        ],
        verdict: naive <= 100
          ? { ok: true, text: 'Under a 100 ms budget, but it grows with every row' }
          : { ok: false, text: 'Over a 100 ms budget from round trips alone' },
      }
    },
  },
  // Fundamentals · Networking: one connection's throughput ≤ window ÷ RTT
  'bdp-window': {
    params: ['rttMs', 'linkMbps'],
    run: (x, p) => {
      const mbps = (x * 1024 * 8) / (p.rttMs! / 1000) / 1e6 // x in KiB
      const bdpKiB = (p.linkMbps! * 1e6 * (p.rttMs! / 1000)) / 8 / 1024
      return {
        rows: [
          { label: 'Window', repeated: true, value: `${fmt(x)} KiB` },
          { label: `Max throughput at ${p.rttMs} ms RTT`, value: `${fmt(Math.min(mbps, p.linkMbps!), 1)} Mbit/s`, strong: true, plot: Math.min(mbps, p.linkMbps!), reference: p.linkMbps, legend: `Link ${fmt(p.linkMbps!)} Mbit/s` },
          { label: 'Window needed to fill the link (bandwidth × delay)', value: `${fmt(bdpKiB)} KiB` },
        ],
        verdict: mbps >= p.linkMbps!
          ? { ok: true, text: `Fills the ${p.linkMbps} Mbit/s link` }
          : { ok: false, text: 'The window, not the link, limits this connection' },
      }
    },
  },
  // Fundamentals · Frontend: one frame lasts 1000 ÷ refresh rate milliseconds
  'frame-budget': {
    params: ['workMs'],
    run: (x, p) => {
      const frame = 1000 / x
      return {
        rows: [
          { label: 'Refresh rate', repeated: true, value: `${fmt(x)} Hz` },
          { label: 'Time per frame', value: `${fmt(frame, 1)} ms`, strong: true, plot: frame, reference: p.workMs, legend: `Work ${fmt(p.workMs!, 1)} ms` },
          { label: 'Your work per frame', repeated: true, value: `${fmt(p.workMs!, 1)} ms` },
        ],
        verdict: p.workMs! <= frame
          ? { ok: true, text: 'Fits in the frame' }
          : { ok: false, text: 'The update takes longer than one frame.' },
      }
    },
  },
  // Fundamentals · Backend: Little's law for a thread-per-request server, threads busy = arrival rate × time each request holds one
  'thread-pool': {
    params: ['rps', 'threads'],
    run: (x, p) => {
      const busy = (p.rps! * x) / 1000
      return {
        rows: [
          { label: 'Time a request holds its thread', repeated: true, value: `${fmt(x)} ms` },
          { label: 'Threads needed on average', value: fmt(busy, 1), strong: true, plot: busy, reference: p.threads, legend: `Pool of ${fmt(p.threads!)}` },
          { label: 'Threads in the pool', repeated: true, value: fmt(p.threads!) },
        ],
        verdict: busy < p.threads!
          ? { ok: true, text: 'The pool keeps up on average' }
          : { ok: false, text: busy === p.threads ? 'At capacity. A small delay can start a queue.' :
            'Demand exceeds the pool. Requests must wait or be turned away.' },
      }
    },
  },
  // Fundamentals · Backend: exponential backoff, delay before retry n = min(cap, base × 2^(n − 1))
  'backoff': {
    params: ['baseMs', 'capMs', 'budgetMs'],
    run: (x, p) => {
      const delay = (n: number) => Math.min(p.capMs!, p.baseMs! * Math.pow(2, n - 1))
      let total = 0
      for (let n = 1; n <= x; n++) total += delay(n)
      return {
        rows: [
          { label: 'Retries so far', repeated: true, value: `${x}` },
          { label: `Wait before retry ${x} (max, before jitter)`, value: `${fmt(delay(x))} ms`, strong: true },
          { label: 'Total waiting across all retries', value: `${fmt(total)} ms`, plot: total, reference: p.budgetMs ?? 10_000, legend: `Deadline ${fmt(p.budgetMs ?? 10_000)} ms` },
        ],
        verdict: total <= (p.budgetMs ?? 10_000)
          ? { ok: true, text: `Total wait fits the caller’s ${fmt((p.budgetMs ?? 10_000) / 1000, 1)} s deadline` }
          : { ok: false, text: `Total wait is over the caller’s ${fmt((p.budgetMs ?? 10_000) / 1000, 1)} s deadline: stop retrying sooner` },
      }
    },
  },
  // Fundamentals · OS: round-robin time slice vs context-switch overhead and the wait before a runnable thread runs again
  'context-switch': {
    params: ['switchUs', 'runnable'],
    run: (x, p) => {
      const overhead = (p.switchUs! / (x * 1000 + p.switchUs!)) * 100
      // From the end of this slice to the next start, include switching out and back.
      const wait = (p.runnable! - 1) * x + p.runnable! * p.switchUs! / 1000
      return {
        rows: [
          { label: 'Time slice', repeated: true, value: `${fmt(x, 2)} ms` },
          { label: 'Switches per second on this CPU', value: fmt(1000 / (x + p.switchUs! / 1000)) },
          { label: 'CPU time spent switching', value: `${fmt(overhead, 2)}%`, strong: true, plot: overhead, reference: 1, legend: `Limit 1%` },
          { label: `Wait for the next turn (${fmt(p.runnable!)} ready threads)`, value: `${fmt(wait, 3)} ms`, strong: true },
        ],
        verdict: overhead <= 1 && wait <= 100
          ? { ok: true, text: 'Both limits met' }
          : overhead > 1
            ? { ok: false, text: 'Switching takes over 1% of CPU time. Try a longer slice.' }
            : { ok: false, text: 'The next turn takes over 100 ms. Try a shorter slice.' },
      }
    },
  },
  // An existing sign-in service measured CPU time at cost 10. Estimate how many cores to reserve.
  'hash-cost': {
    params: ['msAt10', 'logins', 'cores'],
    run: (x, p) => {
      const ms = p.msAt10! * Math.pow(2, x - 10)
      const demand = p.logins! * ms / 1000
      const nextFits = 2 * demand <= p.cores!
      return {
        rows: [
          { label: 'Work factor', value: String(x), repeated: true },
          { label: 'CPU time per check', value: `${fmt(ms, 1)} ms` },
          { label: 'Peak sign-ins per second', value: fmt(p.logins!) },
          { label: 'CPU needed at peak', value: `${fmt(demand, 2)} cores`, strong: true,
            plot: demand, reference: p.cores, legend: `Budget · ${fmt(p.cores!)} cores` },
        ],
        verdict: demand > p.cores!
          ? { ok: false, text: `${fmt(demand - p.cores!, 2)} cores over budget. Sign-ins could queue at peak.` }
          : nextFits
            ? { ok: false, neutral: true, text: 'Within budget. Try the next cost setting.' }
            : { ok: true, text: 'Highest cost that fits this CPU budget. Check response times under load too.' },
      }
    },
  },
  // Fundamentals · Cloud: a canary gets x% of traffic; the alarm fires after a fixed number of failed requests
  'rollout': {
    params: ['rpm', 'badPct', 'alarmFailures'],
    run: (x, p) => {
      const canary = (p.rpm! * x) / 100
      const failPerMin = (canary * p.badPct!) / 100
      const minutes = p.alarmFailures! / failPerMin
      return {
        rows: [
          { label: 'Traffic on the new version', value: `${fmt(x)}% = ${short(canary)} requests/min` },
          { label: 'Failed requests per minute if the build is bad', value: fmt(failPerMin, 1) },
          { label: 'Expected minutes to the alarm', value: fmt(minutes, 1), strong: true, plot: minutes, reference: 10, legend: `Target 10 min` },
          { label: 'Failed requests to trigger the alarm', value: fmt(p.alarmFailures!), strong: true },
        ],
        verdict: minutes <= 10
          ? { ok: true, text: 'The expected warning time is within ten minutes.' }
          : { ok: false, text: 'At this rate the warning takes longer than ten minutes on average.' },
      }
    },
  },
  // Fundamentals · Frontend: grid "fixed 1fr 2fr" - fr tracks share what is left after fixed tracks and gaps
  'fr-tracks': {
    params: ['fixedPx', 'gapPx', 'gaps', 'frTotal'],
    run: (x, p) => {
      const free = x - p.fixedPx! - p.gapPx! * p.gaps!
      const oneFr = free / p.frTotal!
      return {
        rows: [
          { label: 'Container width', repeated: true, value: `${fmt(x)} px` },
          { label: 'Left for B and C', value: `${fmt(Math.max(free, 0))} px` },
          { label: '1fr', value: `${fmt(Math.max(oneFr, 0), 1)} px`, strong: true, plot: Math.max(oneFr, 0), reference: 120, legend: 'Minimum 120 px' },
        ],
        verdict: oneFr >= 120
          ? { ok: true, text: 'The middle column has at least 120 px.' }
          : { ok: false, text: 'The middle column is under 120 px. Try widening the container.' },
      }
    },
  },
  // Fundamentals · Frontend: retained memory after x route changes if each one leaks a fixed amount
  'heap-growth': {
    params: ['baseMb', 'leakMb', 'budgetMb'],
    run: (x, p) => {
      const heap = p.baseMb! + p.leakMb! * x
      return {
        rows: [
          { label: 'Route changes in this session', repeated: true, value: fmt(x) },
          { label: 'Leaked so far', value: `${fmt(p.leakMb! * x, 1)} MB` },
          { label: 'Heap in use', value: `${fmt(heap, 1)} MB`, strong: true, plot: heap, reference: p.budgetMb, legend: `Budget ${p.budgetMb} MB` },
        ],
        verdict: heap <= p.budgetMb!
          ? { ok: true, text: `Within the ${p.budgetMb} MB budget` }
          : { ok: false, text: `${fmt(heap - p.budgetMb!, 1)} MB over this example’s budget. Check what keeps each closed view in memory.` },
      }
    },
  },
  // Fundamentals · Backend: OFFSET pagination produces every skipped row before the page it returns
  'offset-scan': {
    params: ['pageSize'],
    run: (x, p) => {
      const skipped = (x - 1) * p.pageSize!
      const produced = skipped + p.pageSize!
      return {
        rows: [
          { label: 'Page', repeated: true, value: fmt(x) },
          { label: 'Rows skipped (OFFSET)', value: fmt(skipped) },
          { label: 'Rows produced to return one page', value: fmt(produced), strong: true, plot: produced, reference: 1000, legend: 'Target 1,000 rows' },
          { label: 'Rows read by a keyset cursor', value: `about ${fmt(p.pageSize!)}` },
        ],
        verdict: produced <= 1000
          ? { ok: true, text: `The offset query handles ${fmt(produced)} rows, within the 1,000-row target.` }
          : { ok: false, text: `Past 1,000 rows. The offset query handles ${fmt(produced / p.pageSize!)} times as many rows as the cursor here.` },
      }
    },
  },
  // Fundamentals · Backend: fixed per-call timeouts on sequential calls add up against one request deadline
  'deadline-chain': {
    params: ['calls', 'deadlineMs'],
    run: (x, p) => {
      const worst = x * p.calls!
      return {
        rows: [
          { label: 'Timeout per call', repeated: true, value: `${fmt(x)} ms` },
          { label: `Worst case for ${p.calls} calls in a row`, value: `${fmt(worst)} ms`, strong: true, plot: worst, reference: p.deadlineMs, legend: `Deadline ${fmt(p.deadlineMs!)} ms` },
          { label: 'Request deadline', repeated: true, value: `${fmt(p.deadlineMs!)} ms` },
        ],
        verdict: worst <= p.deadlineMs!
          ? { ok: true, text: 'Even if every call times out, the chain ends within the deadline' }
          : { ok: false, text: `Calls can still be running ${fmt(worst - p.deadlineMs!)} ms after the caller gave up` },
      }
    },
  },
  // Back-of-envelope capacity for one service: x = daily active users in millions
  'capacity': {
    params: ['readsPerUser', 'writesPerUser', 'payloadKb', 'peakFactor', 'hotDays', 'cacheGb', 'readsPerNode', 'writesPerNode', 'diskTbPerNode'],
    run: (x, p) => {
      const dau = x * 1e6
      const readAvg = (dau * p.readsPerUser!) / 86400
      const writeAvg = (dau * p.writesPerUser!) / 86400
      const gbPerDay = (dau * p.writesPerUser! * p.payloadKb!) / 1e6
      const hotGb = gbPerDay * p.hotDays!
      const nodes = Math.max(1, Math.ceil(hotGb / p.cacheGb!))
      const peakReads = readAvg * p.peakFactor!
      const peakWrites = writeAvg * p.peakFactor!
      const tbYear = (gbPerDay * 365) / 1000
      const need = [
        { what: 'uncached reads', n: Math.max(1, Math.ceil(peakReads / p.readsPerNode!)) },
        { what: 'writes', n: Math.max(1, Math.ceil(peakWrites / p.writesPerNode!)) },
        { what: 'a year of data', n: Math.max(1, Math.ceil(tbYear / p.diskTbPerNode!)) },
        { what: 'the hot set in cache', n: nodes },
      ]
      const largest = Math.max(...need.map(item => item.n))
      const leaders = need.filter(item => item.n === largest).map(item => item.what)
      const nodeWord = (n: number) => `${n} node${n === 1 ? '' : 's'}`
      return {
        rows: [
          { label: 'Peak reads', value: `${short(peakReads)}/s · ${nodeWord(need[0]!.n)} uncached`, strong: true, plot: peakReads },
          { label: 'Peak writes', value: `${short(peakWrites)}/s · ${nodeWord(need[1]!.n)}` },
          { label: 'New data per day', value: `${fmt(gbPerDay, 1)} GB` },
          { label: 'New data per year', value: `${fmt(tbYear, 1)} TB · ${nodeWord(need[2]!.n)}` },
          { label: `Hot set (last ${p.hotDays} days)`, value: `${fmt(hotGb)} GB · ${nodes} cache node${nodes === 1 ? '' : 's'}`, strong: true },
        ],
        verdict: { ok: true, neutral: true, text: largest === 1
          ? 'Each resource fits on one node when tested separately. Try doubling the audience.'
          : `The largest estimate is ${nodeWord(largest)} for ${new Intl.ListFormat('en-GB').format(leaders)}. Check how much spare capacity you need.` },
      }
    },
  },
  // Overload with and without shedding: x = arrivals per second against a fixed capacity
  'load-shed': {
    params: ['capacity', 'timeoutS', 'seconds'],
    run: (x, p) => {
      const extra = Math.max(0, x - p.capacity!)
      const queue = extra * p.seconds!
      const waitS = queue / p.capacity!
      // Steady arrivals, FIFO, no abandonment on timeout. At t we finish the work that
      // arrived at capacity × t / arrivals. A new arrival joins the back of the queue.
      const finishingAge = x > p.capacity! ? queue / x : 0
      const useful = finishingAge <= p.timeoutS! ? Math.min(x, p.capacity!) : 0
      return {
        rows: [
          { label: `Queue after ${p.seconds} s, no shedding`, value: fmt(queue) },
          { label: `Wait for a new request after ${p.seconds} s, no shedding`, value: `${fmt(waitS, 1)} s`, strong: true, plot: waitS, reference: p.timeoutS, legend: `Timeout ${p.timeoutS} s` },
          { label: `Useful answers/s after ${p.seconds} s, no shedding`, value: `${fmt(useful)}/s` },
          { label: 'Useful answers/s, shedding the excess', value: `${fmt(Math.min(x, p.capacity!))}/s`, strong: true },
        ],
        verdict: extra === 0
          ? { ok: true, text: x === p.capacity ? 'At capacity with no room for a burst.' : 'The server keeps up without turning requests away.' }
          : waitS <= p.timeoutS!
            ? { ok: false, text: `The queue grows by ${fmt(extra)} each second. New arrivals wait past the ${p.timeoutS} s timeout after about ${fmt((p.timeoutS! * p.capacity!) / extra)} s.` }
            : { ok: false, text: useful ? 'New arrivals face a timeout. Earlier work is still finishing in time.' :
              'New arrivals wait too long. Even the requests finishing now have missed their deadlines.' },
      }
    },
  },
  // List virtualization: x = rows in the list
  'virtual-list': {
    params: ['rowPx', 'viewportPx', 'overscan', 'nodesPerRow', 'domBudget'],
    run: (x, p) => {
      const visible = Math.ceil(p.viewportPx! / p.rowPx!)
      const windowRows = Math.min(x, visible + 2 * p.overscan!)
      const all = x * p.nodesPerRow!
      const virt = windowRows * p.nodesPerRow!
      return {
        rows: [
          { label: 'All rows · elements', value: fmt(all), strong: true, plot: all, reference: p.domBudget, legend: `Example budget ${fmt(p.domBudget!)}` },
          { label: `Rows on screen + ${p.overscan} above and below`, value: fmt(windowRows) },
          { label: 'Window only · elements', value: fmt(virt), strong: true },
        ],
        verdict: all <= p.domBudget!
          ? { ok: true, text: `All the rows fit the example budget of ${fmt(p.domBudget!)} elements.` }
          : { ok: false, text: `Rendering all rows uses ${fmt(all - p.domBudget!)} extra elements over budget. The window needs ${fmt(virt)}.` },
      }
    },
  },
  // Layout thrashing: x = items updated in one loop
  'layout-thrash': {
    params: ['layoutMs', 'frameMs'],
    run: (x, p) => {
      const interleaved = x * p.layoutMs!
      return {
        rows: [
          { label: 'Layout passes · write and measure each card', value: fmt(x) },
          { label: 'Alternating writes and reads', value: `${fmt(interleaved, 2)} ms`, strong: true, plot: interleaved, reference: p.frameMs, legend: `Frame ${fmt(p.frameMs!, 1)} ms` },
          { label: 'Layout passes · update all widths together', value: '1' },
          { label: 'One layout in this model', value: `${fmt(p.layoutMs!, 2)} ms`, strong: true },
        ],
        verdict: interleaved <= p.frameMs!
          ? { ok: true, text: `The layouts alone fit in ${fmt(p.frameMs!, 1)} ms. Leave room for drawing and other work.` }
          : { ok: false, text: `These layouts exceed the ${fmt(p.frameMs!, 1)} ms frame budget. Try grouping the width changes before measuring.` },
      }
    },
  },
  // Long tasks and input delay: x = length of one main-thread task in ms
  'long-task': {
    params: ['chunkMs', 'goodInpMs', 'handlerPaintMs'],
    run: (x, p) => {
      const chunks = Math.ceil(x / p.chunkMs!)
      const rest = p.handlerPaintMs!
      const total = x + rest
      return {
        rows: [
          { label: 'Tap to paint · single task', value: `${fmt(total)} ms`, strong: true, plot: total, reference: p.goodInpMs, legend: `Target ${p.goodInpMs} ms` },
          { label: `Pieces of up to ${p.chunkMs} ms`, value: fmt(chunks) },
          { label: 'Tap to paint · yield after one piece', value: `${fmt(Math.min(x, p.chunkMs!) + rest)} ms`, strong: true },
          { label: 'Tap to paint · filter in a worker', value: `${fmt(rest)} ms`, strong: true },
        ],
        verdict: total <= p.goodInpMs!
          ? { ok: true, text: `This tap fits the target including ${rest} ms for the handler and paint.` }
          : { ok: false, text: `The handler and paint add ${rest} ms to the wait. One continuous task puts this tap ${fmt(total - p.goodInpMs!)} ms over target.` },
      }
    },
  },
  // Fundamentals · OS: Amdahl's law, x = cores; the serial part never shrinks
  amdahl: {
    params: ['serialS', 'parallelS'],
    run: (x, p) => {
      const one = p.serialS! + p.parallelS!
      const time = p.serialS! + p.parallelS! / x
      const speedup = one / time
      const ceiling = one / p.serialS!
      const efficiency = (speedup / x) * 100
      return {
        rows: [
          { label: `Run time on ${fmt(x)} core${x === 1 ? '' : 's'}`, value: `${fmt(time, 1)} s`, strong: true },
          { label: 'Speedup over one core', value: `${fmt(speedup, 1)}×`, strong: true, plot: speedup, reference: ceiling, legend: `Limit ${fmt(ceiling, 1)}×` },
          { label: 'Ceiling with unlimited cores', repeated: true, value: `${fmt(ceiling, 1)}×` },
          { label: 'Parallel efficiency (speedup ÷ cores)', value: `${fmt(efficiency, 1)}%` },
        ],
        verdict: time > 20
          ? { ok: false, text: 'Over 20 seconds. Try another core.' }
          : efficiency < 50
            ? { ok: false, text: 'On time but below 50% efficiency. Try fewer cores.' }
            : { ok: true, text: 'Both targets met. Can you finish in time with fewer cores?' },
      }
    },
  },
}
