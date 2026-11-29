/**
 * Expandable daily planner action card with checklist toggle and 9-field rationale.
 * Explains why, when, who benefits, effort, cost, and limitations for each step.
 */
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { recommendationTitle } from '../../services/recommendationService'
import type { Recommendation, RecommendationCategory } from '../../types'

function actionLink(category: RecommendationCategory): { to: string; label: string } {
  if (category === 'commute') return { to: '/impact', label: 'Model the emissions difference' }
  if (category === 'indoor' || category === 'night') return { to: '/indoor', label: 'Size filtration for your room' }
  return { to: '/air-quality', label: 'Check the hourly forecast' }
}

interface RecommendationCardProps {
  item: Recommendation
  checked: boolean
  onToggle: (id: string) => void
}

export function RecommendationCard({ item, checked, onToggle }: RecommendationCardProps) {
  const link = actionLink(item.category)

  return (
    <article className={`recommendation-card ${checked ? 'completed' : ''}`}>
      <div className="recommendation-header">
        <div>
          <span className="recommendation-category">{recommendationTitle(item.category)}</span>
          <h3>{item.title}</h3>
        </div>
        <button
          type="button"
          className="timeline-check"
          aria-label={`${checked ? 'Mark incomplete' : 'Mark complete'}: ${item.title}`}
          aria-pressed={checked}
          onClick={() => onToggle(item.id)}
        >
          {checked ? <Check size={15} /> : null}
        </button>
      </div>
      <p className="recommendation-action">{item.action}</p>
      <p className="recommendation-meta"><strong>When:</strong> {item.suggestedTime}</p>
      <div className="tag-row">
        <span>{item.cost}</span>
        <span>{item.effort} effort</span>
        <span>{item.evidenceLevel} evidence</span>
      </div>
      <details>
        <summary>Why this was recommended <ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="recommendation-details">
          <p>{item.explanation}</p>
          <p><strong>Environmental context:</strong> {item.environmentalContext}</p>
          <p><strong>Who benefits:</strong> {item.beneficiaries.join(', ')}</p>
          <p><strong>Expected benefit:</strong> {item.benefitType}</p>
          <p><strong>Limitations:</strong> {item.limitations}</p>
          <p><strong>Sources:</strong> {item.sources.join(' · ')}</p>
          <Link className="text-link" to={link.to}>{link.label} <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </details>
    </article>
  )
}
