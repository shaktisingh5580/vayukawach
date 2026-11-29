/** Guidance thresholds are deterministic; missing values are never clean air. */
export type PollutionState = 'unavailable' | 'low' | 'elevated' | 'severe' | 'very_high'

export function classifyPollution(aqi: number | null | undefined): PollutionState {
  if (aqi == null || !Number.isFinite(aqi) || aqi < 0) return 'unavailable'
  if (aqi > 300) return 'very_high'
  if (aqi > 200) return 'severe'
  if (aqi > 100) return 'elevated'
  return 'low'
}

/** Being the best forecast window does not make it a low-risk window. */
export function guidanceRisk(current: number | null, forecast: number | null): PollutionState {
  if (current === null || forecast === null) return 'unavailable'
  if (classifyPollution(current) === 'unavailable' || classifyPollution(forecast) === 'unavailable') return 'unavailable'
  return classifyPollution(Math.max(current, forecast))
}
