import { expect, test } from '@playwright/test'
import { correctAnswer, seed } from './helpers'
import type { Topic } from '../src/content/types'

test('a chapter milestone survives reload and suggests the next chapter on the map and home', async ({ page }) => {
  const topics: Topic[] = await (await page.request.get('/src/content/generated/topics.json')).json()
  const final = topics.find((t) => t.id === 202)!
  const next = topics.find((t) => t.id === 528)!
  const pass = { completed: true, attempts: 1, bestScorePercent: 100, firstClearXpAwarded: true }
  await seed(page, { extra: {
    topicProgress: { 801: pass, 201: pass },
    quizAttempts: { 'topic-202': {
      hearts: 3, completed: false,
      answers: Object.fromEntries(final.questions.map((q) => [q.id, correctAnswer(q)])),
      results: Object.fromEntries(final.questions.map((q) => [q.id, true])),
    } },
  } })
  await page.goto(`/quiz/${final.slug}`)
  await expect(page.getByRole('heading', { name: 'Chapter 1 complete!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start chapter 2' })).toHaveAttribute('href', `/topic/${next.slug}`)
  await page.getByRole('link', { name: 'Finish for today' }).click()
  await expect(page.getByTestId('home-continue-link')).toHaveAttribute('href', `/topic/${next.slug}`)
  await page.getByTestId('section-card-frontend').click()
  await expect(page.getByTestId('chapter-1')).toContainText('Complete')
  await page.reload()
  await expect(page.getByTestId('chapter-1')).toHaveAttribute('data-collapsed', 'true')
  await expect(page.getByTestId('chapter-2')).toHaveAttribute('data-collapsed', 'false')
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', `/topic/${next.slug}`)
  await page.goto('/')
  await expect(page.getByTestId('home-continue-link')).toHaveAttribute('href', `/topic/${next.slug}`)
})

test('chapter controls work with the keyboard and search reaches folded lessons', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/s/frontend')
  const chapter = page.getByTestId('chapter-3')
  await chapter.getByRole('button').press('Enter')
  await expect(chapter.getByTestId('station-802')).toBeVisible()
  await chapter.locator('h2 button').press('Space')
  await expect(chapter).toHaveAttribute('data-collapsed', 'true')
  await page.getByRole('combobox', { name: 'Go to chapter' }).selectOption('frontend-3')
  await expect(chapter.locator('h2 button')).toBeFocused()
  await expect(chapter).toBeInViewport()
  await page.getByRole('searchbox').fill('Accessible forms')
  await expect(page.getByRole('heading', { name: '4 results' })).toBeVisible()
  await page.getByRole('searchbox').fill('mobile')
  await expect(page.locator('#curriculum details[open] summary').filter({ hasText: 'Accessible forms' })).toBeVisible()
  await page.goto('/revision?s=frontend')
  await page.getByRole('combobox', { name: 'Chapter' }).selectOption('frontend-3')
  await page.reload()
  await expect(page.getByText('No cards due in this chapter')).toBeVisible()
  await page.getByRole('link', { name: 'Open chapter 3' }).click()
  await expect(chapter.locator('h2 button')).toBeFocused()
  await expect(chapter.getByTestId('station-802')).toBeVisible()
})

test('list cards fold independently and reveal the lesson on return', async ({ page }) => {
  await page.goto('/s/system-design?view=list')
  const list = page.locator('#curriculum')
  const units = list.locator('details')
  await expect(units.first().locator('summary')).toContainText('Foundations')
  await expect(list.locator('details[open]')).toHaveCount(0)
  const bosses = units.filter({ has: page.locator('summary', { hasText: 'Boss fights' }) })
  await bosses.locator('summary').press('Enter')
  await expect(bosses.getByRole('link').first()).toBeVisible()
  await units.first().locator('summary').press('Space')
  await expect(list.locator('details[open]')).toHaveCount(2)
  await bosses.locator('summary').press('Space')
  await expect(bosses.getByRole('link').first()).toBeHidden()
  const lesson = units.first().getByRole('link').first()
  await lesson.click()
  await expect(page.getByTestId('topic-title')).toBeVisible()
  await page.goBack()
  await expect(lesson).toBeFocused()
  await expect(lesson).toBeInViewport()
})

