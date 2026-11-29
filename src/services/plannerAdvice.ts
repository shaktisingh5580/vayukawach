import type { Profile } from '../types'
import type { estimateCadr } from '../utils/impact'
import type { RecommendationCtx } from './plannerBuilders'

export function morningAdvice(ctx: RecommendationCtx) {
  if (ctx.pollutionState === 'unavailable') return {
    title: 'Monitor air quality before ventilating',
    action: 'Live AQI is unavailable or forecast coverage is incomplete. Hold off on wide window ventilation until a valid reading returns.',
    suggestedTime: 'Once a valid reading loads',
    explanation: 'When pollutant coverage is incomplete, VayuKawach avoids assuming outdoor air is clean.',
  }
  if (ctx.isElevated) return {
    title: 'Protect the morning indoor environment',
    action: 'Keep windows closed while outdoor pollution is elevated and recheck live readings before ventilating.',
    suggestedTime: 'Recheck before ventilation',
    explanation: 'Outdoor particulate levels are elevated. Closing windows reduces outdoor particle ingress while indoor sources are controlled.',
  }
  return {
    title: 'Use the cleaner morning window',
    action: `Use the cleaner morning window (${ctx.bestLabel}) for short ventilation and outdoor errands after rechecking current readings.`,
    suggestedTime: ctx.best?.start ?? 'Morning',
    explanation: 'The available readings and forecast indicate lower pollution. Conditions can still change.',
  }
}

export function commuteAdvice({ profile, bestLabel, worstLabel, pollutionState, isElevated }: RecommendationCtx): string {
  const preferredTime = pollutionState === 'unavailable' || isElevated ? 'when current conditions allow' : bestLabel
  switch (profile.commute) {
    case 'Petrol car':
    case 'Two-wheeler':
      return `Replace solo ${profile.commute.toLowerCase()} trips with metro, bus or carpool where practical. Combine errands and avoid busy roadside corridors during ${worstLabel}.`
    case 'Carpool':
      return 'Keep the carpool full; fewer vehicles for the same trips reduces personal transport emissions and roadside exposure.'
    case 'Walking or cycling':
      return `Use quieter side streets away from traffic ${preferredTime}; if the AQI is high, reduce strenuous travel or use public transport instead.`
    default:
      return `Continue using public transport and plan the trip ${preferredTime}.`
  }
}

export function outdoorAdvice(ctx: RecommendationCtx) {
  if (ctx.pollutionState === 'unavailable') return {
    title: 'Keep outdoor activity cautious until AQI updates',
    action: 'Live AQI is unavailable or forecast coverage is incomplete; prefer indoor activity and recheck before outdoor exertion.',
  }
  if (ctx.isVeryHigh || ctx.isSevere) return {
    title: 'Move exercise indoors',
    action: 'Avoid strenuous outdoor exercise. Use an indoor activity and keep essential outdoor trips short.',
  }
  if (ctx.isElevated) return {
    title: 'Keep outdoor exercise light and short',
    action: 'Reduce intensity and duration if exercising outdoors. Children and sensitive adults should prefer indoor activity.',
  }
  return {
    title: 'Use the cleaner outdoor window',
    action: `Recheck current conditions before outdoor activity during ${ctx.bestLabel}, and avoid busy roads.`,
  }
}

export function purifierAdvice(profile: Profile, cadr: ReturnType<typeof estimateCadr>): string {
  const range = `${cadr.cadrM3hLow}–${cadr.cadrM3hHigh} m³/h`
  if (profile.hasPurifier) return `Check that your purifier's rated CADR is at least ${range} for the configured room, and clean or replace filters on schedule.`
  if (profile.budget === 'Free' || profile.budget === 'Under ₹1,500') {
    return 'Prioritise source control and damp cleaning first. If you consider a purifier later, match a certified HEPA unit to the room CADR rather than buying the cheapest unit.'
  }
  return `A certified HEPA unit rated around ${range} would be appropriately sized for a ${profile.roomAreaSqFt} sq ft room at ${cadr.achLow}–${cadr.achHigh} air changes per hour. Verify the rated CADR on the label.`
}

export function elderlyAdvice(ctx: RecommendationCtx): string {
  if (ctx.pollutionState === 'unavailable') return 'Live AQI is unavailable or forecast coverage is incomplete; prefer light indoor activity and recheck conditions before errands or walks.'
  if (ctx.isElevated) return 'Move errands and walks indoors or postpone them until conditions improve. Keep essential medicines and care plans accessible.'
  return 'Normal activity is reasonable, but prefer quieter routes and recheck the cleaner forecast window.'
}

export function eveningAdvice(ctx: RecommendationCtx): string {
  if (ctx.pollutionState === 'unavailable') return 'Live AQI is unavailable or forecast coverage is incomplete; check for an updated reading before opening windows for evening ventilation.'
  if (ctx.isElevated) return 'Recheck live readings and the hourly forecast. If the index is still elevated, keep windows closed and run filtration or source control.'
  return `Recheck current readings before opening windows briefly during ${ctx.bestLabel}, then close them if outdoor levels rise.`
}

export function workerAdvice(ctx: RecommendationCtx): string {
  if (ctx.pollutionState === 'unavailable') return 'Live AQI is unavailable or forecast coverage is incomplete; keep breaks in a cleaner indoor area and recheck conditions before strenuous tasks.'
  if (ctx.isElevated) return `Shift strenuous tasks away from ${ctx.worstLabel} where possible, take breaks in a cleaner indoor area, and discuss exposure controls with your employer.`
  return `Use the cleaner window only after rechecking air quality: ${ctx.bestLabel}. Keep water and breaks available.`
}

export function outdoorSuggestedTime(ctx: RecommendationCtx): string {
  if (ctx.pollutionState === 'unavailable') return 'Recheck current readings'
  if (ctx.isElevated) return 'Recheck before outdoor travel or exertion'
  return ctx.bestLabel
}
