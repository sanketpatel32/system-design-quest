import { expect, test } from '@playwright/test'

// Phone layout checks: focus mode, no sideways scrolling, comfortable tap targets
test.describe('phone layout', () => {
  test.use({ hasTouch: true })

  test('quiz runs in focus mode: no app header or tab bar on a phone, in portrait and landscape', async ({ page }) => {
    for (const [w, h] of [[390, 844], [740, 360]] as const) {
      await page.setViewportSize({ width: w, height: h })
      await page.goto('/quiz/the-system-design-interview?unlockAll=1')
      await expect(page.getByRole('button', { name: /^Question 1/ })).toBeVisible()
      await expect(page.getByTestId('app-header')).toBeHidden()
      await expect(page.locator('nav.tabbar')).toBeHidden()
      // The first answer option is on the first screen even sideways
      const first = page.locator('label.choice-row').first()
      await expect(first).toBeVisible()
      const box = await first.boundingBox()
      const bar = await page.locator('.quizbar').boundingBox()
      expect(box!.y + 20, `first option peeks above the submit bar at ${w}x${h}`).toBeLessThan(bar!.y)
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(page.getByTestId('app-header')).toBeVisible()
  })
})

test.describe('phone diagrams', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
  test('wide diagrams fit the card on a phone and open full screen with pan and close', async ({ page }, info) => {
    await page.goto('/topic/capacity-planning-for-a-service?unlockAll=1')
    const fig = page.getByTestId('sketch-figure').first()
    await fig.scrollIntoViewIfNeeded()
    const frame = fig.locator('.sketch-frame')
    // No sideways scrolling inside the card: the diagram fits its frame
    expect(await frame.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
    await fig.getByTestId('diagram-zoom').click()
    const viewer = page.getByTestId('diagram-viewer')
    await expect(viewer).toBeVisible()
    // Opens at actual size so a wide diagram pans sideways; Fit screen shows the whole thing
    const body = page.getByTestId('diagram-viewer-body')
    await expect.poll(() => body.evaluate((e) => e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth)).toBe(true)
    await expect(viewer.getByRole('button', { name: 'Close the diagram' })).toBeFocused()
    const initial = await body.evaluate(el => el.scrollWidth)
    await viewer.getByRole('button', { name: 'Zoom in' }).click()
    await expect(viewer.getByRole('status')).toHaveText('125%')
    expect(await body.evaluate(el => el.scrollWidth)).toBeGreaterThan(initial)
    await body.press('ArrowRight')
    await expect.poll(() => body.evaluate(e => e.scrollLeft)).toBeGreaterThan(0)
    const strip = viewer.getByRole('slider', { name: 'Pan across the diagram' })
    await strip.press('End')
    await expect.poll(() => body.evaluate(e => e.scrollWidth - e.scrollLeft - e.clientWidth)).toBeLessThanOrEqual(1)
    await page.screenshot({ path: info.outputPath('zoomed.png') })
    await page.getByRole('button', { name: 'Fit screen' }).click()
    await expect(strip).toBeHidden()
    await expect.poll(() => body.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(viewer).toBeHidden()
    await expect(fig.getByTestId('diagram-zoom')).toBeFocused()
    await page.getByTestId('diagram-zoom').first().click()
    await page.getByRole('button', { name: 'Close the diagram' }).click()
    await expect(viewer).toBeHidden()
  })
})

test('portrait lesson diagrams keep their labels at a readable scale', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/topic/the-system-design-interview')
  const figure = page.getByTestId('sketch-figure')
  await figure.scrollIntoViewIfNeeded()
  const img = figure.locator('.sketch-img')
  await expect.poll(() => img.evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(750)
  await expect(figure.locator('figcaption p')).toBeVisible()
})

test('a failed diagram has a description, a retry and a keyboard-accessible reading view', async ({ page }) => {
  await page.route('**/diagrams/243.svg', route => route.abort(), { times: 1 })
  await page.goto('/topic/subnets-and-cidr')
  const fig = page.getByTestId('sketch-figure')
  await fig.scrollIntoViewIfNeeded()
  await expect(fig.getByRole('status')).toContainText('couldn’t load')
  await expect(fig).toContainText('printer at .100')
  await fig.getByRole('button', { name: 'Retry diagram' }).click()
  await expect.poll(() => fig.locator('img').evaluate(el => el.naturalWidth)).toBeGreaterThan(100)
  await fig.getByText('Read the diagram').press('Enter')
  await expect(fig.getByText(/With a \/26 the laptop/)).toBeVisible()
})

test('phone shell respects notches and the dynamic viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/s/system-design')
  // viewport-fit=cover turns on env(safe-area-inset-*), which the header, tab bar, quiz bar and feedback sheet pad by
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/)
  const tabbar = page.locator('nav.tabbar')
  const box = await tabbar.boundingBox()
  expect(Math.round(box!.y + box!.height)).toBe(844)
  // Last bit of page content can scroll clear of the tab bar
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const mainBottom = await page.locator('main').evaluate((m) => m.getBoundingClientRect().bottom - parseFloat(getComputedStyle(m).paddingBottom))
  expect(mainBottom).toBeLessThanOrEqual(box!.y)
})

