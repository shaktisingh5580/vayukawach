/**
 * Domain types for deterministic planner recommendations, windows, and AI briefs.
 * Aligns frontend planner rendering with /api/plan Zod schemas.
 */
import type { SourceId } from '../constants/sources'
import type { ChatResponse, PlanResponse, BriefSection } from '../contracts/ai'
import type { BudgetBand } from './profile'

export type RecommendationCategory =
  | 'morning'
  | 'commute'
  | 'outdoor'
  | 'indoor'
  | 'school'
  | 'elderly'
  | 'evening'
  | 'night'

export type CostCategory = BudgetBand

export type EffortLevel = 'Low' | 'Medium' | 'High'

export type EvidenceLevel = 'Established' | 'Likely' | 'Indicative'

export interface Recommendation {
  id: string
  title: string
  category: RecommendationCategory
  action: string
  suggestedTime: string
  explanation: string
  environmentalContext: string
  beneficiaries: string[]
  cost: CostCategory
  effort: EffortLevel
  benefitType: string
  evidenceLevel: EvidenceLevel
  limitations: string
  sources: string[]
}

export interface PollutionWindow {
  start: string
  end: string
  averageAqi: number | null
  /** Maximum hourly AQI in the window; an average can hide a short severe peak. */
  peakAqi?: number | null
  averagePm25: number | null
}

export interface PlannerResult {
  recommendations: Recommendation[]
  bestWindow: PollutionWindow | null
  worstWindow: PollutionWindow | null
  generatedAt: string
  contextSummary: string
}

export type AiBriefSection = BriefSection
export type AiBrief = PlanResponse
export type ChatAnswer = ChatResponse

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  sources?: SourceId[]
  source?: 'gemini' | 'fallback'
}
