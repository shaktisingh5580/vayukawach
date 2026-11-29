import type { PollutionState } from './airRisk'

/** Household guidance does not infer that unknown or relatively lower AQI is safe. */
export function familyGuidance(risk: PollutionState) {
  if (risk === 'unavailable') {
    const precaution = 'AQI or forecast coverage is unavailable. Prefer indoor activity where practical and recheck reliable readings before outdoor exertion.'
    return {
      children: precaution + ' Follow school guidance.',
      elderly: precaution + ' Follow existing care plans.',
      worker: 'AQI or forecast coverage is unavailable. Take breaks in a cleaner indoor area and discuss exposure controls with your employer.',
      respiratory: precaution + ' Follow your clinician’s plan if symptoms change.',
      cardiovascular: precaution + ' Follow your clinician’s advice.',
    }
  }
  if (risk === 'very_high' || risk === 'severe') {
    return {
      children: 'Keep outdoor school travel short, move strenuous games indoors, and follow school guidance. A well-fitting particulate respirator can be used for essential travel if local guidance allows; it should not replace reducing exposure.',
      elderly: 'Avoid strenuous outdoor exertion and postpone nonessential outdoor errands. Keep current care plans accessible.',
      worker: 'Shift strenuous tasks away from higher pollution where possible, take breaks in a cleaner indoor area, and discuss exposure controls with your employer.',
      respiratory: 'Minimise outdoor exposure, follow existing care plans, and seek medical care for severe breathlessness or chest pain. VayuKawach does not diagnose or prescribe.',
      cardiovascular: 'Avoid outdoor exertion and follow your clinician’s advice. Seek urgent care for chest pain or severe shortness of breath.',
    }
  }
  if (risk === 'elevated') {
    return {
      children: 'Keep outdoor play flexible and avoid busy roads at drop-off and pick-up. Recheck actual readings before travel.',
      elderly: 'Reduce prolonged outdoor exertion, postpone nonessential errands, and keep existing care plans accessible.',
      worker: 'Shift strenuous tasks away from higher pollution, take breaks in a cleaner indoor area, and discuss exposure controls with your employer.',
      respiratory: 'Reduce prolonged outdoor exertion. Follow your clinician’s plan if symptoms change.',
      cardiovascular: 'Keep outdoor exertion light and recheck current air quality. Follow your clinician’s advice.',
    }
  }
  return {
    children: 'Normal outdoor activity is reasonable when current readings remain low. Prefer quieter routes and keep an eye on the hourly forecast.',
    elderly: 'Normal activity is reasonable. Prefer quieter routes, especially with existing heart or lung conditions.',
    worker: 'Recheck the cleaner forecast window before strenuous tasks and keep water and breaks available.',
    respiratory: 'Continue usual activity as appropriate, but reduce exertion if you notice coughing or wheezing.',
    cardiovascular: 'Normal activity is generally reasonable; reduce intensity if you feel unwell.',
  }
}
