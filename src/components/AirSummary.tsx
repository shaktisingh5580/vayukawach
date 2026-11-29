import type { AqiAssessment, PollutionWindow } from '../types'
import { CATEGORY_SUMMARY } from '../constants/aqi'
import { categoryBand, dominantPollutant, formatPollutantValue } from '../utils/aqi'
import { KeyReadings } from './KeyReadings'

export function AirSummary({ assessment, bestWindow }: { assessment: AqiAssessment; bestWindow: PollutionWindow | null }) {
  const dominant = dominantPollutant(assessment)
  const band = categoryBand(assessment.category)
  let heading = 'Estimated index available; category unavailable'
  if (assessment.aqi === null) heading = 'No overall index can be computed from the current model coverage'
  else if (assessment.category) heading = CATEGORY_SUMMARY[assessment.category]
  return (
          <section className={`air-summary band-${band}`} aria-labelledby="air-summary-heading">
            <div className="air-summary-copy">
              <p className="eyebrow">WHAT THIS MEANS TODAY</p>
              <h2 id="air-summary-heading">
                {heading}
              </h2>
              <KeyReadings
                label="Key readings"
                items={[
                  { label: 'Estimated AQI', value: assessment.aqi ?? 'Unavailable' },
                  { label: 'Category', value: assessment.category ?? 'Insufficient coverage' },
                  {
                    label: 'Dominant pollutant',
                    value: dominant
                      ? `${dominant.label} · ${formatPollutantValue(dominant.value, dominant.key)} ${dominant.unit}`
                      : 'Unavailable',
                  },
                  {
                    label: 'Cleaner window',
                    value: bestWindow
                      ? `${bestWindow.start}–${bestWindow.end}`
                      : 'Unavailable',
                  },
                ]}
              />
              <p className="data-note">
                Estimated CPCB-style index computed from Open-Meteo CAMS model fields. It is not an official CPCB
                station AQI, and the official card further down stays separate.
              </p>
            </div>
          </section>
  )
}
