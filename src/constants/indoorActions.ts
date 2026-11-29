/**
 * Budget-tiered indoor air-quality measures and explicit safety exclusions.
 * Prioritizes source control and warns against ozone generators or unsafe DIY filters.
 */
import type { BudgetBand } from '../types'

export interface IndoorAction {
  title: string
  timing: string
  detail: string
  benefit: string
  limitation: string
  minBudget: BudgetBand
}

export const INDOOR_ACTIONS: IndoorAction[] = [
  {
    title: 'Damp-dust and mop instead of dry sweeping',
    timing: 'Today, then 2–3 times a week',
    detail: 'Use a damp cloth and mop to remove settled dust without resuspending it. Vacuum with a sealed HEPA filter if available.',
    benefit: 'Reduces resuspended indoor particles at no purchase cost.',
    limitation: 'Does not remove gases or eliminate outdoor ingress; cleaning products can add their own emissions.',
    minBudget: 'Free',
  },
  {
    title: 'Run the kitchen exhaust every time you cook',
    timing: 'During cooking and for a few minutes after',
    detail: 'Vent cooking emissions outdoors. Avoid indoor smoking, incense and unnecessary combustion.',
    benefit: 'Targets a major indoor particle source, especially with gas, biomass or mixed cooking.',
    limitation: 'Exhaust effectiveness depends on ducting and make-up air; it can pull in outdoor air if the home is sealed.',
    minBudget: 'Free',
  },
  {
    title: 'Fix obvious leaks and keep filters clean',
    timing: 'This week',
    detail: 'Seal obvious draughts around windows and doors where safe, and clean or replace purifier filters on the manufacturer schedule.',
    benefit: 'Improves filtration performance and reduces avoidable particle ingress.',
    limitation: 'Do not seal combustion appliances or block required ventilation. Avoid unsafe DIY electrical work.',
    minBudget: 'Under ₹1,500',
  },
  {
    title: 'Choose a certified HEPA unit sized to the room',
    timing: 'Before purchase',
    detail: 'Compare the rated CADR with the room target below, check filter replacement cost and noise, and place the unit where air can circulate.',
    benefit: 'Correctly sized HEPA filtration can lower indoor particulate concentrations.',
    limitation: 'No exact indoor PM2.5 reduction is claimed without an indoor sensor or validated model. Ozone generators are never recommended.',
    minBudget: '₹1,500–₹12,000',
  },
  {
    title: 'Plan filtration, placement and maintenance as a system',
    timing: 'Ongoing',
    detail: 'Use a certified HEPA unit close to the breathing zone, keep doors and windows closed during high outdoor pollution, and budget for genuine replacement filters.',
    benefit: 'Sustained filtration performance rather than a one-off purchase.',
    limitation: 'Performance falls if filters are clogged or the unit is undersized. Filtration is not a substitute for source control.',
    minBudget: 'Premium solutions',
  },
]
