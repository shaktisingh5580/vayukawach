import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/planner', '/air-quality', '/indoor', '/family', '/impact', '/advisor', '/settings']

test.describe('VayuKawach E2E & WCAG accessibility', () => {
  for (const route of ROUTES) {
    test(`renders ${route} with zero critical or serious axe violations`, async ({ page }) => {
      await page.addInitScript(() => {
        window.localStorage.setItem('vayu.onboarded.v1', 'true')
      })
      await page.goto(route)
      await expect(page.locator('main')).toBeVisible()

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze()

      const blocking = results.violations.filter(
        v => v.impact === 'critical' || v.impact === 'serious',
      )
      expect(blocking).toEqual([])
    })
  }
})
