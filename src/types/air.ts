/**
 * Domain types for pollutants, CPCB assessments, official stations, and weather.
 * Enforces strict type separation between model estimates and official data.
 */
export type PollutantKey = 'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3' | 'nh3'

export type AqiCategory = 'Good' | 'Satisfactory' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe'

export type DataSourceKind = 'model' | 'official'

export interface PollutantResult {
  key: PollutantKey
  label: string
  unit: string
  averagingPeriod: string
  value: number | null
  subIndex: number | null
  category: AqiCategory | null
  beyondScale: boolean
  source: DataSourceKind
}

export type AqiStatus = 'ok' | 'insufficient-coverage'

export interface AqiAssessment {
  aqi: number | null
  category: AqiCategory | null
  status: AqiStatus
  reason: string | null
  validPollutants: number
  requiredPollutants: number
  hasParticulate: boolean
  pollutants: PollutantResult[]
  beyondScale: boolean
}

export interface HourlyPoint {
  time: string
  label: string
  pm25: number | null
  aqi: number | null
  category: AqiCategory | null
}

export interface WeatherNow {
  temperatureC: number
  /** Null when the provider omits the field; never substituted with zero. */
  humidityPct: number | null
  /** Null when the provider omits the field; never substituted with zero. */
  windKmh: number | null
  weatherCode: number | null
  description: string
  observedAt: string | null
}

export interface PollutantValues {
  pm25: number | null
  pm10: number | null
  no2: number | null
  so2: number | null
  co: number | null
  o3: number | null
  nh3: number | null
}

export interface ModelSnapshot {
  assessment: AqiAssessment
  hourly: HourlyPoint[]
  provider: string
  model: string
  fetchedAt: string
  averagingNote: string
}

export interface OfficialPollutant {
  /** Canonical key: PM25, PM10, NO2, SO2, CO, O3, NH3. */
  id: string
  label: string
  value: number
  min: number | null
  max: number | null
  unit: string
}

export interface OfficialSnapshot {
  available: boolean
  aqi: number | null
  category: AqiCategory | null
  station: string | null
  distanceKm: number | null
  observedAt: string | null
  provider: string
  reason: string | null
  pollutants: OfficialPollutant[]
}

export interface AirQualitySnapshot {
  model: ModelSnapshot
  official: OfficialSnapshot
  weather: WeatherNow | null
  fetchedAt: string
}

export interface AirQualityResult {
  data: AirQualitySnapshot | null
  loading: boolean
  refreshing: boolean
  error: string | null
  isStale: boolean
  lastUpdated: string | null
  refresh: () => void
}
