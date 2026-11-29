/**
 * Dashboard hero banner displaying the primary daily action and live AQI status.
 * Keeps the top-of-page focus on actionable guidance rather than raw telemetry alone.
 */
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react'
import { KeyReadings } from '../KeyReadings'
import type { AqiAssessment, PollutionWindow } from '../../types'
import { categoryBand } from '../../utils/aqi'

function priorityHeadline(aqi: number | null | undefined): string {
  if (aqi === null || aqi === undefined) return 'Reduce unnecessary exposure until provider data is confirmed'
  if (aqi > 400) return 'Stay indoors where you can and keep outdoor trips to essentials'
  if (aqi > 300) return 'Avoid outdoor exertion and keep outdoor time very short'
  if (aqi > 200) return 'Keep essential outdoor time short'
  if (aqi > 100) return 'Plan outdoor activity around the cleaner forecast window'
  return 'Conditions are relatively clean — a good day to be outdoors'
}

function priorityReason(
  aqi: number | null | undefined,
  category: string | null | undefined,
  bestWindow: PollutionWindow | null,
): string {
  if (aqi === null || aqi === undefined) {
    return 'The live model feed is not returning a usable reading, so VayuKawach is not showing a number. The guidance below stays generic until data returns.'
  }
  const window = bestWindow ? ` Air is forecast to be lowest between ${bestWindow.start} and ${bestWindow.end}.` : ''
  return `Estimated AQI ${aqi}${category ? ` (${category})` : ''}.${window}`
}

interface DashboardHeroProps {
  city: string
  assessment: AqiAssessment | undefined
  bestWindow: PollutionWindow | null
  completedActions: number
  totalActions: number
}

export function DashboardHero({
  city,
  assessment,
  bestWindow,
  completedActions,
  totalActions,
}: DashboardHeroProps) {
  const band = categoryBand(assessment?.category)

  return (
    <section className={`dashboard-hero band-${band}`} aria-labelledby="priority-headline">
      <div className="hero-copy">
        <p className="eyebrow">
          <MapPin size={12} aria-hidden="true" /> RIGHT NOW IN {city.toUpperCase()}
        </p>
        <h2 id="priority-headline">{priorityHeadline(assessment?.aqi)}</h2>
        <p className="hero-reason">
          {priorityReason(assessment?.aqi, assessment?.category, bestWindow)}
        </p>
        <KeyReadings
          label="Key readings"
          items={[
            { label: 'Estimated AQI', value: assessment?.aqi ?? 'Unavailable' },
            { label: 'Category', value: assessment?.category ?? 'Insufficient coverage' },
            {
              label: 'Cleaner window',
              value: bestWindow ? `${bestWindow.start}–${bestWindow.end}` : 'Unavailable',
            },
          ]}
        />
        <div className="hero-actions">
          <Link className="primary-button" to="/planner">
            Open today&apos;s plan <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="secondary-button" to="/advisor">
            Ask VayuKawach a question
          </Link>
        </div>
      </div>
      <div className="hero-progress">
        <span className="hero-progress-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
        <small>TODAY&apos;S ACTIONS</small>
        <strong>{completedActions} / {totalActions}</strong>
        <div className="hero-progress-track" aria-hidden="true">
          <span style={{ width: `${(completedActions / totalActions) * 100}%` }} />
        </div>
        <p>{completedActions === totalActions ? 'All three done for today.' : 'Tick them off as you go.'}</p>
      </div>
    </section>
  )
}
