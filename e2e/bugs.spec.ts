import { expect, test } from '@playwright/test'
import { seed } from './helpers'

const QUIZ = '/quiz/the-system-design-interview'

test('bug 1: See result never crashes and a pass saves automatically', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await seed(page, { answeredTopic1: true })
  await page.goto(QUIZ)
  // Saved without any "Claim progress" step, even after a reload
  await expect(page.getByRole('heading', { name: 'Lesson complete!' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Claim progress' })).toHaveCount(0)
  await page.getByRole('button', { name: /^Question 6/ }).click()
  await page.getByRole('button', { name: 'See result' }).click()
  await expect(page.getByRole('heading', { name: 'Lesson complete!' })).toBeVisible()
  expect(errors).toEqual([])
  await page.goto('/s/system-design')
  await expect(page.getByTestId('station-2')).toHaveAttribute('data-status', 'available')
})

test('bug 2: an untouched order question cannot be submitted or cost a heart', async ({ page }) => {
  await seed(page)
  await page.goto(QUIZ)
  await page.getByRole('button', { name: /^Question 2/ }).click()
  const submit = page.getByRole('button', { name: 'Submit' })
  await expect(submit).toBeDisabled()
  await expect(page.getByText('Move at least one step to set your order.')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('feedback-sheet')).toHaveCount(0)
  await expect(page.getByLabel('3 of 3 hearts remaining').first()).toBeVisible()
  await page.getByRole('button', { name: /Move .* down/ }).first().click()
  await expect(submit).toBeEnabled()
})

test('bug 3: a finished quiz can be retaken for practice', async ({ page }) => {
  await seed(page, { answeredTopic1: true })
  await page.goto(QUIZ)
  await expect(page.getByRole('heading', { name: 'Lesson complete!' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Total XP')).toBeVisible()
  await expect(page.getByText(/^Progress saved/)).toBeVisible()
  const xp = await page.evaluate(() => JSON.parse(localStorage.getItem('sdq-progress-v3')!).xp)
  expect(xp).toBeGreaterThan(0)
  await expect(page.getByText('Total XP').locator('..')).toContainText(String(xp))
  await page.getByTestId('practice-again').click()
  await expect(page.getByText(/Question 1 of 6/)).toBeVisible()
  // Progress stays saved
  await page.goto('/s/system-design')
  await expect(page.getByTestId('station-1')).toHaveAttribute('data-status', 'completed')
})

test('bug 6: a number key then Enter shows feedback instead of skipping it', async ({ page }) => {
  await seed(page)
  await page.goto(QUIZ)
  await expect(page.getByTestId('shortcut-hint')).toBeVisible()
  await page.keyboard.press('1')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('feedback-sheet')).toBeVisible()
  await expect(page.getByText(/Question 1 of 6/)).toBeVisible()
})

test('quiz opened directly offers the lesson first; shortcut hint only on multiple choice', async ({ page }) => {
  await seed(page)
  await page.goto(QUIZ)
  await expect(page.getByTestId('lesson-first').getByRole('link', { name: 'Read the lesson' })).toHaveAttribute('href', '/topic/the-system-design-interview')
  await page.getByRole('button', { name: /^Question 2/ }).click()
  await expect(page.getByTestId('shortcut-hint')).toHaveCount(0)
})

test('bug 4: "See all bosses" scrolls to the full boss list on the map', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await seed(page)
  await page.getByTestId('see-all-bosses').click()
  await expect(page.locator('#arena')).toBeInViewport()
  await expect(page.getByTestId('boss-node-114')).toBeAttached()
  await expect(page.getByTestId('see-all-bosses')).toHaveText(/40 bosses/)
})

test('bug 5: one numbering scheme, and nothing is locked for a new guest', async ({ page }) => {
  await seed(page)
  await expect(page.getByText(/87 lessons cleared in 10 units · practice track/)).toBeVisible()
  await page.goto('/topic/interview-playbook')
  await expect(page.getByTestId('topic-title')).toBeVisible()
  await page.goto('/topic/pastebin')
  await expect(page.getByTestId('topic-title')).toBeVisible()
  await expect(page.getByTestId('lesson-goals').locator('summary')).toContainText('Boss 2 of 40')
  await expect(page.getByText(/^Locked/)).toHaveCount(0)
  await page.goto('/topic/back-of-envelope-estimation')
  await expect(page.getByTestId('problem-lab')).toBeVisible()
  await page.getByRole('button', { name: 'Explain', exact: true }).click()
  await expect(page.getByText(/Card 1 of/)).toBeVisible()
  await page.getByTestId('skip-to-quiz').click()
  await expect(page.getByRole('button', { name: /^Question 1/ })).toBeVisible()
  await page.goto('/boss/pastebin')
  await expect(page.getByRole('button', { name: 'Submit boss attempt' })).toBeEnabled()
})

test('review: Again brings the card back in the same session', async ({ page }) => {
  await page.goto('/topic/the-system-design-interview')
  await page.getByRole('button', { name: /^Go to card/ }).last().click()
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page.getByTestId('today-review')).toContainText('to review')
  await page.getByTestId('today-review').click()
  await expect(page.getByRole('heading', { name: 'Review: all sections' })).toBeVisible()
  const front = page.locator('.panel p.font-display').first()
  const first = (await front.textContent())!
  await page.getByRole('button', { name: 'Show answer' }).click()
  await expect(page.getByRole('button', { name: /^Again/ })).toContainText('in 10 min')
  await page.getByRole('button', { name: /^Again/ }).click()
  await expect(page.getByRole('status')).toContainText('comes back at the end of this session')
  let seenAgain = false
  for (let i = 0; i < 30; i++) {
    if ((await front.textContent()) === first) { seenAgain = true; break }
    await page.getByRole('button', { name: 'Show answer' }).click()
    await page.getByRole('button', { name: /^Good/ }).click()
  }
  expect(seenAgain).toBe(true)
})

test('interview: brief stays visible, canvas reachable, no badge for an empty finish, scenario-specific reference', async ({ page }) => {
  await seed(page)
  await page.goto('/interview')
  await expect(page.locator('#brief')).toHaveText('URL Shortener')
  await expect(page.getByText(/Maya shares a short link/)).toBeVisible()
  const brief = page.getByTestId('interview-brief')
  const checkBrief = async () => {
    await expect(brief.getByRole('heading', { name: 'Scope and targets' })).toBeVisible()
    await expect(brief.locator('summary')).toHaveCount(0)
    await expect(brief.getByText('Create short links', { exact: true })).toBeVisible()
    await expect(brief.getByText(/About 100 visits/)).toBeVisible()
    await expect(brief.getByText(/Full marketing analytics/)).toBeVisible()
    await expect(brief.getByText(/Fifty million people/)).toBeVisible()
  }
  await checkBrief()
  await page.getByRole('button', { name: 'Start mock' }).click()
  await expect(page.getByTestId('interview-overall-timer')).toBeVisible()
  await checkBrief()
  await page.getByRole('button', { name: /Stage 2.*Estimate/ }).click()
  await expect(page.getByText(/Fifty million people/)).toHaveCount(1)
  await page.getByTestId('open-canvas').click()
  await expect(page.getByRole('button', { name: '+ Client' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish early' }).click()
  await expect(page.getByTestId('no-badge-note')).toBeVisible()
  await page.getByRole('button', { name: /Stage 2.*Estimate/ }).click()
  await expect(page.getByText(/Fifty million people/)).toBeVisible()
  await page.getByRole('button', { name: /Stage 4.*Design/ }).click()
  await expect(page.locator('.boss-flow')).toHaveCount(0)
  await page.getByRole('button', { name: /Stage 3.*API/ }).click()
  const ref = page.getByTestId('reference-solution')
  await expect(ref).toContainText('POST /v1/links')
  await expect(ref).not.toContainText('/v1/items')
  await page.getByRole('button', { name: /Stage 5.*Deep dive/ }).click()
  await expect(ref).toContainText('database partition that stores the viral code')
  await expect(ref).toContainText('disjoint ranges')
  await page.getByRole('button', { name: /Stage 6.*Wrap-up/ }).click()
  await expect(ref).toContainText('same short link')
  await expect(ref).not.toContainText('ticket')
  const badges = await page.evaluate(() => JSON.parse(localStorage.getItem('sdq-progress-v3') || '{}').badges ?? [])
  expect(badges).toEqual([])
})

test('visual: on a 2560px screen the Submit bar is centred on the question column', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1400 })
  await seed(page)
  await page.goto(QUIZ)
  const col = await page.getByText(/Question 1 of 6/).boundingBox()
  const bar = await page.locator('.quizbar > div').boundingBox()
  const prompt = await page.locator('main .max-w-3xl').first().boundingBox()
  expect(col && bar && prompt).toBeTruthy()
  expect(Math.abs(bar!.x + bar!.width / 2 - (prompt!.x + prompt!.width / 2))).toBeLessThan(24)
  // UI scales up on very wide screens
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThan(16)
})

test('visual: phone lesson has no sideways scrolling and powers render as superscripts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/topic/back-of-envelope-estimation?unlockAll=1')
  await expect(page.getByTestId('problem-lab')).toBeVisible()
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => ((d as HTMLDetailsElement).open = true)))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await expect(page.getByText(/10⁵/).first()).toBeVisible()
  await expect(page.getByText(/10\^5/)).toHaveCount(0)
})
