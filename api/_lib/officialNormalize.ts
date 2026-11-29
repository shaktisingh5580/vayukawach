/**
 * Normalizes data.gov.in CPCB station records into structured pollutant readings.
 * Preserves published values as-is without inventing missing AQI scores.
 */
export interface OfficialPollutant {
  /** Canonical key: PM25, PM10, NO2, SO2, CO, O3, NH3. */
  id: string
  label: string
  value: number
  min: number | null
  max: number | null
  unit: string
}

export interface OfficialResult {
  available: boolean
  aqi: number | null
  station: string | null
  distanceKm: number | null
  observedAt: string | null
  provider: string
  reason: string | null
  pollutants: OfficialPollutant[]
}

const POLLUTANT_META: Record<string, { label: string; unit: string; rank: number }> = {
  PM25: { label: 'PM2.5', unit: 'µg/m³', rank: 0 },
  PM10: { label: 'PM10', unit: 'µg/m³', rank: 1 },
  NO2: { label: 'NO₂', unit: 'µg/m³', rank: 2 },
  SO2: { label: 'SO₂', unit: 'µg/m³', rank: 3 },
  CO: { label: 'CO', unit: 'as published', rank: 4 },
  O3: { label: 'O₃', unit: 'µg/m³', rank: 5 },
  NH3: { label: 'NH₃', unit: 'µg/m³', rank: 6 },
}

const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '')

function pick(record: Record<string, unknown>, candidates: string[]): unknown {
  const wanted = new Set(candidates.map(normalizeKey))
  for (const [key, value] of Object.entries(record)) {
    if (wanted.has(normalizeKey(key)) && value !== null && value !== undefined && value !== '') return value
  }
  return null
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/,/g, '').trim())
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 200)
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

function pollutantKey(raw: unknown): string | null {
  const text = asText(raw)
  if (!text) return null
  const key = text.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (key === 'PM25' || key === 'PM2P5') return 'PM25'
  if (key === 'PM10' || key === 'NO2' || key === 'SO2' || key === 'CO' || key === 'NH3') return key
  if (key === 'O3' || key === 'OZONE') return 'O3'
  return null
}

function boundedNumber(value: unknown): number | null {
  const parsed = asNumber(value)
  return parsed === null || parsed < 0 || parsed > 100_000 ? null : parsed
}

function collectStations(records: Record<string, unknown>[]) {
  const groups = new Map<string, { station: string; observedAt: string | null; values: Map<string, OfficialPollutant> }>()

  for (const record of records) {
    const key = pollutantKey(pick(record, ['pollutantid', 'pollutant', 'pollutantname']))
    const value = key ? boundedNumber(pick(record, ['avgvalue', 'pollutantavg', 'avg', 'value', 'pollutantvalue'])) : null
    if (!key || value === null) continue

    const station = asText(pick(record, ['station', 'stationname', 'sitename', 'location'])) ?? 'Unnamed station'
    const observedAt = asText(pick(record, ['lastupdate', 'updatedat', 'timestamp', 'date']))
    const group = groups.get(station) ?? { station, observedAt: null, values: new Map() }
    group.observedAt = group.observedAt ?? observedAt

    if (!group.values.has(key)) {
      const meta = POLLUTANT_META[key]
      if (meta) {
        group.values.set(key, {
          id: key,
          label: meta.label,
          value,
          min: boundedNumber(pick(record, ['minvalue', 'pollutantmin'])),
          max: boundedNumber(pick(record, ['maxvalue', 'pollutantmax'])),
          unit: meta.unit,
        })
      }
    }
    groups.set(station, group)
  }

  return [...groups.values()]
    .map(group => ({
      station: group.station,
      observedAt: group.observedAt,
      pollutants: [...group.values.values()].sort(
        (a, b) => (POLLUTANT_META[a.id]?.rank ?? 99) - (POLLUTANT_META[b.id]?.rank ?? 99),
      ),
    }))
    .filter(group => group.pollutants.length > 0)
}

export function unavailableOfficial(reason: string): OfficialResult {
  return {
    available: false,
    aqi: null,
    station: null,
    distanceKm: null,
    observedAt: null,
    provider: 'data.gov.in CPCB-linked resource',
    reason,
    pollutants: [],
  }
}

export function normalizeOfficialRecords(records: Record<string, unknown>[], city: string): OfficialResult {
  if (records.length === 0) return unavailableOfficial(`No official records were returned for ${city}.`)

  const normalizedCity = city.toLowerCase()
  const matching = records.filter(record => {
    const value = asText(pick(record, ['city', 'cityname', 'location', 'state', 'station', 'stationname']))
    return value === null || value.toLowerCase().includes(normalizedCity)
  })
  const candidates = matching.length > 0 ? matching : records

  for (const record of candidates) {
    const aqiValue = asNumber(pick(record, ['aqi', 'airqualityindex', 'overallaqi', 'aqivalue', 'aqi_value']))
    if (aqiValue === null) continue
    const aqi = Math.round(aqiValue)
    if (aqi < 0 || aqi > 500) continue
    const rawDistance = asNumber(pick(record, ['distance', 'distancekm', 'distancefromstation', 'stationdistance']))
    return {
      available: true,
      aqi,
      station: asText(pick(record, ['station', 'stationname', 'monitoringstation', 'sitename', 'location'])),
      distanceKm: rawDistance !== null && rawDistance >= 0 && rawDistance <= 500 ? Math.round(rawDistance * 10) / 10 : null,
      observedAt: asText(pick(record, ['lastupdate', 'date', 'timestamp', 'updatedat', 'observationtime', 'samplingdate'])),
      provider: 'data.gov.in CPCB-linked resource (official observation)',
      reason: null,
      pollutants: [],
    }
  }

  const stations = collectStations(candidates)
  const best = [...stations].sort((a, b) => {
    const aMatch = a.station.toLowerCase().includes(normalizedCity) ? 1 : 0
    const bMatch = b.station.toLowerCase().includes(normalizedCity) ? 1 : 0
    return bMatch - aMatch || b.pollutants.length - a.pollutants.length
  })[0]

  if (best) {
    return {
      available: true,
      aqi: null,
      station: best.station,
      distanceKm: null,
      observedAt: best.observedAt,
      provider: 'data.gov.in CPCB CAAQMS station data (official observation)',
      reason: null,
      pollutants: best.pollutants,
    }
  }

  return unavailableOfficial('The configured resource responded, but no record contained a usable AQI or pollutant value.')
}
