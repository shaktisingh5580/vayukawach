/**
 * Deterministic daily planner orchestrator combining forecast windows and builders.
 * Produces prioritized household actions and summary metrics from current readings.
 */
import { CATEGORY_SUMMARY, DEFAULT_PROFILE } from '../constants/aqi'
import type {
  AqiAssessment,
  AiBrief,
  HourlyPoint,
  PlannerResult,
  Profile,
  Recommendation,
  RecommendationCategory,
} from '../types'
import { buildCoreRecommendations, buildHomeAndGroupRecommendations, PLAN_SOURCES, type PollutionState } from './plannerBuilders'
import { beneficiariesFor, describeContext, findBestWorstWindows } from './plannerWindows'

export { findBestWorstWindows }

export interface PlanInput {
  assessment: AqiAssessment
  hourly: HourlyPoint[]
  profile?: Profile
  now?: Date
}

export function buildPlanner(input: PlanInput): PlannerResult {
  const profile = input.profile ?? DEFAULT_PROFILE
  const now = input.now ?? new Date()
  const { assessment, hourly } = input
  const { best, worst } = findBestWorstWindows(hourly, 2)
  const context = describeContext(assessment, best, worst)
  const aqi = assessment.aqi
  const category = assessment.category
  const pollutionState: PollutionState =
    aqi === null
      ? 'unavailable'
      : aqi > 300
        ? 'very_high'
        : aqi > 200
          ? 'severe'
          : aqi > 100
            ? 'elevated'
            : 'low'

  const ctx = {
    profile,
    context,
    best,
    bestLabel: best ? `${best.start}–${best.end}` : 'a lower-pollution forecast window, once available',
    worstLabel: worst ? `${worst.start}–${worst.end}` : 'the highest-pollution forecast window',
    pollutionState,
    isElevated: pollutionState === 'elevated' || pollutionState === 'severe' || pollutionState === 'very_high',
    isSevere: pollutionState === 'severe' || pollutionState === 'very_high',
    isVeryHigh: pollutionState === 'very_high',
    beneficiaries: beneficiariesFor(profile),
  }

  const core = buildCoreRecommendations(ctx)
  const rest = buildHomeAndGroupRecommendations(ctx)

  const recommendations: Recommendation[] = [
    ...core,
    ...(rest.school ? [rest.school] : []),
    rest.indoor,
    ...(rest.elderly ? [rest.elderly] : []),
    rest.filtration,
    rest.evening,
    ...(rest.outdoorWorker ? [rest.outdoorWorker] : []),
  ]

  const categoryText = category ? CATEGORY_SUMMARY[category] : 'AQI is unavailable because of insufficient pollutant coverage.'
  return {
    recommendations,
    bestWindow: best,
    worstWindow: worst,
    generatedAt: now.toISOString(),
    contextSummary: `${categoryText} ${context}`,
  }
}

const CATEGORY_TITLES: Record<RecommendationCategory, string> = {
  morning: 'Morning routine',
  commute: 'Commute',
  outdoor: 'Outdoor activity',
  indoor: 'Indoor environment',
  school: 'School and children',
  elderly: 'Elderly precautions',
  evening: 'Evening routine',
  night: 'Night-time environment',
}

export function recommendationTitle(category: RecommendationCategory): string {
  return CATEGORY_TITLES[category]
}

export function localBriefFallback(input: PlanInput): AiBrief {
  const planner = buildPlanner(input)
  return {
    source: 'unavailable',
    greeting: null,
    sections: planner.recommendations.slice(0, 8).map(item => ({
      title: recommendationTitle(item.category),
      guidance: item.action,
    })),
    sources: [PLAN_SOURCES.cams, PLAN_SOURCES.cpcb],
    reason: 'AI brief is unavailable, so the deterministic guidance remains active.',
  }
}
