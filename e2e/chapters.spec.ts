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
  await page.getByRole('searchbox').fill('mobile')
  await expect(page.getByRole('heading', { name: 'Accessible forms' })).toBeVisible()
  await page.goto('/revision?s=frontend')
  await page.getByRole('combobox', { name: 'Chapter' }).selectOption('frontend-3')
  await expect(page.getByText('No cards due in this chapter')).toBeVisible()
})
