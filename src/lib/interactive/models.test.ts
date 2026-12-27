import { describe, expect, it } from 'vitest'
import { MODELS } from './models'

const v = (id: keyof typeof MODELS, x: number, p: Record<string, number> = {}) => MODELS[id].run(x, p)

describe('interactive models', () => {
  it('peak-qps matches Lesson 2 (50M × 40 ÷ 86,400 ≈ 23K, ×3 ≈ 69K)', () => {
    const o = v('peak-qps', 3, { dau: 50e6, actions: 40, capacity: 100_000 })
    expect(o.rows[0]!.value).toBe('23K/s')
    expect(o.rows[1]!.value).toBe('69K/s')
    expect(o.verdict?.ok).toBe(true)
    expect(v('peak-qps', 5, { dau: 50e6, actions: 40, capacity: 100_000 }).verdict?.ok).toBe(false)
  })
  it('servers: 60K at 5K each, 30% headroom = 16, plus 1 spare = 17', () => {
    expect(v('servers', 60_000, { perServer: 5000, headroomPct: 30, spares: 1, budget: 20 }).rows[2]!.value).toBe('17 servers')
  })
  it('servers: 60K at 2K each with 30% headroom is exactly 39 (+1 spare = 40), no float round-up', () => {
    expect(v('servers', 60_000, { perServer: 2000, headroomPct: 30, spares: 1, budget: 40 }).verdict?.ok).toBe(true)
  })
  it('cache-hit: 20K reads at 90% leaves 2,000 for the DB', () => {
    expect(v('cache-hit', 90, { reads: 20_000, dbCapacity: 3000 }).rows[1]!.value).toBe('2,000/s')
  })
  it('accepts the exact cache threshold and rejects one point less', () => {
    const p = { reads: 20_000, dbCapacity: 3000 }
    expect(v('cache-hit', 85, p).verdict?.ok).toBe(true)
    expect(v('cache-hit', 84, p).verdict?.ok).toBe(false)
  })
  it('quorum overlap needs R + W > N', () => {
    expect(v('quorum', 2, { n: 5, w: 3 }).verdict?.ok).toBe(false)
    expect(v('quorum', 3, { n: 5, w: 3 }).verdict?.ok).toBe(true)
  })
  it('ring: 4 nodes plus one moves 20%', () => {
    expect(v('ring-moves', 4).rows[1]!.value).toBe('20%')
  })
  it('availability: two 99% replicas give 99.99%', () => {
    const o = v('availability', 2, { nodePct: 99, targetPct: 99.99 })
    expect(o.rows[1]!.value).toBe('99.99%')
    expect(o.verdict?.ok).toBe(true)
  })
  it('token bucket: capacity 20 + 5/s over 4 s = 40', () => {
    expect(v('token-bucket', 20, { rate: 5, seconds: 4, burst: 20 }).rows[2]!.value).toBe('40')
  })
  it('retries: 3 attempts over 3 layers = 27', () => {
    expect(v('retry-amplification', 3, { attempts: 3, limit: 10 }).rows[1]!.value).toBe('27')
  })
  it('raft: survive 3 failures with 7 nodes', () => {
    expect(v('raft-majority', 3).rows[1]!.value).toBe('7')
  })
  it('gossip: 1,000 nodes in 10 rounds', () => {
    expect(v('gossip-rounds', 3).rows[1]!.value).toBe('10')
  })
  it('queue: 6,000/min in, 2 workers × 2,000/min, 15 min → 30,000 backlog', () => {
    expect(v('queue-backlog', 2, { arrivalsPerMin: 6000, perWorkerPerMin: 2000, minutes: 15 }).rows[2]!.value).toBe('30,000 jobs')
    expect(v('queue-backlog', 3, { arrivalsPerMin: 6000, perWorkerPerMin: 2000, minutes: 15 }).verdict?.ok).toBe(true)
  })
  it('b-tree: 100M rows with fan-out 100 = 4 levels', () => {
    expect(v('btree-levels', 8, { fanout: 100 }).rows[1]!.value).toBe('4')
  })
  it('rtt: 3 round trips at 60 ms = 180 ms', () => {
    expect(v('rtt-handshake', 60, { roundTrips: 3, budgetMs: 200 }).rows[1]!.value).toBe('180 ms')
  })
})

