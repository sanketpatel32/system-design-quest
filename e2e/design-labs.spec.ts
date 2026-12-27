import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 320, height: 740 } })

async function open(page: Page, route: string, step: number, id: string) {
  await page.goto('/topic/' + route + '?step=' + step)
  const demo = page.getByTestId(id)
  await expect(demo).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  return {
    demo, result: demo.getByRole('status'),
    pick: (name: string) => demo.getByRole('button', { name, exact: true }).click(),
    toggle: (name: RegExp) => demo.getByRole('checkbox', { name }).click(),
  }
}

test('one busy connection can put 90 requests ahead of a new one', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'lb-algorithms', 4, 'pending-requests')
  await expect(result).toContainText('waits behind 90')
  await pick('Active requests')
  await expect(result).toContainText('B · starts now')
  await toggle(/100 requests/)
  await expect(result).toContainText('A · starts now')
})

test('a price survives a crash after a flush or an immediate commit', async ({ page }) => {
  const { pick, result } = await open(page, 'cache-strategies', 1, 'lunch-price')
  for (const plan of ['Restart now', 'Wait 5 s', 'Commit and clear']) {
    if (plan !== 'Restart now') await pick(plan)
    await pick('Restart cache')
    await pick('Read menu')
    await expect(result).toContainText(plan === 'Restart now' ? 'sees ₹150' : 'sees ₹180')
    await pick('Return to Save')
  }
})

test('request sharing stops at a process or product boundary', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'stampede-penetration-avalanche', 3, 'price-rebuilds')
  await pick('Per process')
  await expect(result).toContainText('20 rebuilds')
  await pick('5')
  await expect(result).toContainText('5 rebuilds')
  await pick('Across the service')
  await expect(result).toContainText('1 rebuild')
  await toggle(/different product/)
  await expect(result).toContainText('10,000 rebuilds')
})

test('changing an existing score moves the same member in both directions', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'redis-deep-dive', 1, 'score-order')
  await expect(result).toContainText('Returned · Sam, Jo')
  await pick('400')
  await expect(result).toContainText('Returned · Jo, Mira')
  await toggle(/highest scores/)
  await expect(result).toContainText('Returned · Sam, Mira')
  await expect(result.getByRole('listitem')).toHaveCount(3)
})

test('a restart can leave a half sale only when the rows commit separately', async ({ page }) => {
  const { pick, result } = await open(page, 'sql-vs-nosql', 1, 'checkout-stop')
  await expect(result).toContainText('survived alone')
  await pick('In one transaction')
  await pick('After ticket')
  await expect(result).toContainText('No ticket')
  await pick('After commit')
  await expect(result).toContainText('Ticket B4')
})

test('Chennai cannot infer the sale across a partition', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'cap', 1, 'partition-seat')
  await expect(result).toContainText('Two customers')
  await pick('Require confirmation')
  await expect(result).toContainText('Paused')
  await toggle(/Mumbai sells/)
  await expect(result).toContainText('Paused')
  await toggle(/Cut the link/)
  await expect(result).toContainText('Sold')
})

test('a batch can keep checkout current under a time limit', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'pacelc', 5, 'read-path')
  await toggle(/Checkout/)
  await expect(result).toContainText('price unverified')
  await pick('Leader · 60 ms')
  await expect(result).toContainText('240 ms · too slow')
  await toggle(/one call/)
  await expect(result).toContainText('60 ms · meets both')
})

test('a new write can be ahead of a saved reading position', async ({ page }) => {
  const { pick, toggle, result } = await open(page, 'consistency-models', 2, 'versions-seen')
  await pick('v12')
  await expect(result).toContainText('reply disappeared')
  await toggle(/last write/)
  await expect(result).toContainText('leader · v13')
  await pick('v13')
  await expect(result).toContainText('follower · v13')
})

