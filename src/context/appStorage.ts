/**
 * Schema-validated localStorage persistence helpers for vayu.*.v1 keys.
 * Safely parses stored household state and resets corrupted entries to defaults.
 */
import { assessAqi } from '../utils/aqi'
import { POPULAR_CITIES } from '../constants/aqi'
import { locationSchema } from '../utils/profile'
import type { LocationState } from '../types'

export const STORAGE_KEYS = {
  profile: 'vayu.profile.v1',
  location: 'vayu.location.v1',
  checklist: 'vayu.checklist.v1',
  onboarded: 'vayu.onboarded.v1',
} as const

export const EMPTY_ASSESSMENT = assessAqi({
  pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null, nh3: null,
})

export const DEFAULT_LOCATION: LocationState = {
  city: POPULAR_CITIES[0]?.city ?? 'New Delhi',
  latitude: POPULAR_CITIES[0]?.latitude ?? 28.6139,
  longitude: POPULAR_CITIES[0]?.longitude ?? 77.209,
  label: 'search',
}

export function readLocation(raw: string | null): LocationState {
  if (!raw) return DEFAULT_LOCATION
  try {
    const parsed = locationSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : DEFAULT_LOCATION
  } catch {
    return DEFAULT_LOCATION
  }
}

export function readChecklist(raw: string | null): Record<string, string[]> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: Record<string, string[]> = {}
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
        result[key] = value
      }
    }
    return result
  } catch {
    return {}
  }
}