/** Interactive elements on screen that are smaller than 44px in either direction (the hit area is what counts). */
async function smallTargets(page: import('@playwright/test').Page, scope = 'body') {
  return page.evaluate((sel) => {
    const out: string[] = []
    for (const el of document.querySelector(sel)!.querySelectorAll<HTMLElement>('a[href], button, select, input:not([type=hidden]), summary, [role=button]')) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue
      if (el.closest('.react-flow__attribution, .sketch-caption, p, li')) continue // inline text links are exempt
      if (r.height < 44 || r.width < 24) out.push(`${el.tagName}:${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    return out
  }, scope)
}

test('lesson card dots and quiz question dots are 44px tall tap targets', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/topic/where-to-cache?unlockAll=1')
  for (const b of await page.getByRole('button', { name: /^Go to card/ }).all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.getByRole('button', { name: 'Go to card 3', exact: true }).click()
  await expect(page.getByText('Card 3 of')).toBeVisible()
  await page.goto('/quiz/where-to-cache?unlockAll=1')
  for (const b of await page.getByRole('button', { name: /^Question \d/ }).all()) {
    const r = (await b.boundingBox())!
    expect(r.height).toBeGreaterThanOrEqual(44)
    expect(r.width).toBeGreaterThanOrEqual(24)
  }
})

test('map unit toggles, map view switch and lesson sections are 44px tap targets', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/s/system-design?unlockAll=1')
  await expect(page.getByTestId('jump-current')).toBeVisible()
  for (const b of await page.locator('[data-testid^="unit-toggle-"]').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  for (const b of await page.getByRole('group', { name: 'Map view' }).getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.goto('/topic/where-to-cache?unlockAll=1')
  const sections = page.locator('.deep-card > summary, .lesson-track button, .lesson-track a')
  await expect(page.locator('.deep-card > summary')).toHaveCount(7)
  for (const b of await sections.all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
})

test('cheat sheet links are 44px tap targets on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  for (const s of ['system-design', 'frontend']) {
    await page.goto(`/cheat-sheet?s=${s}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main a[href]')].filter((a) => a.getBoundingClientRect().height < 44).map((a) => `${a.textContent?.slice(0, 30)} ${Math.round(a.getBoundingClientRect().height)}`),
    )
    expect(small, s).toEqual([])
  }
})

test('text inputs, selects and textareas are at least 16px on a phone (no iOS focus zoom)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['/s/system-design', '/settings', '/boss/url-shortener?unlockAll=1', '/quiz/back-of-envelope-estimation?unlockAll=1']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => ((d as HTMLDetailsElement).open = true)))
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('input, select, textarea')]
        .filter((e) => !['checkbox', 'radio', 'range', 'file', 'hidden'].includes((e as HTMLInputElement).type))
        .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16)
        .map((e) => `${e.tagName}#${e.id} ${getComputedStyle(e).fontSize}`),
    )
    expect(small, path).toEqual([])
  }
})

test('estimate input opens the number keypad and stays clear of the Submit bar when focused', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/quiz/back-of-envelope-estimation?unlockAll=1')
  await page.getByRole('button', { name: /^Question 2/ }).click()
  const input = page.getByRole('spinbutton')
  await expect(input).toHaveAttribute('inputmode', 'decimal')
  await expect(input).toHaveAttribute('enterkeyhint', 'done')
  await page.evaluate(() => window.scrollTo(0, 0))
  await input.focus()
  await expect.poll(async () => {
    const r = (await input.boundingBox())!
    const bar = (await page.locator('.quizbar').boundingBox())!
    return r.y + r.height <= bar.y && r.y >= 0
  }).toBe(true)
})

test('phone first screens reach the problem and let learners open the goals', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/topic/capacity-planning-for-a-service?unlockAll=1')
  const goals = page.getByTestId('lesson-goals')
  await expect(goals.locator('summary')).toBeInViewport()
  const card = page.getByTestId('problem-lab').getByRole('heading')
  expect((await card.boundingBox())!.y).toBeLessThan(740 * 0.5)
  await goals.locator('summary').click()
  await expect(goals.locator('li').first()).toBeVisible()
  await page.goto('/revision?s=system-design')
  expect((await page.getByRole('heading', { level: 1 }).boundingBox())!.height).toBeLessThan(120)
})

