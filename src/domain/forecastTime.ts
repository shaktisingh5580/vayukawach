import type { HourlyPoint } from '../types'

const HOUR_MS = 3_600_000

/** Provider wall-clock times without offsets are compared on a civil-time axis. */
function forecastTimestamp(time: string): number {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(time)) return NaN
  const explicitZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(time)
  return Date.parse(explicitZone ? time : time + 'Z')
}

export function hasConsecutiveHours(points: readonly HourlyPoint[]): boolean {
  if (points.some(point => !Number.isFinite(forecastTimestamp(point.time)))) return false
  for (let i = 1; i < points.length; i++) {
    if (forecastTimestamp(points[i].time) - forecastTimestamp(points[i - 1].time) !== HOUR_MS) return false
  }
  return true
}
