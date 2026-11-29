/**
 * Shared dual PeakChart section with optional accessible hourly data table.
 * Ensures every chart visualization has a keyboard- and screen-reader-friendly table.
 */
import { useState } from 'react'
import type { HourlyPoint } from '../types'
import { PeakChart } from './ui/peak-chart'
import { hasConsecutiveHours } from '../domain/forecastTime'

const HORIZONS = ['Next 12h', 'Next 24h'] as const
type Horizon = (typeof HORIZONS)[number]

function extractMetricSeries(
  points: readonly HourlyPoint[],
  key: 'aqi' | 'pm25',
  horizon: Horizon,
): { data: number[]; labels: string[]; peak: number | null; trend: 'up' | 'down' | 'none' } {
  const sliced = horizon === 'Next 12h' ? points.slice(0, 12) : points
  const valid = sliced.filter(
    (p): p is HourlyPoint & Record<typeof key, number> => p[key] !== null && Number.isFinite(p[key]) && p[key] >= 0,
  )
  if (valid.length < 2 || valid.length !== sliced.length || !hasConsecutiveHours(sliced)) return { data: [], labels: [], peak: null, trend: 'none' }
  const data = valid.map(p => p[key])
  const labels = valid.map(p => p.label)
  const peak = Math.max(...data)
  let trend: 'up' | 'down' | 'none' = 'none'
  if (data[data.length - 1] > data[0]) trend = 'up'
  else if (data[data.length - 1] < data[0]) trend = 'down'
  return { data, labels, peak, trend }
}

interface HourlyPeakChartsProps {
  hourly: readonly HourlyPoint[]
  eyebrow?: string
  heading?: string
  showTable?: boolean
}

export function HourlyPeakCharts({
  hourly,
  eyebrow = '24-HOUR MODEL FORECAST',
  heading = 'Pollution and estimated AQI trend',
  showTable = false,
}: HourlyPeakChartsProps) {
  const [aqiHorizon, setAqiHorizon] = useState<Horizon>('Next 24h')
  const [pmHorizon, setPmHorizon] = useState<Horizon>('Next 24h')

  const aqiSeries = extractMetricSeries(hourly, 'aqi', aqiHorizon)
  const pmSeries = extractMetricSeries(hourly, 'pm25', pmHorizon)

  return (
    <section className="chart-card" aria-labelledby="chart-heading">
      <div className="card-heading">
        <div>
          <small>{eyebrow}</small>
          <h2 id="chart-heading">{heading}</h2>
        </div>
      </div>
      {hourly.length > 0 ? (
        <>
          <div className="peak-charts-grid">
            {aqiSeries.peak !== null ? (
              <PeakChart
                width={340}
                accent="#e0965e"
                data={aqiSeries.data}
                labels={aqiSeries.labels}
                value={aqiSeries.peak}
                valueSuffix=""
                decimals={0}
                title="Peak estimated AQI"
                caption={`Model CPCB-style peak (${aqiHorizon.toLowerCase()})`}
                updatedText="Open-Meteo CAMS"
                trend={aqiSeries.trend}
                periods={[...HORIZONS]}
                period={aqiHorizon}
                onPeriodChange={p => setAqiHorizon(p as Horizon)}
                formatValue={v => `AQI ${Math.round(v)}`}
              />
            ) : (
              <p className="empty-copy">Estimated AQI hourly trend is unavailable for this window.</p>
            )}

            {pmSeries.peak !== null ? (
              <PeakChart
                width={340}
                accent="#2ec99a"
                data={pmSeries.data}
                labels={pmSeries.labels}
                value={pmSeries.peak}
                valueSuffix=" µg"
                decimals={1}
                title="Peak PM2.5 (µg/m³)"
                caption={`Model concentration peak (${pmHorizon.toLowerCase()})`}
                updatedText="Open-Meteo CAMS"
                trend={pmSeries.trend}
                periods={[...HORIZONS]}
                period={pmHorizon}
                onPeriodChange={p => setPmHorizon(p as Horizon)}
                formatValue={v => `${v.toFixed(1)} µg/m³`}
              />
            ) : (
              <p className="empty-copy">PM2.5 hourly trend is unavailable for this window.</p>
            )}
          </div>
          {(showTable || aqiSeries.peak === null || pmSeries.peak === null) && (
            <details className="data-table">
              <summary>View the hourly data as a table</summary>
              <table>
                <caption>Next 24 hours of model PM2.5 and estimated CPCB-style AQI</caption>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">PM2.5 (µg/m³)</th>
                    <th scope="col">Estimated AQI</th>
                  </tr>
                </thead>
                <tbody>
                  {hourly.map(point => (
                    <tr key={point.label}>
                      <th scope="row">{point.label}</th>
                      <td>{point.pm25 ?? 'Unavailable'}</td>
                      <td>{point.aqi ?? 'Unavailable'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </>
      ) : (
        <p className="empty-copy">No hourly forecast is available from the provider.</p>
      )}
    </section>
  )
}