for (const [route, step, edit, value] of [
  ['choosing-the-right-db', 1, 'phone', 'SEARCH orders'],
  ['idempotency', 2, "retry_key = 'K7' AND qty = 2 AND shopper = 'Maya'", 'No rows'],
  ['live-data-migration-and-resharding', 3, 'id = 42 AND version < 8', 'Pune'],
  ['audit-trails-in-a-service', 2, 'p.job = a.job', 'refund-worker'],
] as const) {
  test('run a SQL correction for ' + route, async ({ page }) => {
    const { demo, result, pick } = await open(page, route, step, 'sql-lab')
    await pick('Run SQL')
    await expect(result).toContainText('returned', { timeout: 15000 })
    if (edit === 'phone') await expect(demo).toContainText('SCAN orders')
    await pick(edit)
    await pick('Run SQL')
    await expect(result).toContainText('match the goal', { timeout: 15000 })
    await expect(demo).toContainText(value)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}

test('consumer groups keep separate positions in the same log', async ({ page }) => {
  const { result, pick } = await open(page, 'kafka', 2, 'order-offsets')
  await pick('Email · Read next')
  await pick('Email · Read next')
  await expect(result).toContainText('order 43 at offset 1')
  await pick('Analytics · Read next')
  await expect(result).toContainText('order 42 at offset 0')
})

test('a hybrid feed saves work for a large post and prepares a small one', async ({ page }) => {
  const { result, pick } = await open(page, 'pub-sub-fan-out', 2, 'timeline-post')
  await expect(result).toContainText('50 s')
  await pick('Push up to 100,000')
  await expect(result).toContainText('0 timeline inserts')
  await pick('100,000')
  await expect(result).toContainText('100,000 timeline inserts')
})

test('a cancellation waits for a confirmed decline and both providers', async ({ page }) => {
  const { result, pick } = await open(page, '2pc-saga', 3, 'cancel-trip')
  await pick('Release room')
  await expect(result).toContainText('Checking payment')
  await pick('Declined')
  await pick('Release flight')
  await expect(result).toContainText('room first')
  await pick('Release room')
  await expect(result).toContainText('Cancelling reservations')
  await pick('Release flight')
  await expect(result).toContainText('Cancelled')
})

test('an older scheduler cannot replace a fenced schedule', async ({ page }) => {
  const { result, toggle, demo } = await open(page, 'leader-election-distributed-locks', 2, 'rota-lease')
  await expect(result).toContainText('overwrote')
  await toggle(/lower grants/)
  await expect(result).toContainText('rejects 33')
  await demo.getByRole('slider').press('Home')
  await expect(result).toContainText('time left')
})

test('two names can light every position of a third name', async ({ page }) => {
  const { result } = await open(page, 'bloom-filters-hyperloglog-count-min', 3, 'fruit-bits')
  await page.getByRole('button', { name: /Add Pear/ }).click()
  await expect(result).toContainText('Still off · 7')
  await page.getByRole('button', { name: /Add Plum/ }).click()
  await expect(result).toContainText('False alarm')
  await page.getByRole('button', { name: /Add Mango/ }).click()
  await expect(result).toContainText('taken')
})

test('one slow call changes the cost of crossing a process boundary', async ({ page }) => {
  const { result, toggle } = await open(page, 'monolith-vs-microservices', 3, 'module-calls')
  await expect(result).toContainText('12 ms')
  await toggle(/20 ms/)
  await expect(result).toContainText('30 ms')
  await toggle(/separate service/)
  await expect(result).toContainText('0.06 ms')
})

test('a slow offer must leave a timely order response', async ({ page }) => {
  const { result, pick, toggle } = await open(page, 'api-gateway', 3, 'order-banner')
  await expect(result).toContainText('903 ms')
  await pick('Return with order')
  await expect(result).toContainText('83 ms')
  await expect(result).toContainText('missed the cutoff')
  await toggle(/Offers/)
  await pick('One at a time')
  await expect(result).toContainText('163 ms')
})

test('replacing a server separates running from ready', async ({ page }) => {
  const { pick, result } = await open(page, 'service-discovery', 2, 'payment-registry')
  await pick('Retire .8')
  await expect(result).toContainText('unreachable')
  await pick('Service name')
  await expect(result).toContainText('.12 · connected')
  await pick('Start .12')
  await expect(result).toContainText('.8 · connected')
})

test('tracing a wait identifies the slow child of the checkout', async ({ page }) => {
  const { result, demo, pick } = await open(page, 'logs-metrics-traces', 2, 'slow-span')
  await demo.getByRole('button', { name: /Inventory/ }).click()
  await expect(result).toContainText('800 ms waiting')
  await pick('43 · Fast')
  await expect(result).toContainText('0 ms waiting')
})

test('shortening one outage clock does not correct the other', async ({ page }) => {
  const { result, demo } = await open(page, 'disaster-recovery-multi-region', 2, 'recovery-clocks')
  await expect(result).toContainText('exceeds the RPO')
  await demo.getByRole('slider', { name: 'Data gap' }).press('ArrowLeft')
  await expect(result).toContainText('meets the RPO')
  await demo.getByRole('slider', { name: 'Downtime' }).press('End')
  await expect(result).toContainText('exceeds the RTO')
})

test('report permissions still protect the database if the app skips a check', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'security-essentials', 1, 'report-views')
  await pick('Read addresses')
  await expect(result).toContainText('No request')
  await toggle(/App checks/)
  await expect(result).toContainText('Allowed')
  await pick('Summary views')
  await expect(result).toContainText('Denied')
  await pick('Read totals')
  await expect(result).toContainText('Allowed')
})

