/**
 * Pure CADR room-sizing and indoor intervention comparison helpers.
 * Scales target air changes per hour when household vulnerabilities are present.
 */
import type { HourlyPoint } from '../types'

/** Exposure proxy in µg/m³·h. This is not inhaled dose and not medical risk. */
export function exposureProxy(pm25: number | null, hours: number): number | null {
  if (pm25 === null || !Number.isFinite(pm25) || pm25 < 0) return null
  if (!Number.isFinite(hours) || hours < 0) throw new Error('Hours must be a non-negative finite number')
  return Math.round(pm25 * hours * 10) / 10
}

export function sumExposureProxy(points: HourlyPoint[], startIndex: number, hours: number): number | null {
  if (!Number.isFinite(hours) || hours <= 0) throw new Error('Hours must be a positive finite number')
  const selected = points.slice(startIndex, startIndex + Math.ceil(hours))
  if (selected.length === 0) return null
  let total = 0
  for (const point of selected) {
    if (point.pm25 === null || !Number.isFinite(point.pm25)) return null
    total += point.pm25
  }
  return Math.round(total * 10) / 10
}

export interface CadrEstimate {
  volumeFt3: number
  volumeM3: number
  cadrM3hLow: number
  cadrM3hHigh: number
  achLow: number
  achHigh: number
}

export function estimateCadr(input: {
  areaSqFt: number
  ceilingFt?: number
  achLow?: number
  achHigh?: number
}): CadrEstimate {
  if (!Number.isFinite(input.areaSqFt) || input.areaSqFt < 0) {
    throw new Error('Room area must be a non-negative finite number')
  }
  if (input.areaSqFt === 0) throw new Error('Room area must be greater than zero')
  const ceilingFt = input.ceilingFt ?? 9
  if (!Number.isFinite(ceilingFt) || ceilingFt < 0) {
    throw new Error('Ceiling height must be a non-negative finite number')
  }
  const achLow = input.achLow ?? 4
  const achHigh = input.achHigh ?? 5
  if (achLow <= 0 || achHigh < achLow) throw new Error('ACH targets are invalid')

  const volumeFt3 = input.areaSqFt * ceilingFt
  const volumeM3 = volumeFt3 * 0.0283168466

  return {
    volumeFt3: Math.round(volumeFt3),
    volumeM3: Math.round(volumeM3 * 10) / 10,
    cadrM3hLow: Math.round(volumeM3 * achLow),
    cadrM3hHigh: Math.round(volumeM3 * achHigh),
    achLow,
    achHigh,
  }
}

export function budgetRank(budget: string): number {
  switch (budget) {
    case 'Free':
      return 0
    case 'Under ₹1,500':
      return 1
    case '₹1,500–₹12,000':
      return 2
    case 'Premium solutions':
      return 3
    default:
      return 0
  }
}