test('phone held sideways: header scrolls away and the tab bar is icon-only but still labelled', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 })
  await page.goto('/topic/where-to-cache?unlockAll=1')
  // The shell appears before the full lesson. Wait until there is a page to scroll.
  await expect(page.getByTestId('problem-lab')).toBeVisible()
  const tabbar = page.locator('nav.tabbar')
  expect((await tabbar.boundingBox())!.height).toBeLessThanOrEqual(52)
  await expect(tabbar.getByRole('link', { name: 'Review' })).toBeVisible()
  for (const t of await tabbar.getByRole('link').all()) expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.mouse.wheel(0, 600)
  await expect.poll(async () => (await page.getByTestId('app-header').boundingBox())!.y).toBeLessThan(-40)
})

test('phone header controls are full-size tap targets', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/s/system-design')
  await expect(page.getByTestId('app-header')).toBeVisible()
  expect(await smallTargets(page, '[data-testid=app-header]')).toEqual([])
})

test.describe('boss canvas on a touch phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('empty canvas lets the page scroll, zoom buttons are 44px, minimap hidden', async ({ page }) => {
    await page.goto('/boss/url-shortener?unlockAll=1')
    await page.getByRole('button', { name: /Stage 4.*Canvas/ }).click()
    const flow = page.locator('.boss-flow')
    await flow.scrollIntoViewIfNeeded()
    await expect(page.getByTestId('canvas-touch-hint')).toBeVisible()
    expect(await page.locator('.boss-flow .react-flow__pane').evaluate((e) => getComputedStyle(e).touchAction)).toBe('pan-y')
    await expect(page.locator('.boss-flow .react-flow__minimap')).toBeHidden()
    for (const b of await page.locator('.react-flow__controls-button').all()) {
      const r = (await b.boundingBox())!
      expect(r.height).toBeGreaterThanOrEqual(44)
      expect(r.width).toBeGreaterThanOrEqual(44)
    }
    expect((await flow.boundingBox())!.height).toBeLessThanOrEqual(844 * 0.62 + 1)
  })
})

test('step through the arrows on a small diagram, read them as text and return to the overview', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 710 })
  await page.goto('/topic/subnets-and-cidr')
  const fig = page.getByTestId('sketch-figure')
  await fig.getByRole('button', { name: 'Trace arrows' }).press('Enter')
  await expect(fig.getByRole('status')).toContainText('Printer A')
  await fig.getByRole('button', { name: 'Next arrow' }).press('Space')
  await expect(fig.getByRole('status')).toContainText('other block')
  await expect(fig.getByRole('status')).toContainText('Gateway')
  await expect(fig.locator('polyline')).toHaveCount(1)
  await page.screenshot({ path: info.outputPath('trace-narrow.png') })
  await fig.getByRole('button', { name: 'Next arrow' }).click()
  await expect(fig.getByRole('status')).toContainText('Printer B')
  await fig.getByRole('button', { name: 'Show all arrows' }).click()
  await fig.getByText('Read the diagram').click()
  await expect(fig.getByRole('listitem')).toHaveCount(3)
  await expect(fig.getByRole('listitem').last()).toContainText('Printer B')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('a missing drawing still has its complete list of connections', async ({ page }) => {
  await page.route('**/diagrams/65.svg', route => route.abort())
  await page.goto('/topic/stream-processing')
  const fig = page.getByTestId('sketch-figure')
  await fig.scrollIntoViewIfNeeded()
  await expect(fig.getByRole('status')).toContainText('couldn’t load')
  await fig.getByText('Read the diagram').click()
  await expect(fig.getByRole('listitem').first()).toContainText('12:00:50')
  await expect(fig.getByRole('listitem').last()).toContainText('Leave count alone')
})

test('diagram tracing distinguishes the alternative cancellation path', async ({ page }, info) => {
  await page.goto('/topic/2pc-saga')
  const fig = page.getByTestId('sketch-figure')
  await fig.getByRole('button', { name: 'Trace arrows' }).click()
  await fig.getByRole('button', { name: 'Previous arrow' }).click()
  await expect(fig.getByRole('status')).toContainText('Alternative')
  await expect(fig.getByRole('status')).toContainText('Check payment')
  await fig.screenshot({ path: info.outputPath('trace-saga.png') })
  await fig.getByTestId('diagram-zoom').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(fig.getByRole('status')).toContainText('Check payment')
})
