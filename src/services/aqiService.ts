/**
 * Client service fetching and caching Open-Meteo CAMS air quality and weather.
 * Uses 10-minute rounded-coordinate TTL caching to reduce redundant network calls.
 */
import { assessAqi } from '../utils/aqi'
import type { AirQualitySnapshot, LocationState, ModelSnapshot, WeatherNow } from '../types'
import {
  AIR_FIELDS,
  airResponseSchema,
  buildHourly,
  cleanMetric,
  describeWeather,
  startIndexFor,
  valuesFromCurrent,
  valuesFromHourly,
  weatherResponseSchema,
} from './aqiParser'
import { createCache, coordinateKey } from './cache'
import { fetchJson } from './http'
import { fetchOfficialAqi } from './officialService'

const PROVIDER = 'Open-Meteo Air Quality (CAMS model)'
const AVERAGING_NOTE =
  'CPCB-style sub-indices are computed from instantaneous CAMS model concentrations, not official 24-hour/8-hour averages or CPCB station observations.'

async function fetchWeather(latitude: number, longitude: number): Promise<WeatherNow | null> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto'
  try {
    const raw = await fetchJson(url, { timeoutMs: 8_000, retries: 1 })
    const parsed = weatherResponseSchema.safeParse(raw)
    if (!parsed.success) return null
    const current = parsed.data.current
    const temperature = current.temperature_2m
    if (temperature == null || !Number.isFinite(temperature)) return null
    const code = cleanMetric(current.weather_code)
    return {
      temperatureC: temperature,
      humidityPct: cleanMetric(current.relative_humidity_2m),
      windKmh: cleanMetric(current.wind_speed_10m),
      weatherCode: code,
      description: describeWeather(code),
      observedAt: current.time ?? null,
    }
  } catch {
    return null
  }
}

async function fetchModel(
  latitude: number,
  longitude: number,
): Promise<{ model: ModelSnapshot; weather: WeatherNow | null }> {
  const params = AIR_FIELDS.join(',')
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}` +
    `&current=${params}&hourly=${params}&forecast_days=2&timezone=auto`

  const [airResult, weather] = await Promise.all([
    fetchJson(url, { timeoutMs: 9_000, retries: 1 }),
    fetchWeather(latitude, longitude),
  ])

  const parsed = airResponseSchema.safeParse(airResult)
  if (!parsed.success) throw new Error('Air-quality provider returned an unexpected payload')

  const current = parsed.data.current
  const assessment = assessAqi(valuesFromCurrent(current), 'model')

  return {
    model: {
      assessment,
      hourly: buildHourly(parsed.data.hourly, current.time),
      provider: PROVIDER,
      model: 'CAMS global atmospheric composition forecast',
      fetchedAt: new Date().toISOString(),
      averagingNote: AVERAGING_NOTE,
    },
    weather,
  }
}

interface CachedAir {
  model: ModelSnapshot
  weather: WeatherNow | null
}

const AIR_CACHE_TTL_MS = 10 * 60 * 1000
const airCache = createCache<CachedAir>()

/** Test-only: reset model responses so provider cases stay independent. */
export function clearAirQualityCache(): void {
  airCache.clear()
}

export async function fetchAirQuality(
  location: LocationState,
  options: { force?: boolean } = {},
): Promise<AirQualitySnapshot> {
  const key = `air:${coordinateKey(location.latitude, location.longitude)}`
  const cached = options.force ? null : airCache.get(key)
  let cachedAir = cached?.value ?? null
  let fetchedAt = cached ? new Date(cached.fetchedAt).toISOString() : null

  if (!cachedAir) {
    cachedAir = await fetchModel(location.latitude, location.longitude)
    const entry = airCache.set(key, cachedAir, AIR_CACHE_TTL_MS)
    fetchedAt = new Date(entry.fetchedAt).toISOString()
  }

  const official = await fetchOfficialAqi(location.city)
  return {
    model: { ...cachedAir.model, fetchedAt: fetchedAt ?? cachedAir.model.fetchedAt },
    official,
    weather: cachedAir.weather,
    fetchedAt: fetchedAt ?? new Date().toISOString(),
  }
}

export { startIndexFor, buildHourly, valuesFromCurrent, valuesFromHourly }
