import type { Page } from '@playwright/test'

/** Deliberately synthetic test-only data. No external service or key is needed. */
export async function mockProviders(page: Page) {
  const time = Array.from({ length: 24 }, (_, hour) => `2026-11-29T${String(hour).padStart(2, '0')}:00`)
  const constant = (value: number) => time.map(() => value)
  const current = {
    time: time[0], pm2_5: 90, pm10: 110, nitrogen_dioxide: 40, sulphur_dioxide: 20,
    carbon_monoxide: 700, ozone: 30, ammonia: 50,
  }
  await page.route('https://air-quality-api.open-meteo.com/**', route => route.fulfill({
    json: {
      current,
      hourly: {
        time, pm2_5: time.map((_, i) => 60 + (i % 12) * 3), pm10: constant(110),
        nitrogen_dioxide: constant(40), sulphur_dioxide: constant(20),
        carbon_monoxide: constant(700), ozone: constant(30), ammonia: constant(50),
      },
    },
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({
    json: { current: { time: time[0], temperature_2m: -2, relative_humidity_2m: 55, wind_speed_10m: 9, weather_code: 45 } },
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.route('**/api/aqi?*', route => route.fulfill({ json: { available: false, reason: 'Fixture: official observation unavailable' } }))
}
