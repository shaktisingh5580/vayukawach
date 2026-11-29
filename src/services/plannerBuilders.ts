/**
 * Pure recommendation builder functions for each daily planner category.
 * Generates structured 9-field actions tailored to household sensitivities and routine.
 */
import type { PollutionWindow, Profile, Recommendation } from '../types'
import { estimateCadr } from '../utils/impact'
import { beneficiariesFor } from './plannerWindows'

export const PLAN_SOURCES = {
  cpcb: 'CPCB_AQI_METHODOLOGY',
  who: 'WHO_AIR_QUALITY_GUIDELINES',
  cams: 'OPEN_METEO_MODEL',
} as const

export const BASE_LIMITATION =
  'Model concentrations are not official CPCB station observations. Guidance is general public-health information, not a diagnosis or prescription.'

import type { PollutionState } from '../domain/airRisk'
import { morningAdvice, commuteAdvice, outdoorAdvice, purifierAdvice, elderlyAdvice, eveningAdvice, workerAdvice, outdoorSuggestedTime } from './plannerAdvice'

export interface RecommendationCtx {
  profile: Profile
  context: string
  best: PollutionWindow | null
  bestLabel: string
  worstLabel: string
  pollutionState: PollutionState
  isElevated: boolean
  isSevere: boolean
  isVeryHigh: boolean
  beneficiaries: string[]
}