test('a direct upload moves the same bytes along a shorter path', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'object-storage', 3, 'upload-path')
  await pick('90 MB')
  await expect(result).toContainText('App receives · 0 MB')
  await expect(result).toContainText('Storage gets · 9,000 MB')
  await toggle(/directly/)
  await expect(result).toContainText('App receives · 9,000 MB')
  await expect(result).toContainText('Storage gets · 9,000 MB')
})

test('combining plays changes shuffle size without changing totals', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'mapreduce-spark', 2, 'song-count')
  await pick('Play Rain')
  await expect(result).toContainText('4 pairs')
  await toggle(/Add up/)
  await expect(result).toContainText('2 pairs')
  await expect(result).toContainText('Rain 3, Sun 1')
})

test('votes can land in different minutes by event and processing time', async ({ page }) => {
  const { result, pick, demo } = await open(page, 'stream-processing', 1, 'vote-time')
  await expect(result).toContainText('Counted in 12:02')
  await pick('Tap')
  await expect(result).toContainText('Counted in 12:00')
  await demo.getByRole('slider').press('Home')
  await expect(result).toContainText('Both clocks agree')
})

test('a mean can lose the only slow interval', async ({ page }) => {
  const { result, pick } = await open(page, 'time-series-dbs', 2, 'spike-series')
  await expect(result).toContainText('mean hides')
  await pick('Mean and max')
  await expect(result).toContainText('25% · 100%')
  await pick('Every 10 s')
  await expect(result).toContainText('third sample')
})

test('a canary can recover before expanding', async ({ page }) => {
  const { result, pick, toggle } = await open(page, 'blue-green-canary-feature-flags', 2, 'compare-release')
  await pick('Expand')
  await expect(result).toContainText('Pause here')
  await toggle(/corrected/)
  await pick('Expand')
  await expect(result).toContainText('0.2%')
})

test('a matching text result can hide deletion of the wrong character', async ({ page }) => {
  const { result, pick } = await open(page, 'ot-vs-crdt', 2, 'letter-id')
  await expect(result).toContainText('points at t')
  await pick('Shift position')
  await expect(result).toContainText('Delete D at 5 → scat')
  await pick('Position 4')
  await pick('Before D')
  await expect(result).toContainText('Delete E at 4 → cats')
  await pick('Shift position')
  await expect(result).toContainText('Delete D at 5 → cats')
  await pick('After D')
  await pick('Find D')
  await expect(result).toContainText('Delete D at 4 → cats')
})