test('list search opens matching chapters and clearing it folds all chapters', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/s/frontend?view=list')
  const list = page.locator('#curriculum')
  const first = list.locator('summary').first()
  await expect(first).toContainText('Chapter 1')
  await expect(list.locator('details[open]')).toHaveCount(0)
  await first.press('Enter')
  await expect(list.getByRole('link').first()).toBeVisible()
  const search = page.getByRole('searchbox')
  await search.fill('form')
  await expect(list.getByRole('link').first()).toBeVisible()
  await expect(list.locator('details:not([open])')).toHaveCount(0)
  await first.click()
  await search.fill('forms')
  await expect(list.getByRole('link').first()).toBeVisible()
  await expect(list.locator('details:not([open])')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(first).toContainText('Chapter 1')
  await expect(list.locator('details[open]')).toHaveCount(0)
  await expect(search).toBeFocused()
})

test('switching courses preserves an independent bookmark and chapter directory', async ({ page }) => {
  const topics: Topic[] = await (await page.request.get('/src/content/generated/topics.json')).json()
  const backend = topics.find((t) => t.id === 238)!
  const frontend = topics.find((t) => t.id === 802)!
  for (const t of [backend, frontend]) {
    await page.goto(`/topic/${t.slug}`)
    await expect(page.getByTestId('topic-title')).toHaveText(t.title)
  }
  await page.goto('/s/backend')
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', `/topic/${backend.slug}`)
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await page.getByRole('navigation', { name: 'Go to chapter' }).getByText('Shipping a service').click()
  await expect(page.getByTestId('chapter-11').locator('h2 button')).toBeFocused()
  await expect(page.getByTestId('station-803')).toBeVisible()
  await page.goto('/cheat-sheet?s=backend')
  await page.getByRole('combobox', { name: 'Chapter' }).selectOption('backend-11')
  await page.reload()
  await expect(page.getByTestId('cheat-backend').getByRole('heading')).toHaveCount(3)
  await page.goto('/s/frontend')
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', `/topic/${frontend.slug}`)
})

test('a chapter recap stays in that course and draws one question per lesson', async ({ page }) => {
  await page.goto('/s/networking')
  await page.getByRole('link', { name: 'Practise chapter 1 · 3 questions' }).click()
  await expect(page.getByText(/Chapter 1 recap · Packets and addresses/)).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Round progress' })).toHaveAttribute('aria-valuemax', '3')
  await expect(page.getByRole('group', { name: 'Pick what to mix' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Leave quick play' }).click()
  await expect(page).toHaveURL(/\/s\/networking\?chapter=networking-1$/)
  await expect(page.getByTestId('chapter-1').locator('h2 button')).toBeFocused()
})

test('lesson outline links to its siblings and reopens the chapter on the map', async ({ page }) => {
  const topics: Topic[] = await (await page.request.get('/src/content/generated/topics.json')).json()
  const topic = topics.find((t) => t.id === 802)!
  await page.goto(`/topic/${topic.slug}`)
  const summary = page.getByTestId('lesson-goals').locator('summary')
  await expect(summary).toContainText('Chapter 3 · Lesson 3 of 4')
  await summary.press('Enter')
  const outline = page.getByRole('navigation', { name: 'Chapter lessons' })
  await expect(outline.getByRole('listitem')).toHaveCount(4)
  await expect(outline.locator('[aria-current=page]')).toContainText(topic.title)
  await outline.getByRole('link').first().click()
  await expect(page.getByTestId('topic-title')).toHaveText(topics.find((t) => t.id === 209)!.title)
  await expect(outline.locator('[aria-current=page]')).toContainText(topics.find((t) => t.id === 209)!.title)
  await outline.getByRole('link', { name: 'View chapter on map' }).click()
  await expect(page.getByTestId('chapter-3').locator('h2 button')).toBeFocused()
})

test('a pass shows progress and continues a partially answered quiz in the same chapter', async ({ page }) => {
  const topics: Topic[] = await (await page.request.get('/src/content/generated/topics.json')).json()
  const first = topics.find((t) => t.id === 801)!
  const second = topics.find((t) => t.id === 201)!
  const attempt = (t: Topic, n: number) => ({
    hearts: 3, completed: false,
    answers: Object.fromEntries(t.questions.slice(0, n).map((q) => [q.id, correctAnswer(q)])),
    results: Object.fromEntries(t.questions.slice(0, n).map((q) => [q.id, true])),
  })
  await seed(page, { extra: {
    quizAttempts: { 'topic-801': attempt(first, first.questions.length), 'topic-201': attempt(second, 1) },
  } })
  await page.goto(`/quiz/${first.slug}`)
  await expect(page.getByTestId('chapter-progress')).toContainText('1 of 3 lessons complete')
  await page.getByRole('link', { name: 'Continue quiz' }).click()
  await expect(page).toHaveURL(`/quiz/${second.slug}`)
  await expect(page.getByText(second.questions[1]!.prompt, { exact: true })).toBeVisible()
})
