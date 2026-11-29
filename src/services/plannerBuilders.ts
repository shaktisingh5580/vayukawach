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

export type PollutionState = 'unavailable' | 'low' | 'elevated' | 'severe' | 'very_high'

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
  const { profile, context, best, bestLabel, worstLabel, pollutionState, isElevated, isVeryHigh, beneficiaries } = ctx
  const isUnavailable = pollutionState === 'unavailable'
  const morningAction = isUnavailable
    ? 'Live AQI is currently unavailable. Hold off on wide window ventilation and rely on indoor source control until a valid reading returns.'
    : isElevated
      ? `Keep windows closed through the morning and rely on indoor source control until ${bestLabel}.`
      : `Use the cleaner morning window (${bestLabel}) for ventilation and outdoor errands.`

  const commuteAdvice =
    profile.commute === 'Petrol car' || profile.commute === 'Two-wheeler'
      ? `Replace solo ${profile.commute.toLowerCase()} trips with metro, bus or carpool where practical. If driving is unavoidable, combine errands and avoid the busiest roadside corridors during ${worstLabel}.`
      : profile.commute === 'Carpool'
        ? 'Keep the carpool full; fewer vehicles for the same trips reduces personal transport emissions and roadside exposure.'
        : profile.commute === 'Walking or cycling'
          ? `Use quieter side streets away from traffic during ${bestLabel}; if the estimated AQI is high, reduce strenuous travel or use public transport instead.`
          : `Continue using public transport and plan the trip for ${bestLabel} when possible.`

  return [
    {
      id: 'morning-windows',
      title: isUnavailable ? 'Monitor air quality before ventilating' : isElevated ? 'Protect the morning indoor environment' : 'Use the cleaner morning window',
      category: 'morning',
      action: morningAction,
      suggestedTime: isUnavailable ? 'Once a valid reading loads' : isElevated ? `Until ${best?.start ?? 'the next cleaner window'}` : best?.start ?? 'Morning',
      explanation: isUnavailable
        ? 'When pollutant coverage is incomplete, VayuKawach avoids assuming outdoor air is clean.'
        : isElevated
          ? 'Outdoor particulate levels are elevated. Closing windows reduces outdoor particle ingress while indoor cooking and dust sources are controlled.'
          : 'The forecast shows a relatively lower-pollution period, so short ventilation can refresh indoor air without a large pollution penalty.',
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
      action: commuteAdvice,
      suggestedTime: `Departure around ${best?.start ?? 'a lower-forecast window'}`,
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
      title: isUnavailable ? 'Keep outdoor activity cautious until AQI updates' : isVeryHigh ? 'Move exercise indoors' : isElevated ? 'Keep outdoor exercise light and short' : 'Use the cleaner outdoor window',
      category: 'outdoor',
      action: isUnavailable
        ? 'Live AQI is unavailable; prefer moderate activity away from busy roads and recheck once a valid reading loads.'
        : isVeryHigh
          ? 'Avoid strenuous outdoor exercise. Use an indoor activity and keep essential outdoor trips short.'
          : isElevated
            ? `If you exercise outdoors, choose ${bestLabel} and reduce intensity and duration. Children and sensitive adults should use indoor alternatives.`
            : `Outdoor activity is reasonable for most people; prefer ${bestLabel} and avoid busy roads.`,
      suggestedTime: bestLabel,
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
  const { profile, context, bestLabel, worstLabel, pollutionState, isElevated, isSevere, beneficiaries } = ctx
  const isUnavailable = pollutionState === 'unavailable'
  const cadr = estimateCadr({ areaSqFt: profile.roomAreaSqFt })
  const purifierAdvice = profile.hasPurifier
    ? `Check that your purifier's rated CADR is at least ${cadr.cadrM3hLow}–${cadr.cadrM3hHigh} m³/h for the configured room, and clean or replace filters on schedule.`
    : profile.budget === 'Free' || profile.budget === 'Under ₹1,500'
      ? 'Prioritise source control and damp cleaning first. If you consider a purifier later, match a certified HEPA unit to the room CADR rather than buying the cheapest unit.'
      : `A certified HEPA unit rated around ${cadr.cadrM3hLow}–${cadr.cadrM3hHigh} m³/h would be appropriately sized for a ${profile.roomAreaSqFt} sq ft room at ${cadr.achLow}–${cadr.achHigh} air changes per hour. Verify the rated CADR on the label.`

  return {
    school: profile.children > 0 ? {
      id: 'school-protection', title: 'Plan the school commute around cleaner air', category: 'school',
      action: isSevere
        ? 'Keep outdoor school travel short, avoid strenuous games, and use a well-fitting particulate respirator for essential travel if local guidance allows. Do not rely on masks to replace exposure reduction.'
        : `Use the cleaner travel window ${bestLabel}, prefer a low-traffic route, and keep outdoor play flexible if conditions worsen.`,
      suggestedTime: bestLabel,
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
      action: isUnavailable
        ? 'Live AQI is unavailable; prefer light indoor activity or quiet low-traffic routes and keep essential medicines accessible.'
        : isElevated
          ? 'Move errands and walks to the cleaner forecast window, keep essential medicines and care plans accessible, and seek medical advice if symptoms worsen.'
          : 'Normal activity is reasonable, but prefer quieter routes and the cleaner forecast window.',
      suggestedTime: bestLabel,
      explanation: 'Older adults and people with heart or lung conditions can be more sensitive to particulate exposure. Reducing exertion during higher-pollution periods is a practical precaution.',
      environmentalContext: context, beneficiaries: ['Older adults', 'Sensitive adults'], cost: 'Free', effort: 'Low',
      benefitType: 'Lower exposure during routine activity', evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} This does not replace medical advice or emergency care.`,
      sources: [PLAN_SOURCES.who],
    } : null,
    filtration: {
      id: 'filtration', title: profile.hasPurifier ? 'Maintain appropriately sized filtration' : 'Size filtration to the room', category: 'night',
      action: purifierAdvice, suggestedTime: 'Evening and overnight',
      explanation: `A ${profile.roomAreaSqFt} sq ft room at a 9 ft ceiling is about ${cadr.volumeM3} m³. At ${cadr.achLow}–${cadr.achHigh} air changes per hour, the unit should deliver roughly ${cadr.cadrM3hLow}–${cadr.cadrM3hHigh} m³/h CADR.`,
      environmentalContext: context, beneficiaries: beneficiariesFor(profile, ['Outdoor worker']),
      cost: profile.hasPurifier ? 'Free' : profile.budget, effort: profile.hasPurifier ? 'Low' : 'Medium',
      benefitType: 'Lower indoor particulate exposure when the unit is correctly sized and maintained', evidenceLevel: 'Established',
      limitations: `${BASE_LIMITATION} Filtration does not remove gases reliably unless the unit is designed for them. Never use ozone generators or unsafe DIY electrical devices.`,
      sources: [PLAN_SOURCES.who],
    },
    evening: {
      id: 'evening-ventilation', title: 'Recheck before evening ventilation', category: 'evening',
      action: isUnavailable
        ? 'Live AQI is unavailable; check for an updated reading before opening windows for evening ventilation.'
        : isElevated
          ? `Check the hourly forecast before reopening windows. If ${bestLabel} still has an elevated index, keep windows closed and run filtration or source control.`
          : `Open windows briefly during ${bestLabel}, then close them if outdoor levels rise.`,
      suggestedTime: bestLabel,
      explanation: 'Evening conditions can change quickly. Using the hourly forecast avoids the common mistake of assuming every evening is cleaner.',
      environmentalContext: context, beneficiaries: [...beneficiaries], cost: 'Free', effort: 'Low',
      benefitType: 'Avoid unnecessary outdoor particle ingress', evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} If indoor cooking or damp sources are high, brief targeted ventilation may still be appropriate.`,
      sources: [PLAN_SOURCES.cams, PLAN_SOURCES.who],
    },
    outdoorWorker: profile.outdoorWorker ? {
      id: 'outdoor-worker', title: 'Schedule outdoor work breaks', category: 'outdoor',
      action: isUnavailable
        ? 'Live AQI is unavailable; keep breaks in a cleaner indoor area when possible and recheck conditions before strenuous tasks.'
        : isElevated
          ? `Shift strenuous tasks away from ${worstLabel}, take breaks in a cleaner indoor area, and discuss exposure controls with your employer.`
          : `Use the cleaner window ${bestLabel} for strenuous tasks and keep water and breaks available.`,
      suggestedTime: bestLabel,
      explanation: 'Outdoor workers cannot always choose their hours. Task rotation, breaks and indoor rest areas can still reduce the exposure proxy.',
      environmentalContext: context, beneficiaries: ['Outdoor worker'], cost: 'Free', effort: 'Medium',
      benefitType: 'Lower occupational exposure', evidenceLevel: 'Likely',
      limitations: `${BASE_LIMITATION} Workplace safety duties and local labour guidance take precedence.`,
      sources: [PLAN_SOURCES.who, PLAN_SOURCES.cpcb],
    } : null,
  }
}
