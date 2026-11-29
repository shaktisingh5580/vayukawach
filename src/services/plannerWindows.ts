/**
 * Sliding 2-hour forecast window analyzer over hourly model AQI series.
 * Identifies cleaner and higher-pollution windows without hardcoded time assumptions.
 */
import type { AqiAssessment, HourlyPoint, PollutionWindow, Profile } from '../types'
import { dominantPollutant } from '../utils/aqi'
import { hasConsecutiveHours } from '../domain/forecastTime'

function addHours(label: string, hours: number): string {
  const match = /^(\d{2}):(\d{2})$/.exec(label)
  if (!match) return label
  const hour = Number(match[1])
  const minute = match[2] ?? '00'
  return `${String((hour + hours) % 24).padStart(2, '0')}:${minute}`
}

function hasConsecutiveLabels(points: readonly HourlyPoint[]): boolean {
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    if (!previous || !current || addHours(previous.label, 1) !== current.label) return false
  }
  return true
}

export function findBestWorstWindows(hourly: HourlyPoint[], windowHours = 2): {
  best: PollutionWindow | null
  worst: PollutionWindow | null
} {
  if (!Number.isInteger(windowHours) || windowHours < 1) throw new Error('Window length must be a positive integer')
  const candidates: PollutionWindow[] = []

  for (let index = 0; index + windowHours <= hourly.length; index += 1) {
    const slice = hourly.slice(index, index + windowHours)
    if (!hasConsecutiveHours(slice) || !hasConsecutiveLabels(slice)) continue
    const aqiValues = slice
      .map(point => point.aqi)
      .filter((value): value is number => value !== null && Number.isFinite(value) && value >= 0 && value <= 500)
    if (aqiValues.length !== slice.length) continue
    const pm25Values = slice.map(point => point.pm25).filter((value): value is number => value !== null && Number.isFinite(value) && value >= 0)
    const first = slice[0]
    const last = slice[slice.length - 1]
    if (!first || !last) continue
    const averageAqi = aqiValues.reduce((sum, value) => sum + value, 0) / aqiValues.length
    candidates.push({
      start: first.label,
      end: addHours(last.label, 1),
      averageAqi: Math.round(averageAqi),
      peakAqi: Math.max(...aqiValues),
      averagePm25:
        pm25Values.length === 0
          ? null
          : Math.round((pm25Values.reduce((sum, value) => sum + value, 0) / pm25Values.length) * 10) / 10,
    })
  }

  if (candidates.length === 0) return { best: null, worst: null }
  const sorted = [...candidates].sort((a, b) => (a.averageAqi ?? 0) - (b.averageAqi ?? 0))
  return { best: sorted[0] ?? null, worst: sorted[sorted.length - 1] ?? null }
}

export function describeContext(
  assessment: AqiAssessment,
  best: PollutionWindow | null,
  worst: PollutionWindow | null,
): string {
  if (assessment.aqi === null || assessment.category === null) {
    return 'Model AQI is unavailable because pollutant coverage is insufficient. No AQI number is shown or inferred.'
  }
  const dominant = dominantPollutant(assessment)
  const dominantText = dominant ? `${dominant.label} is the dominant sub-index` : 'Sub-index detail is unavailable'
  const windowText =
    best === null
      ? 'No reliable hourly comparison window is available'
      : `Relatively cleaner window: ${best.start}–${best.end} (estimated AQI ${best.averageAqi ?? 'unavailable'})`
  const worstText =
    worst === null
      ? ''
      : `; higher-pollution window: ${worst.start}–${worst.end} (estimated AQI ${worst.averageAqi ?? 'unavailable'})`
  return `Estimated CPCB-style model AQI ${assessment.aqi} (${assessment.category}). ${dominantText}. ${windowText}${worstText}.`
}

export function beneficiariesFor(profile: Profile, exclude: readonly string[] = []): string[] {
  const household = ['Everyone in the household']
  if (profile.children > 0) household.push('Children')
  if (profile.elderly > 0) household.push('Older adults')
  if (profile.outdoorWorker) household.push('Outdoor worker')
  if (profile.respiratorySensitivity || profile.cardiovascularSensitivity) household.push('Sensitive adults')
  return household.filter(item => !exclude.includes(item))
}
