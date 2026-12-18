import { expect, test, type Page } from '@playwright/test'
import { seed } from './helpers'

type T = { id: number; slug: string; region: string; order: number; title: string; kind: string }
async function areas(page: Page) {
  const topics = (await (await page.request.get('/src/content/generated/topics.json')).json()) as T[]
  const by = new Map<string, T[]>()
  // Fundamentals by region, not by id: System Design extras (501-508) also sit above 200
  for (const t of topics.filter((x) => x.region in SECTION_OF)) by.set(t.region, [...(by.get(t.region) ?? []), t].sort((a, b) => a.order - b.order))
  return by
}

async function openSwitcher(page: Page) {
  await page.locator('[data-testid^="section-switcher-"]:visible').first().click()
  await expect(page.getByTestId('section-switcher-menu')).toBeVisible()
}

const SECTION_OF: Record<string, string> = { 'f1-frontend': 'frontend', 'f2-backend': 'backend', 'f3-networking': 'networking', 'f4-databases': 'databases', 'f5-os': 'os-concurrency', 'f6-security': 'security', 'f7-cloud': 'cloud-devops' }

test('sections: overview rings, a map per section, and System Design unchanged', async ({ page }) => {
  await seed(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Choose a section', level: 2 })).toBeVisible()
  await expect(page.getByTestId('ring-system-design')).toHaveAttribute('data-done', '0')
  // the overview has no tab row; the logo switcher marks "All sections" as current, not a section
  await expect(page.getByTestId('section-picker')).toHaveCount(0)
  await openSwitcher(page)
  await expect(page.getByTestId('switcher-item-all')).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('[data-testid^="switcher-item-"][aria-current]')).toHaveCount(1)
  await page.keyboard.press('Escape')
  const by = await areas(page)
  for (const [region] of by) {
    const sec = SECTION_OF[region]!
    await expect(page.getByTestId(`section-card-${sec}`)).toBeVisible()
    await page.goto(`/s/${sec}`)
    await expect(page.getByTestId('section-picker')).toHaveCount(0)
    await openSwitcher(page)
    await expect(page.getByTestId(`switcher-item-${sec}`)).toHaveAttribute('aria-current', 'page')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId(`area-${region}`)).toBeVisible()
    await expect(page.locator('.path-node').first()).toHaveAttribute('data-status', 'available')
    await expect(page.locator('.path-node').nth(1)).toHaveAttribute('data-status', 'available')
    await page.goto('/')
  }
  await page.getByTestId('section-card-system-design').click()
  await expect(page).toHaveURL(/\/s\/system-design$/)
  await expect(page.getByTestId('unit-1')).toBeVisible()
  await expect(page.getByTestId('boss-sidebar')).toBeVisible()
})

test('sections: legacy ?track=fundamentals links land on a section, unknown sections 404', async ({ page }) => {
  await seed(page)
  await page.goto('/?track=fundamentals')
  await expect(page).toHaveURL(/\/s\/frontend$/)
  await page.goto('/s/not-a-section')
  await expect(page.getByText(/not found|no such/i).first()).toBeVisible()
})

