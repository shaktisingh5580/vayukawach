import { describe, expect, it } from 'vitest'
import {
  buildPlanner,
  findBestWorstWindows,
  recommendationTitle,
} from './recommendationService'
import { assessAqi } from '../utils/aqi'
import { DEFAULT_PROFILE } from '../constants/aqi'
import type { HourlyPoint, PollutantValues } from '../types'

const baseValues: PollutantValues = {
  pm25: 90,
  pm10: 100,
  no2: 40,
  so2: 20,
  co: 0.5,
  o3: 30,
  nh3: 50,
}

function categoryFor(aqi: number): HourlyPoint['category'] {
  if (aqi <= 50) return 'Good'
  if (aqi <= 100) return 'Satisfactory'
  if (aqi <= 200) return 'Moderate'
  if (aqi <= 300) return 'Poor'
  if (aqi <= 400) return 'Very Poor'
  return 'Severe'
}

function hourly(values: number[]): HourlyPoint[] {
  return values.map((aqi, index) => ({
    time: `2026-11-18T${String(index).padStart(2, '0')}:00`,
    label: `${String(index).padStart(2, '0')}:00`,
    pm25: Math.round(aqi / 2),
    aqi,
    category: categoryFor(aqi),
  }))
}

describe('forecast windows', () => {
  it('finds the best and worst two-hour windows from actual values', () => {
    const result = findBestWorstWindows(hourly([80, 120, 300, 350, 50, 60]), 2)
    expect(result.best?.start).toBe('04:00')
    expect(result.best?.end).toBe('06:00')
    expect(result.best?.averageAqi).toBe(55)
    expect(result.worst?.start).toBe('02:00')
    expect(result.worst?.averageAqi).toBe(325)
  })

  it('skips windows with missing AQI and returns null when none remain', () => {
    const points = hourly([100, 120, 140])
    points[1] = { ...points[1]!, aqi: null, category: null }
    expect(findBestWorstWindows(points, 2)).toEqual({ best: null, worst: null })
    expect(findBestWorstWindows([], 2)).toEqual({ best: null, worst: null })
  })

  it('does not treat missing or duplicated hours as a continuous comparison window', () => {
    const points = hourly([50, 500, 10])
    points[1] = { ...points[1]!, label: '02:00' }
    expect(findBestWorstWindows(points, 2)).toEqual({ best: null, worst: null })
  })

  it('rejects hours that look consecutive by label but are a day apart', () => {
    const points = hourly([50, 60])
    points[1] = { ...points[1]!, time: '2026-11-19T01:00' }
    expect(findBestWorstWindows(points, 2)).toEqual({ best: null, worst: null })
  })

  it('keeps valid windows continuous across midnight', () => {
    const points = hourly([80, 120])
    points[0] = { ...points[0]!, label: '23:00' }
    points[1] = { ...points[1]!, label: '00:00' }
    expect(findBestWorstWindows(points, 2).best).toMatchObject({ start: '23:00', end: '01:00' })
  })

  it.each([NaN, Infinity, -1, 501])('excludes invalid AQI values (%s) from forecast windows', invalid => {
    expect(findBestWorstWindows(hourly([50, invalid, 50]), 2)).toEqual({ best: null, worst: null })
  })

  it('reports the peak as well as the average in a two-hour window', () => {
    const result = findBestWorstWindows(hourly([0, 160]))
    expect(result.best).toMatchObject({ averageAqi: 80, peakAqi: 160 })
  })

  it('rejects invalid window lengths', () => {
    expect(() => findBestWorstWindows([], 0)).toThrow()
  })
})

