/**
 * Personalized Daily Planner page with category filters and action checklist.
 * Displays deterministic recommendations first and an optional Gemini daily brief.
 */
import { Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeading } from '../components/PageHeading'
import { RefreshButton } from '../components/RefreshButton'
import { RecommendationCard } from '../components/planner/RecommendationCard'
import { AiBriefPanel } from '../components/planner/AiBriefPanel'
import type { PlanRequest } from '../services/planService'
import { pollutantValue } from '../utils/aqi'
import { formatRelativeTime } from '../utils/date'

export default function DailyPlanner() {
  const { planner, air, profile, checklist, toggleChecklistItem, refresh, location } = useApp()
  const completed = planner.recommendations.filter(item => checklist.includes(item.id)).length
  const total = planner.recommendations.length
  const progress = total === 0 ? 0 : (completed / total) * 100
  let progressTitle = `${completed} of ${total} actions done`
  if (total === 0) progressTitle = 'No actions are generated until provider data is usable'
  else if (completed === total) progressTitle = `All ${total} actions done for today`
  let householdFocus = 'Sensitive family members'
  if (profile.children > 0 && profile.elderly > 0) householdFocus = 'Children and older adults'
  else if (profile.children > 0) householdFocus = 'Children'
  else if (profile.elderly > 0) householdFocus = 'Older adults'

  const assessment = air.data?.model.assessment
  const briefRequest: PlanRequest = {
    context: {
      city: location.city,
      aqi: assessment?.aqi ?? null,
      category: assessment?.category ?? null,
      pm25: pollutantValue(assessment?.pollutants, 'pm25'),
      bestWindow: planner.bestWindow ? `${planner.bestWindow.start}–${planner.bestWindow.end}` : null,
      worstWindow: planner.worstWindow ? `${planner.worstWindow.start}–${planner.worstWindow.end}` : null,
      profile,
    },
    profile,
    planner,
  }
  // Remount the brief only when recommendation-relevant context changes.
  const briefKey = JSON.stringify([location.city, location.latitude, location.longitude, briefRequest.context, planner.bestWindow, planner.worstWindow])

  return (
    <div className="page">
      <PageHeading
        eyebrow="PERSONALIZED ROUTINE"
        title="Daily planner"
        description="Actions adapted to the current model forecast and your saved household preferences."
        action={<RefreshButton onClick={refresh} refreshing={air.refreshing} />}
      />

      {/* The deterministic plan is the product. It comes first; the AI brief is
          optional wording on top of it and sits further down the page. */}
      <section className="plan-summary" aria-labelledby="plan-summary-heading">
        <div className="plan-summary-main">
          <p className="eyebrow">TODAY&apos;S PLAN</p>
          <h2 id="plan-summary-heading">
            {progressTitle}
          </h2>
          <p>{planner.contextSummary}</p>
          <div className="plan-progress-track" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
        <dl className="plan-summary-windows">
          <div>
            <dt>Cleaner window</dt>
            <dd>{planner.bestWindow ? `${planner.bestWindow.start}–${planner.bestWindow.end}` : 'Unavailable'}</dd>
          </div>
          <div>
            <dt>Higher-pollution window</dt>
            <dd>{planner.worstWindow ? `${planner.worstWindow.start}–${planner.worstWindow.end}` : 'Unavailable'}</dd>
          </div>
          <div>
            <dt>Plan generated</dt>
            <dd>{formatRelativeTime(planner.generatedAt)}</dd>
          </div>
        </dl>
      </section>

      <div className="planner-layout">
        <section className="timeline" aria-labelledby="actions-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR DAY</p>
              <h2 id="actions-heading">{planner.recommendations.length} recommended actions</h2>
            </div>
          </div>

          {total === 0 && (
            <p className="empty-copy" role="status">
              The forecast series is too incomplete to build a plan. Nothing is invented to fill the gap; refresh once
              provider data returns.
            </p>
          )}

          {planner.recommendations.map(item => (
            <RecommendationCard
              key={item.id}
              item={item}
              checked={checklist.includes(item.id)}
              onToggle={toggleChecklistItem}
            />
          ))}
        </section>

        <aside className="plan-aside">
          <div className="family-focus">
            <div className="insight-icon amber"><Sparkles size={20} aria-hidden="true" /></div>
            <small>HOUSEHOLD FOCUS</small>
            <h3>{householdFocus}</h3>
            <p>
              Plan actions update automatically when the location, forecast or saved profile changes. Check the hourly
              table before relying on a window.
            </p>
          </div>
          <div className="plan-tip">
            <p><strong>Planning assumption</strong><br />Forecast windows are model estimates and can change quickly. Always recheck before outdoor activity.</p>
          </div>
          <p className="data-note">
            Saved tasks reset each local day. Preferences are stored in this browser only.
          </p>
        </aside>
      </div>

      {/* Optional AI wording on top of the plan above. Deliberately below it: the
          deterministic plan is authoritative even when Gemini is configured. */}
      <AiBriefPanel key={briefKey} request={briefRequest} />
    </div>
  )
}
