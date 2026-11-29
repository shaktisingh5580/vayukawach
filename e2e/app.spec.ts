import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { mockProviders } from './provider-fixtures'

const ROUTES = ['/', '/planner', '/air-quality', '/indoor', '/family', '/impact', '/advisor', '/settings']

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('vayu.onboarded.v1', 'true'))
  await mockProviders(page)
})

test.describe('VayuKawach E2E & WCAG accessibility', () => {
  for (const route of ROUTES) {
    test(`renders ${route} with data and zero critical or serious axe violations`, async ({ page }) => {
      await page.goto(route)
      await expect(page.locator('main')).toBeVisible()
      await expect(page.locator('.data-status')).toHaveText('Moderate')

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze()

      expect(results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
    })
  }
})

test('uses keyboard navigation to select a forecast horizon', async ({ page }) => {
  await page.goto('/air-quality')
  await expect(page.locator('.data-status')).toHaveText('Moderate')
  const chart = page.locator('[data-peak-chart]').first()
  await expect(chart).toBeVisible()
  const trigger = chart.getByRole('button', { name: 'Next 24h' })
  await trigger.click()
  const selected = chart.getByRole('option', { name: 'Next 24h' })
  await expect(selected).toBeFocused()
  await selected.press('Home')
  const first = chart.getByRole('option', { name: 'Next 12h' })
  await expect(first).toBeFocused()
  await first.press('Enter')
  await expect(chart.getByRole('button', { name: 'Next 12h' })).toBeFocused()
})

test('keeps deterministic actions available when the AI provider is unavailable', async ({ page }) => {
  await page.route('**/api/plan', route => route.fulfill({ json: {
    source: 'unavailable', greeting: null, sections: [], sources: [], reason: 'Fixture: Gemini unavailable',
  } }))
  await page.goto('/planner')
  await expect(page.locator('.data-status')).toHaveText('Moderate')
  await page.getByRole('button', { name: 'Generate brief' }).click()
  await expect(page.getByText('Fixture: Gemini unavailable')).toBeVisible()
  await expect(page.getByRole('heading', { name: /recommended actions/ })).toBeVisible()
})
