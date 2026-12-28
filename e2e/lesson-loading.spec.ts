import { expect, test } from '@playwright/test'

const lesson = /\/assets\/lessons\/(\d+)-[a-f\d]+\.json$/

test('home can run the first problem without fetching any full course or canvas', async ({ page }) => {
  const urls: string[] = []
  page.on('request', request => urls.push(request.url()))
  await page.goto('/')
  const lab = page.getByTestId('problem-lab')
  await lab.getByRole('button', { name: 'Reuse the payment ID' }).click()
  await expect(lab.getByTestId('case-result')).toContainText('That works')
  expect(urls.filter(url => /topics\.json|BossCanvas|xyflow|\/TopicPage\./.test(url))).toEqual([])
  expect(urls.filter(url => lesson.test(url))).toEqual([])
  await lab.getByRole('link', { name: 'See how it works' }).click()
  await expect(page.locator('.lesson-copy h2')).toBeVisible()
  await page.getByTestId('skip-to-quiz').click()
  await expect(page.getByText(/^Question 1 of/)).toBeVisible()
  expect(urls.filter(url => lesson.test(url)).map(url => url.match(lesson)?.[1])).toEqual(['224'])
  expect(urls.filter(url => /topics\.json|BossCanvas|xyflow/.test(url))).toEqual([])
})

test('a guest can start a lesson before downloading sign-in, practice or the design canvas', async ({ page }) => {
  const urls: string[] = []
  page.on('request', request => urls.push(request.url()))
  await page.goto('/topic/the-system-design-interview?step=fix')
  await expect(page.getByTestId('problem-lab')).toBeVisible()
  expect(urls.filter(url => /AccountControls|@clerk|clerk-js|InteractiveBlock|ReferencePath|BossCanvas/.test(url))).toEqual([])
  await page.getByRole('button', { name: 'Practise', exact: true }).click()
  await expect(page.getByText(/Next up is the quiz/)).toBeVisible()
  await expect.poll(() => urls.some(url => url.includes('InteractiveBlock'))).toBe(true)
})

test('one failed lesson can be retried without losing the deep link or the course map', async ({ page }) => {
  await page.route(lesson, route => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('/topic/list-virtualization?step=2')
  await expect(page.getByRole('alert')).toContainText('Virtual Lists')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await page.getByRole('button', { name: 'Try again' }).press('Enter')
  await expect(page.locator('.lesson-copy h2')).toContainText('27 rows')
  await expect(page).toHaveURL(/step=2$/)
})

test('a delayed response from an abandoned lesson cannot overwrite the next screen', async ({ page }) => {
  const held = Promise.withResolvers<void>()
  const received = Promise.withResolvers<void>()
  await page.route(lesson, async route => {
    received.resolve()
    await held.promise
    await route.continue()
  }, { times: 1 })
  await page.goto('/topic/browser-storage')
  await received.promise
  await expect(page.getByRole('status').filter({ hasText: /Opening Cookies/ })).toBeVisible()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click()
  const home = page.getByRole('heading', { name: 'Choose a section', level: 1 })
  await expect(home).toBeInViewport()
  const complete = page.waitForResponse(lesson)
  held.resolve()
  await complete
  await expect(page).toHaveURL(/\/$/)
  await expect(home).toBeInViewport()
  await expect(page.getByTestId('topic-title')).toHaveCount(0)
})

test('a connection failure in a mixed round preserves the score and current question on retry', async ({ page }) => {
  let unavailable: string | undefined
  const seen = new Map<string, number>()
  await page.route(lesson, route => {
    const url = route.request().url()
    seen.set(url, (seen.get(url) ?? 0) + 1)
    if (seen.size === 2 && !unavailable) unavailable = url
    return url === unavailable ? route.fulfill({ status: 503 }) : route.continue()
  })
  await page.goto('/play?warmup=1&seed=connection-test')
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Couldn’t open')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  unavailable = undefined
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText(/^Question 2 of 3/)).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
})
