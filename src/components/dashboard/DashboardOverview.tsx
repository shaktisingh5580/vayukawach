/**
 * Overview summary cards for model AQI, weather conditions, and forecast windows.
 * Surfaces key household metrics before the user drills into detailed views.
 */
import { Link } from 'react-router-dom'
import { ArrowRight, CloudSun, Sun, TrendingDown } from 'lucide-react'
import { AqiBadge } from '../AqiBadge'
import { AqiGauge } from '../AqiGauge'
import type { AqiAssessment, PollutionWindow, WeatherNow } from '../../types'
import { dominantPollutant, formatPollutantValue } from '../../utils/aqi'

interface DashboardOverviewProps {
  city: string
  assessment: AqiAssessment | undefined
  weather: WeatherNow | null | undefined
  bestWindow: PollutionWindow | null
}

export function DashboardOverview({ city, assessment, weather, bestWindow }: DashboardOverviewProps) {
  const dominant = assessment ? dominantPollutant(assessment) : null

  return (
    <div className="overview-grid">
      <section className="aqi-card" aria-labelledby="dashboard-aqi">
        <div className="card-heading">
          <div>
            <small>ESTIMATED CPCB-STYLE MODEL AQI</small>
            <h2 id="dashboard-aqi">{city}</h2>
          </div>
          <AqiBadge aqi={assessment?.aqi ?? null} category={assessment?.category ?? null} />
        </div>

        <div className="aqi-main">
          <div>
            <strong>{assessment?.aqi ?? '—'}</strong>
            <span>{assessment?.aqi === null || assessment?.aqi === undefined ? 'No overall index' : 'Estimated index'}</span>
          </div>
          <AqiGauge aqi={assessment?.aqi ?? null} />
        </div>

        <div className="pollutant-row">
          {(['pm25', 'pm10', 'no2'] as const).map(key => {
            const item = assessment?.pollutants.find(pollutant => pollutant.key === key)
            return (
              <div key={key}>
                <small>{item?.label ?? key.toUpperCase()}</small>
                <strong>{formatPollutantValue(item?.value ?? null, key)}</strong>
                <span>{item?.unit ?? 'µg/m³'}</span>
              </div>
            )
          })}
        </div>

        <Link className="text-link" to="/air-quality">
          View full air quality <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <p className="data-note">
          {dominant ? `${dominant.label} is the highest valid sub-index. ` : ''}
          Model estimate from Open-Meteo CAMS, not an official CPCB station reading. Coverage:{' '}
          {assessment?.validPollutants ?? 0}/{assessment?.pollutants.length ?? 7} pollutants.
        </p>
      </section>

      <WeatherOverview weather={weather} bestWindow={bestWindow} />
    </div>
  )
}

function WeatherOverview({ weather, bestWindow }: Pick<DashboardOverviewProps, 'weather' | 'bestWindow'>) {
  return (
      <section className="weather-card" aria-labelledby="weather-heading">
        <div className="card-heading">
          <div>
            <small>WEATHER &amp; FORECAST</small>
            <h2 id="weather-heading">Now</h2>
          </div>
          <CloudSun size={22} aria-hidden="true" />
        </div>
        {weather ? (
          <>
            <div className="weather-main">
              <div>
                <strong>{weather.temperatureC.toFixed(0)}°</strong>
                <span>{weather.description}</span>
              </div>
              <Sun className="weather-sun" aria-hidden="true" />
            </div>
            <div className="weather-stats">
              <div>
                <small>Humidity</small>
                <strong>{weather.humidityPct === null ? 'Unavailable' : `${weather.humidityPct.toFixed(0)}%`}</strong>
              </div>
              <div>
                <small>Wind</small>
                <strong>{weather.windKmh === null ? 'Unavailable' : `${weather.windKmh.toFixed(0)} km/h`}</strong>
              </div>
            </div>
          </>
        ) : (
          <p className="empty-copy">Weather data is unavailable. Air-quality guidance is still shown.</p>
        )}
        <div className="best-window">
          <TrendingDown size={18} aria-hidden="true" />
          <div>
            <small>Relatively cleaner window</small>
            <strong>
              {bestWindow
                ? `${bestWindow.start}–${bestWindow.end} · estimated AQI ${bestWindow.averageAqi ?? 'unavailable'}`
                : 'Unavailable from current forecast'}
            </strong>
          </div>
        </div>
      </section>
  )
}
