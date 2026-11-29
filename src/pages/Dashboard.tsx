/**
 * Home Overview dashboard combining priority actions, key moments, and PeakCharts.
 * Leads with household-tailored guidance backed by transparent provenance.
 */
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bike, Check, Info, Leaf, Wind } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DayTimeline } from '../components/DayTimeline'
import { HourlyPeakCharts } from '../components/HourlyPeakCharts'
import { PageHeading } from '../components/PageHeading'
import { ProvenanceNote } from '../components/DataProvenance'
import { RefreshButton } from '../components/RefreshButton'
import { DashboardHero } from '../components/dashboard/DashboardHero'
import { DashboardOverview } from '../components/dashboard/DashboardOverview'
import { greetingForHour } from '../utils/date'

function ChecklistItem({ id }: { id: string }) {
  const { planner, checklist, toggleChecklistItem } = useApp()
  const item = planner.recommendations.find(recommendation => recommendation.id === id)
  if (!item) return null
  const checked = checklist.includes(item.id)
  return (
    <button
      type="button"
      className={`task-card ${checked ? 'completed' : ''}`}
      onClick={() => toggleChecklistItem(item.id)}
      aria-pressed={checked}
    >
      <span className="task-check" aria-hidden="true">{checked ? <Check size={16} /> : null}</span>
      <span>
        <span className="task-time">{item.suggestedTime}</span>
        <strong>{item.title}</strong>
        <span className="task-copy">{item.action}</span>
      </span>
    </button>
  )
}

export default function Dashboard() {
  const { air, planner, location, profile, checklist, refresh } = useApp()
  const [now] = useState(() => new Date())
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const stageRef = useRef<HTMLDivElement>(null)
  const assessment = air.data?.model.assessment
  const topActions = ['morning-windows', 'commute-lower-exposure', 'indoor-source-control']
  const completedActions = topActions.filter(id => checklist.includes(id)).length

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current
    if (!el || window.innerWidth <= 900) return
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    setTilt({ rx: Number((-ny * 1.4).toFixed(2)), ry: Number((nx * 1.8).toFixed(2)) })
  }

  return (
    <div className="page">
      <PageHeading
        eyebrow={`TODAY · ${now.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }).toUpperCase()}`}
        title={greetingForHour(now.getHours())}
        description={`Here is what matters for your household in ${location.city} today.`}
        action={<RefreshButton onClick={refresh} refreshing={air.refreshing} />}
      />

      {air.error && (
        <div className="status-banner warning" role="alert">
          <Info size={20} aria-hidden="true" />
          <div>
            <strong>{air.isStale ? 'Showing the last successful data' : 'Live data unavailable'}</strong>
            <p>{air.error}</p>
          </div>
          <button type="button" className="text-link" onClick={refresh}>Try again</button>
        </div>
      )}

      {air.loading && !air.data ? (
        <div className="loading-grid" aria-live="polite">
          <p>Retrieving model air-quality and weather data for {location.city}…</p>
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : (
        <div
          ref={stageRef}
          className="spatial-stage"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        >
          <div
            className="spatial-window"
            style={{ transform: `rotateY(${tilt.ry}deg) rotateX(${tilt.rx}deg)` }}
          >
            <DashboardHero
              city={location.city}
              assessment={assessment}
              bestWindow={planner.bestWindow}
              completedActions={completedActions}
              totalActions={topActions.length}
            />

            <DayTimeline assessment={assessment ?? null} best={planner.bestWindow} worst={planner.worstWindow} />

            <div className="section-heading">
              <div>
                <p className="eyebrow">PERSONALIZED FOR YOUR HOUSEHOLD</p>
                <h2>Do these three things today</h2>
              </div>
              <Link className="text-link" to="/planner">View all actions <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>

            <div className="task-grid">
              {topActions.map(id => <ChecklistItem key={id} id={id} />)}
            </div>

            <div className="insights-grid">
              <section className="insight-card">
                <div className="insight-icon green"><Bike size={20} aria-hidden="true" /></div>
                <div>
                  <small>LOW-EMISSION CHOICE</small>
                  <h3>{profile.commute === 'Metro' || profile.commute === 'Bus' ? 'Keep using public transport' : 'Try a lower-emission commute'}</h3>
                  <p>{profile.commute === 'Metro' || profile.commute === 'Bus'
                    ? `Your saved ${profile.commute.toLowerCase()} commute already avoids solo-car emissions. Combine errands where practical.`
                    : `Switching some ${profile.commute.toLowerCase()} trips to metro, bus or carpool can reduce personal transport emissions.`}</p>
                  <Link className="text-link" to="/impact">Model the difference <ArrowRight size={14} aria-hidden="true" /></Link>
                </div>
              </section>
              <section className="insight-card">
                <div className="insight-icon amber"><Wind size={20} aria-hidden="true" /></div>
                <div>
                  <small>INDOOR AIR</small>
                  <h3>{profile.hasPurifier ? 'Maintain your filtration setup' : 'Source control comes first'}</h3>
                  <p>{profile.hasPurifier
                    ? 'Check the purifier CADR against your room and replace filters on schedule.'
                    : 'Damp dusting, kitchen exhaust and avoiding indoor combustion are free first steps before buying a purifier.'}</p>
                  <Link className="text-link" to="/indoor">Open indoor optimizer <ArrowRight size={14} aria-hidden="true" /></Link>
                </div>
              </section>
            </div>

            <div className="section-heading">
              <div>
                <p className="eyebrow">THE NUMBERS BEHIND THE ADVICE</p>
                <h2>Air quality and weather</h2>
              </div>
              <Link className="text-link" to="/air-quality">Full breakdown <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>

            <DashboardOverview
              city={location.city}
              assessment={assessment}
              weather={air.data?.weather}
              bestWindow={planner.bestWindow}
            />

            {air.data && <HourlyPeakCharts hourly={air.data.model.hourly} />}

            {air.data && (
              <ProvenanceNote
                provider={air.data.model.provider}
                model={air.data.model.model}
                fetchedAt={air.data.model.fetchedAt}
                stale={air.isStale}
                averagingNote={air.data.model.averagingNote}
              />
            )}

            <p className="page-footnote">
              <Leaf size={14} aria-hidden="true" /> VayuKawach separates model estimates from official observations and never
              fills missing readings with demo data.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