test('cached scripts can change execution order with async', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'critical-rendering-path', 3, 'basket-scripts')
  await expect(result).toContainText('basket → helper')
  await toggle(/cache/)
  await expect(result).toContainText('helper → basket')
  await pick('defer')
  await toggle(/cache/)
  await expect(result).toContainText('helper → basket')
})

test('the sample is always inert and plain text preserves the original', async ({ page }) => {
  const { demo, toggle } = await open(page, 'xss-and-csrf', 3, 'text-preview')
  const sample = demo.getByTestId('reader-text')
  await demo.getByRole('textbox').fill('<em>Ria & Kai</em>')
  await expect(sample).toHaveText('&lt;em&gt;Ria &amp; Kai&lt;/em&gt;')
  await toggle(/Encode/)
  await expect(sample).toHaveText('<em>Ria & Kai</em>')
  await expect(sample.locator('*')).toHaveCount(0)
})

test('a price change updates only the three affected pages', async ({ page }) => {
  const { demo, result, toggle } = await open(page, 'choosing-a-rendering-strategy', 2, 'target-pages')
  await toggle(/Rebuild all/)
  await expect(result).toContainText('1,000 s')
  await toggle(/Rebuild all/)
  await demo.getByRole('button', { name: /Category/ }).click()
  await demo.getByRole('button', { name: /Sale list/ }).click()
  await expect(result).toContainText('3 builds · 60 ms')
  await expect(result).toContainText('Every price agrees')
})

test('the browser computes the specificity result for every combination', async ({ page }) => {
  const { demo, toggle } = await open(page, 'css-cascade-specificity-layers', 3, 'selector-game')
  const colour = () => demo.getByText('Save ₹200').evaluate(el => getComputedStyle(el).backgroundColor)
  const initial = await colour()
  await toggle(/four classes/)
  expect(await colour()).toBe(initial)
  await toggle(/purple ID/)
  const lighter = await colour()
  expect(lighter).not.toBe(initial)
  await toggle(/four classes/)
  expect(await colour()).toBe(lighter)
})

test('independent sources compound delays, a single common delay does not', async ({ page }) => {
  const { result, toggle } = await open(page, 'tail-latency-and-fan-out', 2, 'fare-deadline')
  await expect(result).toContainText('63.40%')
  await toggle(/together/)
  await expect(result).toContainText('1.00%')
})

test('counter placement changes the busiest owner', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'hot-keys-and-skewed-partitions', 2, 'counter-owners')
  await expect(result).toContainText('50,000 writes/s')
  await toggle(/same partition/)
  await expect(result).toContainText('3,125 writes/s')
  await pick('10')
  await expect(result).toContainText('no headroom')
})

test('the credit view and balance view use the same history', async ({ page }) => {
  const { result, pick, demo } = await open(page, 'event-sourcing-and-cqrs', 1, 'wallet-view')
  await expect(result).toContainText('Balance · ₹380')
  await demo.getByRole('slider').press('End')
  await expect(result).toContainText('Balance · ₹420')
  await pick('Incoming money')
  await expect(result).toContainText('Incoming · ₹540')
})

test('a single busy cell can affect half of all requests', async ({ page }) => {
  const { result, toggle } = await open(page, 'cell-based-architecture-and-blast-radius', 2, 'shop-cells')
  await expect(result).toContainText('100% of shops')
  await toggle(/one database/)
  await toggle(/half of all traffic/)
  await expect(result).toContainText('5% of shops · 50% of traffic')
})

test('a worker limit needs a scheduler that can use the spare capacity', async ({ page }) => {
  const { result, toggle, pick } = await open(page, 'multi-tenancy-and-noisy-neighbours', 3, 'export-slots')
  await expect(result).toContainText('waits 198 s')
  await toggle(/skip blocked/)
  await expect(result).toContainText('waits 0 s')
  await pick('100')
  await expect(result).toContainText('waits 20 s')
})
