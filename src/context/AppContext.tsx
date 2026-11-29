/* eslint-disable react/only-export-components */
import { createContext, useCallback, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { localDateKey } from '../utils/date'
import { DEFAULT_PROFILE } from '../constants/aqi'
import { parseStoredProfile, quantizeCoordinate } from '../utils/profile'
import type { AirQualityResult, LocationState, PlannerResult, Profile } from '../types'
import { buildPlanner } from '../services/recommendationService'
import { useLocalStorageState, useBooleanLocalStorage } from '../hooks/useLocalStorage'
import { useAirQuality } from '../hooks/useAirQuality'
import {
  DEFAULT_LOCATION,
  EMPTY_ASSESSMENT,
  readChecklist,
  readLocation,
  STORAGE_KEYS,
} from './appStorage'

export { STORAGE_KEYS }

interface AppContextValue {
  profile: Profile
  updateProfile: (profile: Profile) => void
  resetProfile: () => void
  location: LocationState
  setLocation: (location: LocationState) => void
  air: AirQualityResult
  refresh: () => void
  planner: PlannerResult
  checklist: string[]
  toggleChecklistItem: (id: string) => void
  resetChecklist: () => void
  onboarded: boolean
  setOnboarded: (value: boolean) => void
  resetAllData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useLocalStorageState<Profile>(STORAGE_KEYS.profile, raw =>
    parseStoredProfile(raw) ?? DEFAULT_PROFILE,
  )
  const [location, setLocationState] = useLocalStorageState<LocationState>(
    STORAGE_KEYS.location,
    readLocation,
  )
  const [checklists, setChecklists] = useLocalStorageState<Record<string, string[]>>(
    STORAGE_KEYS.checklist,
    readChecklist,
  )
  const [onboarded, setOnboarded] = useBooleanLocalStorage(STORAGE_KEYS.onboarded, false)
  const air = useAirQuality(location)
  const today = localDateKey()

  const setLocation = useCallback(
    (next: LocationState) => {
      setLocationState({
        ...next,
        city: next.city.trim().slice(0, 120),
        latitude: quantizeCoordinate(next.latitude),
        longitude: quantizeCoordinate(next.longitude),
      })
    },
    [setLocationState],
  )

  const planner = useMemo(
    () =>
      buildPlanner({
        assessment: air.isStale ? EMPTY_ASSESSMENT : air.data?.model.assessment ?? EMPTY_ASSESSMENT,
        hourly: air.isStale ? [] : air.data?.model.hourly ?? [],
        profile,
      }),
    [air.data, air.isStale, profile],
  )

  const checklist = useMemo(() => checklists[today] ?? [], [checklists, today])

  const toggleChecklistItem = useCallback(
    (id: string) => {
      setChecklists(previous => {
        const current = previous[today] ?? []
        return {
          ...previous,
          [today]: current.includes(id) ? current.filter(item => item !== id) : [...current, id],
        }
      })
    },
    [setChecklists, today],
  )

  const resetChecklist = useCallback(() => {
    setChecklists(previous => ({ ...previous, [today]: [] }))
  }, [setChecklists, today])

  const resetProfile = useCallback(() => {
    setProfile(DEFAULT_PROFILE)
    setOnboarded(false)
  }, [setProfile, setOnboarded])

  const resetAllData = useCallback(() => {
    try {
      Object.values(STORAGE_KEYS).forEach(key => window.localStorage.removeItem(key))
    } catch {
      // Ignore storage failures.
    }
    setProfile(DEFAULT_PROFILE)
    setLocationState(DEFAULT_LOCATION)
    setChecklists({})
    setOnboarded(false)
  }, [setProfile, setLocationState, setChecklists, setOnboarded])

  const value = useMemo<AppContextValue>(
    () => ({
      profile,
      updateProfile: setProfile,
      resetProfile,
      location,
      setLocation,
      air,
      refresh: air.refresh,
      planner,
      checklist,
      toggleChecklistItem,
      resetChecklist,
      onboarded,
      setOnboarded,
      resetAllData,
    }),
    [
      profile,
      setProfile,
      resetProfile,
      location,
      setLocation,
      air,
      planner,
      checklist,
      toggleChecklistItem,
      resetChecklist,
      onboarded,
      setOnboarded,
      resetAllData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
