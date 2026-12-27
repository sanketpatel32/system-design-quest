import { expect, test } from '@playwright/test'
import { seed } from './helpers'

test('one interview framework: lesson 1 and Interview mode both use the six stages with API', async ({ page }) => {
  await seed(page)
  await page.goto('/topic/the-system-design-interview')
  await page.getByRole('button', { name: 'Go to card 2', exact: true }).click()
  const flow = page.getByRole('list', { name: 'Steps' })
  await expect(flow.getByRole('listitem')).toHaveCount(6)
  await expect(flow).toContainText('API · 10–15 min')
  await flow.getByRole('button', { name: /API/ }).click()
  await expect(page.getByTestId('interview-clock')).toContainText('35 min left')
  await expect(page.getByTestId('interview-clock').getByRole('status')).toContainText('scan ID')
  await page.goto('/interview')
  const stages = page.getByRole('list', { name: 'Interview plan' })
  await expect(stages.getByRole('button')).toHaveCount(6)
  await stages.getByRole('button', { name: /Stage 3.*API/ }).click()
  await expect(page.getByText(/Sketch the request and response/)).toBeVisible()
})

test('lesson cards: specific headings, and card 2 is no longer a repeat of the intro', async ({ page }) => {
  await seed(page, { extra: { unlockedTopicIds: [1, 2, 16] } })
  for (const slug of ['back-of-envelope-estimation', 'cache-strategies']) {
    await page.goto(`/topic/${slug}`)
    const intro = (await page.getByTestId('lesson-goals').locator('ul li').first().textContent())!.trim()
    const n = await page.getByRole('button', { name: /^Go to card/ }).count()
    for (let i = 1; i <= n; i++) {
      await page.getByRole('button', { name: `Go to card ${i}`, exact: true }).click()
      await expect(page.getByText(`Card ${i} of ${n}`, { exact: true })).toBeVisible()
      if (await page.getByTestId('interactive').count()) continue // the try-it card has its own checks
      const h = page.locator('.lesson-copy h2')
      await expect(h).toBeVisible()
      await expect(h).not.toHaveText(/^(Key idea|The core idea|How a request flows|Watch out for|Common trap)$/)
      expect((await page.locator('.lesson-copy p').first().innerText()).trim()).not.toBe(intro)
    }
  }
  await page.goto('/topic/back-of-envelope-estimation')
  await page.getByRole('button', { name: 'Go to card 3', exact: true }).click()
  await expect(page.locator('.lesson-copy h2')).toHaveText(/^Worked example/)
  await expect(page.getByTestId('card-note')).toContainText('relatively modest under these assumptions')
})

test('numeric feedback explains the sanity check without repeating the worked answer', async ({ page }) => {
  await seed(page, { extra: { unlockedTopicIds: [1, 2] } })
  await page.goto('/quiz/back-of-envelope-estimation')
  await page.getByRole('button', { name: /^Question 2/ }).click()
  await page.getByRole('spinbutton').fill('23')
  await page.getByRole('button', { name: 'Submit' }).first().click()
  const sheet = page.getByTestId('feedback-sheet')
  await expect(sheet).toContainText('Sanity check.')
  const calculation = sheet.getByText(/50 million × 40/)
  await expect(calculation).toHaveCount(1)
  await expect(calculation).toBeHidden()
  await sheet.getByText('Show the calculation').click()
  await expect(calculation).toBeVisible()
})
