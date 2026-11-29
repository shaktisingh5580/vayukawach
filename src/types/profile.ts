/**
 * Domain types for household composition, routine preferences, and location state.
 * Keeps onboarding, settings, and local storage contracts type-safe.
 */
import type {
  BUDGET_BANDS,
  COMMUTE_MODES,
  COOKING_FUELS,
  EXERCISE_FREQUENCIES,
  VENTILATION_QUALITIES,
  WORK_TIMINGS,
} from '../constants/profileOptions'

export type CommuteMode = (typeof COMMUTE_MODES)[number]

export type BudgetBand = (typeof BUDGET_BANDS)[number]

export type WorkTiming = (typeof WORK_TIMINGS)[number]

export type ExerciseFrequency = (typeof EXERCISE_FREQUENCIES)[number]

export type CookingFuel = (typeof COOKING_FUELS)[number]

export type VentilationQuality = (typeof VENTILATION_QUALITIES)[number]

export interface Profile {
  adults: number
  children: number
  elderly: number
  outdoorWorker: boolean
  respiratorySensitivity: boolean
  cardiovascularSensitivity: boolean
  commute: CommuteMode
  commuteDistanceKm: number
  workTiming: WorkTiming
  exerciseFrequency: ExerciseFrequency
  cookingFuel: CookingFuel
  ventilation: VentilationQuality
  hasPurifier: boolean
  roomAreaSqFt: number
  budget: BudgetBand
}

export interface Place {
  name: string
  admin1: string | null
  country: string | null
  latitude: number
  longitude: number
}

export interface LocationState {
  city: string
  latitude: number
  longitude: number
  label: 'search' | 'geolocation' | 'manual'
}