describe('fundamentals models', () => {
  const val = (o: { rows: { label: string; value: string }[] }, i: number) => o.rows[i]!.value
  it('thread-pool: 400 rps × 50 ms = 20 busy threads; overflows a pool of 16', () => {
    expect(val(MODELS['thread-pool'].run(50, { rps: 400, threads: 32 }), 1)).toBe('20')
    expect(MODELS['thread-pool'].run(50, { rps: 400, threads: 32 }).verdict!.ok).toBe(true)
    expect(MODELS['thread-pool'].run(50, { rps: 400, threads: 16 }).verdict!.ok).toBe(false)
  })
  it('backoff: base 100, cap 2000 doubles then caps', () => {
    const r5 = MODELS['backoff'].run(5, { baseMs: 100, capMs: 2000 })
    expect(val(r5, 1)).toMatch(/^1,?600 ms$/)
    expect(val(r5, 2)).toMatch(/^3,?100 ms$/)
    expect(val(MODELS['backoff'].run(7, { baseMs: 100, capMs: 2000 }), 1)).toMatch(/^2,?000 ms$/)
    expect(MODELS['backoff'].run(10, { baseMs: 100, capMs: 2000 }).verdict!.ok).toBe(false)
  })
  it('backoff: the deadline comes from the lesson (2 s fits three retries of 200/400/800 ms, not four)', () => {
    expect(MODELS['backoff'].run(3, { baseMs: 200, capMs: 5000, budgetMs: 2000 }).verdict!.ok).toBe(true)
    expect(MODELS['backoff'].run(4, { baseMs: 200, capMs: 5000, budgetMs: 2000 }).verdict!.ok).toBe(false)
    expect(MODELS['backoff'].run(4, { baseMs: 200, capMs: 5000, budgetMs: 2000 }).verdict!.text).toContain('2 s')
  })
  it('transfer-time: latency- and bandwidth-bound are neutral observations', () => {
    expect(MODELS['transfer-time'].run(0.05, { rttMs: 100, roundTrips: 3, mbps: 8 }).verdict!.neutral).toBe(true)
    expect(MODELS['transfer-time'].run(5, { rttMs: 100, roundTrips: 3, mbps: 8 }).verdict!.neutral).toBe(true)
  })
  it('frame-budget: 60 Hz gives 16.7 ms, 90 Hz overruns 12 ms of work', () => {
    expect(val(MODELS['frame-budget'].run(60, { workMs: 12 }), 1)).toBe('16.7 ms')
    expect(MODELS['frame-budget'].run(90, { workMs: 12 }).verdict!.ok).toBe(false)
  })
  it('cidr-hosts: /24 has 254 usable, /31 has 2', () => {
    expect(val(MODELS['cidr-hosts'].run(24, { need: 1 }), 2)).toBe('254')
    expect(val(MODELS['cidr-hosts'].run(31, { need: 1 }), 2)).toBe('2')
  })
  it('transfer-time: 3 × 100 ms + 1 MB at 8 Mbit/s = 1,300 ms', () => {
    expect(val(MODELS['transfer-time'].run(1, { rttMs: 100, roundTrips: 3, mbps: 8 }), 2)).toBe('1,300 ms')
  })
  it("pool-size: Little's law 500 qps × 20 ms = 10 busy", () => {
    expect(val(MODELS['pool-size'].run(20, { qps: 500, pool: 20 }), 1)).toBe('10')
  })
  it('n-plus-one: 50 rows at 2 ms = 102 ms', () => {
    expect(val(MODELS['n-plus-one'].run(50, { rttMs: 2 }), 1)).toBe('102 ms')
  })
  it('bdp-window: 64 KiB over 100 ms is about 5.2 Mbit/s', () => {
    expect(val(MODELS['bdp-window'].run(64, { rttMs: 100, linkMbps: 100 }), 1)).toBe('5.2 Mbit/s')
  })
  it('context-switch: ten competing slices and eleven switches before the next turn', () => {
    const o = MODELS['context-switch'].run(10, { switchUs: 5, runnable: 11 })
    expect(val(o, 2)).toBe('0.05%')
    expect(val(o, 3)).toBe('100.055 ms')
    expect(o.verdict?.ok).toBe(false)
    const short = MODELS['context-switch'].run(0.25, { switchUs: 5, runnable: 11 })
    expect(val(short, 1)).toBe('3,922')
    expect(val(short, 2)).toBe('1.96%')
    expect(short.verdict?.ok).toBe(false)
  })
  it('hash-cost: each +1 doubles the cost (50 ms at 10 -> 200 ms at 12)', () => {
    const params = { msAt10: 50, logins: 30, cores: 6 }
    const o = MODELS['hash-cost'].run(12, params)
    expect(val(o, 1)).toBe('200 ms')
    expect(val(o, 3)).toBe('6 cores')
    expect(v('hash-cost', 11, params).verdict?.neutral).toBe(true)
    expect(o.verdict?.ok).toBe(true)
    expect(v('hash-cost', 13, params).verdict?.ok).toBe(false)
  })
  it('fr-tracks: 1000 px, 200 px fixed, two 20 px gaps, 3 fr -> 1fr = 253.3 px', () => {
    const o = MODELS['fr-tracks'].run(1000, { fixedPx: 200, gapPx: 20, gaps: 2, frTotal: 3 })
    expect(val(o, 2)).toBe('253.3 px')
    expect(o.verdict!.ok).toBe(true)
    expect(MODELS['fr-tracks'].run(560, { fixedPx: 200, gapPx: 20, gaps: 2, frTotal: 3 }).verdict!.ok).toBe(false)
  })
  it('heap-growth: 40 MB + 3 MB x 50 route changes = 190 MB, over a 150 MB budget', () => {
    const o = MODELS['heap-growth'].run(50, { baseMb: 40, leakMb: 3, budgetMb: 150 })
    expect(val(o, 2)).toBe('190 MB')
    expect(o.verdict!.ok).toBe(false)
    expect(MODELS['heap-growth'].run(30, { baseMb: 40, leakMb: 3, budgetMb: 150 }).verdict!.ok).toBe(true)
  })
  it('rollout: 1% of 60,000 rpm at 5% errors = 30 failures/min, alarm at 50 in 1.7 min', () => {
    const o = MODELS['rollout'].run(1, { rpm: 60000, badPct: 5, alarmFailures: 50 })
    expect(val(o, 1)).toBe('30')
    expect(val(o, 2)).toBe('1.7')
  })
  it('offset-scan: page 5,000 at 20 per page produces 100,000 rows', () => {
    const o = MODELS['offset-scan'].run(5000, { pageSize: 20 })
    expect(val(o, 1)).toBe('99,980')
    expect(val(o, 2)).toBe('100,000')
    expect(o.verdict!.ok).toBe(false)
  })
  it('deadline-chain: three 500 ms timeouts exceed a 1,000 ms deadline; 300 ms fits', () => {
    expect(val(MODELS['deadline-chain'].run(500, { calls: 3, deadlineMs: 1000 }), 1)).toBe('1,500 ms')
    expect(MODELS['deadline-chain'].run(500, { calls: 3, deadlineMs: 1000 }).verdict!.ok).toBe(false)
    expect(MODELS['deadline-chain'].run(300, { calls: 3, deadlineMs: 1000 }).verdict!.ok).toBe(true)
  })
  it('capacity: 10M DAU, 40 reads and 2 writes of 1 KB per user, 3x peak, 7-day hot set, per-node limits', () => {
    const p = { readsPerUser: 40, writesPerUser: 2, payloadKb: 1, peakFactor: 3, hotDays: 7, cacheGb: 48, readsPerNode: 10000, writesPerNode: 5000, diskTbPerNode: 10 }
    const o = MODELS['capacity'].run(10, p)
    expect(val(o, 0)).toBe('14K/s · 2 nodes uncached')
    expect(val(o, 1)).toBe('694/s · 1 node')
    expect(val(o, 2)).toBe('20 GB')
    expect(val(o, 3)).toBe('7.3 TB · 1 node')
    expect(val(o, 4)).toBe('140 GB · 3 cache nodes')
    // the recommended design (a small cache cluster) is not marked as a failure
    expect(o.verdict!.ok).toBe(true)
    expect(o.verdict!.text).toContain('3 nodes for the hot set in cache')
    expect(MODELS['capacity'].run(1, p).verdict!.text).toContain('fits on one node')
    expect(MODELS['capacity'].run(100, p).verdict!.text).toContain('30 nodes for the hot set in cache')
    expect(MODELS['capacity'].run(100, p).verdict!.neutral).toBe(true)
  })
  it('load-shed: 1,500/s into 1,000/s capacity for 60 s queues 30,000 and waits 30 s; any sustained excess warns', () => {
    const p = { capacity: 1000, timeoutS: 2, seconds: 60 }
    const o = MODELS['load-shed'].run(1500, p)
    expect(val(o, 0)).toBe('30,000')
    expect(val(o, 1)).toBe('30 s')
    expect(val(o, 2)).toBe('0/s')
    expect(val(o, 3)).toBe('1,000/s')
    expect(o.verdict!.ok).toBe(false)
    expect(MODELS['load-shed'].run(900, p).verdict!.ok).toBe(true)
    const small = MODELS['load-shed'].run(1010, p)
    expect(small.verdict!.ok).toBe(false)
    expect(small.verdict!.text).toContain('after about 200 s')
  })
  it('distinguishes new arrivals from callers at the front of the queue', () => {
    const p = { capacity: 1000, timeoutS: 2, seconds: 60 }
    // 2,040 rows wait, but requests finishing now are only 2,040 / 1,034 seconds old.
    expect(val(MODELS['load-shed'].run(1034, p), 2)).toBe('1,000/s')
    expect(val(MODELS['load-shed'].run(1035, p), 2)).toBe('0/s')
  })
  it('virtual-list: 10,000 rows x 8 elements = 80,000; virtualized window of 27 rows = 216', () => {
    const o = MODELS['virtual-list'].run(10000, { rowPx: 48, viewportPx: 800, overscan: 5, nodesPerRow: 8, domBudget: 1400 })
    expect(val(o, 0)).toBe('80,000')
    expect(val(o, 1)).toBe('27')
    expect(val(o, 2)).toBe('216')
    expect(o.verdict!.ok).toBe(false)
  })
  it('layout-thrash: 200 interleaved reads and writes at 0.25 ms each = 50 ms, over a 16.7 ms frame; batched shows 0.25 ms', () => {
    const o = MODELS['layout-thrash'].run(200, { layoutMs: 0.25, frameMs: 16.7 })
    expect(val(o, 1)).toBe('50 ms')
    expect(val(o, 3)).toBe('0.25 ms')
    expect(o.verdict!.ok).toBe(false)
    expect(MODELS['layout-thrash'].run(40, { layoutMs: 0.25, frameMs: 16.7 }).verdict!.ok).toBe(true)
  })
  it('counts handler and paint even when the worker removes the input delay', () => {
    const p = { chunkMs: 50, goodInpMs: 200, handlerPaintMs: 80 }
    const o = MODELS['long-task'].run(400, p)
    expect(val(o, 0)).toBe('480 ms')
    expect(val(o, 1)).toBe('8')
    expect(val(o, 2)).toBe('130 ms')
    expect(val(o, 3)).toBe('80 ms')
    expect(o.verdict!.ok).toBe(false)
    expect(MODELS['long-task'].run(120, p).verdict!.ok).toBe(true)
    expect(MODELS['long-task'].run(121, p).verdict!.ok).toBe(false)
    expect(val(MODELS['long-task'].run(20, p), 2)).toBe('100 ms')
  })
  it('amdahl: 10 s serial + 90 s parallel -> 19 s (5.3×) on 10 cores, 13 s (7.7×) on 30, ceiling 10×', () => {
    const p = { serialS: 10, parallelS: 90 }
    const ten = MODELS.amdahl.run(10, p)
    expect(val(ten, 0)).toBe('19 s')
    expect(val(ten, 1)).toBe('5.3×')
    expect(val(ten, 2)).toBe('10×')
    expect(val(ten, 3)).toBe('52.6%')
    expect(MODELS.amdahl.run(8, p).verdict?.ok).toBe(false)
    expect(MODELS.amdahl.run(9, p).verdict?.ok).toBe(true)
    expect(MODELS.amdahl.run(11, p).verdict?.ok).toBe(true)
    expect(MODELS.amdahl.run(12, p).verdict?.ok).toBe(false)
    expect(ten.verdict!.ok).toBe(true)
    const thirty = MODELS.amdahl.run(30, p)
    expect(val(thirty, 0)).toBe('13 s')
    expect(val(thirty, 1)).toBe('7.7×')
    expect(thirty.verdict!.ok).toBe(false)
    expect(val(MODELS.amdahl.run(1, p), 1)).toBe('1×')
  })
})