export function buildCoreRecommendations(ctx: RecommendationCtx): Recommendation[] {
  const { profile, context, beneficiaries } = ctx
  const morning = morningAdvice(ctx)
  const outdoor = outdoorAdvice(ctx)

  return [
    {
      id: 'morning-windows',
      ...morning,
      category: 'morning',
      environmentalContext: context,
      beneficiaries: [...beneficiaries],
      cost: 'Free',
      effort: 'Low',
      benefitType: 'Lower indoor exposure during a higher-pollution period',
      evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} Ventilation decisions must balance outdoor pollution with indoor cooking, damp and occupancy sources.`,
      sources: [PLAN_SOURCES.cpcb, PLAN_SOURCES.cams],
    },
    {
      id: 'commute-lower-exposure',
      title: 'Choose the lower-exposure commute',
      category: 'commute',
      action: commuteAdvice(ctx),
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation:
        'Roadside concentrations can be higher than city-wide model values, and solo motorised trips add personal emissions. Public transport, carpooling and trip combining reduce both.',
      environmentalContext: `${context} Your saved commute is ${profile.commute}, ${profile.commuteDistanceKm} km one way.`,
      beneficiaries: beneficiariesFor(profile, ['Children']),
      cost: profile.commute === 'Metro' || profile.commute === 'Bus' ? 'Under ₹1,500' : 'Free',
      effort: 'Medium',
      benefitType: 'Lower personal transport emissions and roadside exposure',
      evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} Mode shift does not instantly change city-wide AQI. Safety, trip length and service availability still matter.`,
      sources: [PLAN_SOURCES.who, PLAN_SOURCES.cams],
    },
    {
      id: 'outdoor-activity',
      ...outdoor,
      category: 'outdoor',
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation:
        'Breathing rate rises during exercise, so the same outdoor concentration can mean a larger exposure. Timing activity to a lower-forecast window reduces the exposure proxy.',
      environmentalContext: context,
      beneficiaries: [...beneficiaries],
      cost: 'Free',
      effort: 'Low',
      benefitType: 'Lower exposure during physical activity',
      evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} This is exposure-time guidance, not an inhaled-dose or medical-risk calculation. Follow clinician advice for existing conditions.`,
      sources: [PLAN_SOURCES.who, PLAN_SOURCES.cams],
    },
  ]
}

export function buildHomeAndGroupRecommendations(ctx: RecommendationCtx): {
  school: Recommendation | null
  indoor: Recommendation
  elderly: Recommendation | null
  filtration: Recommendation
  evening: Recommendation
  outdoorWorker: Recommendation | null
} {
  const { profile, context, bestLabel, pollutionState, isSevere, beneficiaries } = ctx
  const cadr = estimateCadr({ areaSqFt: profile.roomAreaSqFt })

  return {
    school: profile.children > 0 ? {
      id: 'school-protection', title: 'Plan the school commute around cleaner air', category: 'school',
      action: (isSevere || pollutionState === 'unavailable')
        ? 'Keep outdoor school travel short, avoid strenuous games, and use a well-fitting particulate respirator for essential travel if local guidance allows. Do not rely on masks to replace exposure reduction.'
        : `Use the cleaner travel window ${bestLabel}, prefer a low-traffic route, and keep outdoor play flexible if conditions worsen.`,
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation: 'Children breathe more air relative to their body size and may spend more time outdoors at school. Route and timing choices can reduce exposure without disrupting school.',
      environmentalContext: context, beneficiaries: ['Children', 'School-going students'], cost: 'Free', effort: 'Low',
      benefitType: 'Lower school-travel and play exposure', evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} Mask fit matters; a loose mask provides little benefit. Follow school and local public-health instructions.`,
      sources: [PLAN_SOURCES.who],
    } : null,
    indoor: {
      id: 'indoor-source-control', title: 'Control indoor sources first', category: 'indoor',
      action: profile.cookingFuel === 'Biomass or wood' || profile.cookingFuel === 'Mixed'
        ? 'Use the kitchen exhaust every time you cook. Avoid incense, indoor smoking and any unnecessary combustion; discuss cleaner cooking options where feasible.'
        : 'Run the kitchen exhaust during cooking, avoid incense and indoor smoking, and damp-dust or mop instead of dry sweeping.',
      suggestedTime: 'During cooking and cleaning',
      explanation: 'Indoor combustion and resuspended dust can keep indoor particle levels high even when windows are closed. Source control is the first step before filtration.',
      environmentalContext: context, beneficiaries: [...beneficiaries], cost: 'Free', effort: 'Low',
      benefitType: 'Lower indoor particle sources', evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} Actual indoor concentrations depend on the home, cooking, occupancy and ventilation; no indoor sensor reading is assumed.`,
      sources: [PLAN_SOURCES.who],
    },
    elderly: profile.elderly > 0 ? {
      id: 'elderly-precautions', title: 'Reduce exertion for older household members', category: 'elderly',
      action: elderlyAdvice(ctx),
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation: 'Older adults and people with heart or lung conditions can be more sensitive to particulate exposure. Reducing exertion during higher-pollution periods is a practical precaution.',
      environmentalContext: context, beneficiaries: ['Older adults', 'Sensitive adults'], cost: 'Free', effort: 'Low',
      benefitType: 'Lower exposure during routine activity', evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} This does not replace medical advice or emergency care.`,
      sources: [PLAN_SOURCES.who],
    } : null,
    filtration: {
      id: 'filtration', title: profile.hasPurifier ? 'Maintain appropriately sized filtration' : 'Size filtration to the room', category: 'night',
      action: purifierAdvice(profile, cadr), suggestedTime: 'Evening and overnight',
      explanation: `A ${profile.roomAreaSqFt} sq ft room at a 9 ft ceiling is about ${cadr.volumeM3} m³. At ${cadr.achLow}–${cadr.achHigh} air changes per hour, the unit should deliver roughly ${cadr.cadrM3hLow}–${cadr.cadrM3hHigh} m³/h CADR.`,
      environmentalContext: context, beneficiaries: beneficiariesFor(profile, ['Outdoor worker']),
      cost: profile.hasPurifier ? 'Free' : profile.budget, effort: profile.hasPurifier ? 'Low' : 'Medium',
      benefitType: 'Lower indoor particulate exposure when the unit is correctly sized and maintained', evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} Filtration does not remove gases reliably unless the unit is designed for them. Never use ozone generators or unsafe DIY electrical devices.`,
      sources: [PLAN_SOURCES.who],
    },
    evening: {
      id: 'evening-ventilation', title: 'Recheck before evening ventilation', category: 'evening',
      action: eveningAdvice(ctx),
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation: 'Evening conditions can change quickly. Using the hourly forecast avoids the common mistake of assuming every evening is cleaner.',
      environmentalContext: context, beneficiaries: [...beneficiaries], cost: 'Free', effort: 'Low',
      benefitType: 'Avoid unnecessary outdoor particle ingress', evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} If indoor cooking or damp sources are high, brief targeted ventilation may still be appropriate.`,
      sources: [PLAN_SOURCES.cams, PLAN_SOURCES.who],
    },
    outdoorWorker: profile.outdoorWorker ? {
      id: 'outdoor-worker', title: 'Schedule outdoor work breaks', category: 'outdoor',
      action: workerAdvice(ctx),
      suggestedTime: outdoorSuggestedTime(ctx),
      explanation: 'Outdoor workers cannot always choose their hours. Task rotation, breaks and indoor rest areas can still reduce the exposure proxy.',
      environmentalContext: context, beneficiaries: ['Outdoor worker'], cost: 'Free', effort: 'Medium',
      benefitType: 'Lower occupational exposure', evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} Workplace safety duties and local labour guidance take precedence.`,
      sources: [PLAN_SOURCES.who, PLAN_SOURCES.cpcb],
    } : null,
  }
}