test('sections: Review and Cheat Sheet follow the logo switcher, with no chip row', async ({ page }) => {
  await seed(page)
  // Without ?s, both pages follow the last section visited
  await page.goto('/s/backend')
  await expect(page.getByTestId('area-f2-backend')).toBeVisible()
  await page.goto('/revision')
  await expect(page.getByRole('heading', { name: 'Backend Quest review', level: 1 })).toBeVisible()
  await expect(page.locator('[data-testid^="section-tab-"]')).toHaveCount(0)
  await page.goto('/cheat-sheet')
  await expect(page.getByRole('heading', { name: 'Backend Quest cheat sheet', level: 1 })).toBeVisible()
  await expect(page.locator('[data-testid^="section-tab-"]')).toHaveCount(0)

  // Switching on Review stays on Review for the new section
  await page.goto('/revision?s=networking')
  await expect(page.getByRole('heading', { name: 'Networking Quest review', level: 1 })).toBeVisible()
  await openSwitcher(page)
  await expect(page.getByTestId('switcher-item-networking')).toHaveAttribute('aria-current', 'page')
  await page.getByTestId('switcher-item-databases').click()
  await expect(page).toHaveURL(/\/revision\?s=databases$/)
  await expect(page.getByRole('heading', { name: 'Databases Quest review', level: 1 })).toBeVisible()
  await openSwitcher(page)
  await page.getByTestId('switcher-item-all').click()
  await expect(page).toHaveURL(/\/revision\?s=all$/)
  await expect(page.getByRole('heading', { name: 'Review: all sections', level: 1 })).toBeVisible()

  // Switching on the Cheat Sheet stays on the Cheat Sheet
  await page.goto('/cheat-sheet?s=databases')
  await expect(page.getByTestId('cheat-databases')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Databases Quest cheat sheet', level: 1 })).toBeVisible()
  await openSwitcher(page)
  await page.getByTestId('switcher-item-system-design').click()
  await expect(page).toHaveURL(/\/cheat-sheet\?s=system-design$/)
  await expect(page.getByRole('heading', { name: 'System Design Quest cheat sheet', level: 1 })).toBeVisible()
})

test('every Fundamentals area: first topic has cards, Go deeper, and a Try it, and its quiz loads', async ({ page }) => {
  await seed(page)
  const by = await areas(page)
  expect(by.size).toBeGreaterThan(0)
  for (const [, list] of by) {
    const t = list[0]!
    await page.goto(`/topic/${t.slug}`)
    await expect(page.getByText(/^(?:Fundamentals · |Chapter \d+ · Lesson )/).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Go deeper', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Go to card 1', exact: true }).waitFor()
    const n = await page.getByRole('button', { name: /^Go to card/ }).count()
    await page.getByRole('button', { name: `Go to card ${n}`, exact: true }).click()
    await expect(page.getByTestId('interactive'), t.slug).toBeVisible()
    await page.goto(`/quiz/${t.slug}`)
    await expect(page.getByRole('button', { name: /^Question 1/ }), t.slug).toBeVisible()
  }
})

test('any Fundamentals topic is open from the start, and its quiz is one tap from the map', async ({ page }) => {
  await seed(page)
  const by = await areas(page)
  const [, list] = [...by][0]!
  await page.goto(`/s/${SECTION_OF[[...by][0]![0]]}`)
  await page.getByTestId(`station-${list[1]!.id}`).click()
  const dialog = page.getByRole('dialog', { name: list[1]!.title })
  await expect(dialog).not.toContainText('Clear ')
  await dialog.getByTestId('quiz-topic').click()
  await expect(page).toHaveURL(new RegExp(`/quiz/${list[1]!.slug}$`))
  await expect(page.getByRole('button', { name: /^Question 1/ })).toBeVisible()
  const last = list.at(-1)!
  await page.goto(`/topic/${last.slug}`)
  await expect(page.getByTestId('topic-title')).toHaveText(last.title)
  await expect(page.getByText(/^Locked/)).toHaveCount(0)
})

test('Networking: the subnet slider reports whether a prefix fits 500 hosts', async ({ page }) => {
  await seed(page, { extra: { unlockedTopicIds: [1, 241, 242, 243] } })
  await page.goto('/topic/subnets-and-cidr')
  await page.getByRole('button', { name: 'Go to card 1', exact: true }).waitFor()
  const n = await page.getByRole('button', { name: /^Go to card/ }).count()
  await page.getByRole('button', { name: `Go to card ${n}`, exact: true }).click()
  const box = page.getByTestId('interactive')
  await box.getByRole('slider').fill('24')
  await expect(page.getByTestId('interactive-verdict')).toHaveAttribute('data-ok', 'false')
  await box.getByRole('slider').fill('23')
  await expect(page.getByTestId('interactive-verdict')).toHaveAttribute('data-ok', 'true')
  await expect(box).toContainText('510')
})

test('Databases: the pool slider shows requests queueing once queries slow down', async ({ page }) => {
  await seed(page, { extra: { unlockedTopicIds: [1, 261, 274] } })
  await page.goto('/topic/connection-pooling')
  await page.getByRole('button', { name: 'Go to card 1', exact: true }).waitFor()
  const n = await page.getByRole('button', { name: /^Go to card/ }).count()
  await page.getByRole('button', { name: `Go to card ${n}`, exact: true }).click()
  const box = page.getByTestId('interactive')
  await expect(page.getByTestId('interactive-verdict')).toHaveAttribute('data-ok', 'true')
  await box.getByRole('slider').fill('60')
  await expect(page.getByTestId('interactive-verdict')).toHaveAttribute('data-ok', 'false')
})