describe('personalized planner', () => {
  const assessment = assessAqi(baseValues)

  it('builds a complete plan with unique IDs and all required fields', () => {
    const plan = buildPlanner({ assessment, hourly: hourly([180, 200, 160, 140]), profile: DEFAULT_PROFILE })
    expect(plan.recommendations.length).toBeGreaterThanOrEqual(6)
    expect(new Set(plan.recommendations.map(item => item.id)).size).toBe(plan.recommendations.length)
    for (const item of plan.recommendations) {
      expect(item.title).toBeTruthy()
      expect(item.action).toBeTruthy()
      expect(item.explanation).toBeTruthy()
      expect(item.environmentalContext).toContain('Estimated CPCB-style model AQI 200')
      expect(item.beneficiaries.length).toBeGreaterThan(0)
      expect(item.limitations).toBeTruthy()
      expect(item.sources.length).toBeGreaterThan(0)
    }
    expect(plan.bestWindow).not.toBeNull()
    expect(plan.contextSummary).toContain('Moderate')
  })

  it('adds school, elderly and outdoor-worker actions only when relevant', () => {
    const plain = buildPlanner({ assessment, hourly: hourly([180, 200]), profile: DEFAULT_PROFILE })
    const tailored = buildPlanner({
      assessment,
      hourly: hourly([180, 200]),
      profile: { ...DEFAULT_PROFILE, children: 2, elderly: 1, outdoorWorker: true },
    })
    expect(plain.recommendations.some(item => item.id === 'school-protection')).toBe(false)
    expect(tailored.recommendations.some(item => item.id === 'school-protection')).toBe(true)
    expect(tailored.recommendations.some(item => item.id === 'elderly-precautions')).toBe(true)
    expect(tailored.recommendations.some(item => item.id === 'outdoor-worker')).toBe(true)
  })

  it('advises closing windows when the estimate is elevated', () => {
    const plan = buildPlanner({ assessment, hourly: hourly([250, 280]), profile: DEFAULT_PROFILE })
    const morning = plan.recommendations.find(item => item.id === 'morning-windows')
    expect(morning?.action.toLowerCase()).toContain('keep windows closed')
  })

  it('advises using a cleaner window when air is good', () => {
    const clean = assessAqi({ ...baseValues, pm25: 20, pm10: 30, no2: 20 })
    const plan = buildPlanner({ assessment: clean, hourly: hourly([40, 45, 30, 35]), profile: DEFAULT_PROFILE })
    const morning = plan.recommendations.find(item => item.id === 'morning-windows')
    expect(morning?.action.toLowerCase()).toContain('cleaner morning window')
  })

  it('never recommends ozone devices and keeps ventilation conditional', () => {
    const plan = buildPlanner({
      assessment,
      hourly: hourly([250, 280]),
      profile: { ...DEFAULT_PROFILE, budget: 'Premium solutions', hasPurifier: false },
    })
    const guidance = plan.recommendations
      .map(item => `${item.action} ${item.explanation}`)
      .join(' ')
      .toLowerCase()
    const allText = `${guidance} ${plan.recommendations.map(item => item.limitations).join(' ')}`.toLowerCase()
    expect(guidance).not.toContain('use ozone')
    expect(guidance).not.toContain('ozone generator is recommended')
    expect(allText).toContain('never use ozone generators')
    const evening = plan.recommendations.find(item => item.id === 'evening-ventilation')
    expect(evening?.action.toLowerCase()).toContain('keep windows closed')
  })

  it('tailors filtration, commute and combustion guidance to saved preferences', () => {
    const tailored = buildPlanner({
      assessment: assessAqi({ ...baseValues, pm25: 400 }),
      hourly: hourly([150, 240, 350]),
      profile: {
        ...DEFAULT_PROFILE,
        hasPurifier: true,
        commute: 'Petrol car',
        cookingFuel: 'Biomass or wood',
      },
    })
    expect(tailored.recommendations.find(item => item.id === 'filtration')?.action).toContain('rated CADR')
    expect(tailored.recommendations.find(item => item.id === 'commute-lower-exposure')?.action).toContain('Replace solo petrol car trips')
    expect(tailored.recommendations.find(item => item.id === 'indoor-source-control')?.action).toContain('every time you cook')
    expect(tailored.recommendations.find(item => item.id === 'outdoor-activity')?.action).toContain('Avoid strenuous outdoor exercise')
  })

  it('selects budget-sensitive purifier advice and alternative commute guidance', () => {
    const freeBudget = buildPlanner({
      assessment,
      hourly: [],
      profile: { ...DEFAULT_PROFILE, budget: 'Free', commute: 'Carpool' },
    })
    expect(freeBudget.recommendations.find(item => item.id === 'filtration')?.action).toContain('Prioritise source control')
    expect(freeBudget.recommendations.find(item => item.id === 'commute-lower-exposure')?.action).toContain('Keep the carpool full')
    expect(freeBudget.recommendations.find(item => item.id === 'morning-windows')?.suggestedTime).toBe('Once a valid reading loads')

    const premiumWalking = buildPlanner({
      assessment,
      hourly: hourly([80, 120]),
      profile: { ...DEFAULT_PROFILE, budget: 'Premium solutions', commute: 'Walking or cycling' },
    })
    expect(premiumWalking.recommendations.find(item => item.id === 'filtration')?.action).toContain('certified HEPA unit')
    expect(premiumWalking.recommendations.find(item => item.id === 'commute-lower-exposure')?.action).toContain('quieter side streets')
  })

  it('uses severity-aware advice for children, older adults and outdoor workers', () => {
    const vulnerable = buildPlanner({
      assessment: assessAqi({ ...baseValues, pm25: 400 }),
      hourly: hourly([330, 350, 320]),
      profile: { ...DEFAULT_PROFILE, children: 1, elderly: 1, outdoorWorker: true },
    })
    expect(vulnerable.recommendations.find(item => item.id === 'school-protection')?.action).toContain('Keep outdoor school travel short')
    expect(vulnerable.recommendations.find(item => item.id === 'elderly-precautions')?.action).toContain('Move errands and walks')
    expect(vulnerable.recommendations.find(item => item.id === 'outdoor-worker')?.action).toContain('Shift strenuous tasks')

    const clear = buildPlanner({
      assessment: assessAqi({ ...baseValues, pm25: 15, pm10: 20, no2: 10 }),
      hourly: hourly([35, 40]),
      profile: { ...DEFAULT_PROFILE, children: 1, elderly: 1, outdoorWorker: true },
    })
    expect(clear.recommendations.find(item => item.id === 'elderly-precautions')?.action).toContain('Normal activity is reasonable')
    expect(clear.recommendations.find(item => item.id === 'outdoor-worker')?.action).toContain('Use the cleaner window')
  })

  it('does not invent an AQI or suggest clean-air ventilation when coverage is insufficient', () => {
    const empty = assessAqi({ pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null, nh3: null })
    const plan = buildPlanner({
      assessment: empty,
      hourly: [],
      profile: { ...DEFAULT_PROFILE, elderly: 1, outdoorWorker: true },
    })
    expect(plan.recommendations.length).toBeGreaterThan(0)
    expect(plan.bestWindow).toBeNull()
    expect(plan.worstWindow).toBeNull()
    expect(plan.contextSummary).toContain('unavailable')
    expect(plan.contextSummary).not.toContain('AQI 0')
    expect(plan.recommendations.find(item => item.id === 'morning-windows')?.action).toContain('Hold off on wide window ventilation')
    expect(plan.recommendations.find(item => item.id === 'outdoor-activity')?.action).toContain('Live AQI is unavailable')
    expect(plan.recommendations.find(item => item.id === 'outdoor-activity')?.action).not.toContain('reasonable for most people')
    expect(plan.recommendations.find(item => item.id === 'elderly-precautions')?.action).toContain('Live AQI is unavailable')
    expect(plan.recommendations.find(item => item.id === 'evening-ventilation')?.action).toContain('Live AQI is unavailable')
    expect(plan.recommendations.find(item => item.id === 'outdoor-worker')?.action).toContain('Live AQI is unavailable')
  })

  it('does not let a low window average conceal a high hourly peak', () => {
    const clean = assessAqi({ ...baseValues, pm25: 15, pm10: 20, no2: 10 })
    const plan = buildPlanner({ assessment: clean, hourly: hourly([0, 160]), profile: DEFAULT_PROFILE })
    expect(plan.bestWindow?.averageAqi).toBe(80)
    expect(plan.bestWindow?.peakAqi).toBe(160)
    expect(plan.recommendations.find(item => item.id === 'morning-windows')?.action).toContain('Keep windows closed')
  })

  it('does not treat a severe forecast window as safe even if the current reading is low', () => {
    const clean = assessAqi({ ...baseValues, pm25: 15, pm10: 20, no2: 10 })
    const plan = buildPlanner({ assessment: clean, hourly: hourly([420, 440]), profile: DEFAULT_PROFILE })
    expect(plan.recommendations.find(item => item.id === 'morning-windows')?.action).toContain('Keep windows closed')
    expect(plan.recommendations.find(item => item.id === 'outdoor-activity')?.action).toContain('Avoid strenuous outdoor exercise')
  })



  it('maps categories to readable section titles', () => {
    expect(recommendationTitle('school')).toBe('School and children')
    expect(recommendationTitle('night')).toBe('Night-time environment')
  })
})
