import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { AiBrief } from '../../types'
import { requestAiBrief, type PlanRequest } from '../../services/planService'
import { SourceLinks } from '../SourceLinks'

export function AiBriefPanel({ request }: { request: PlanRequest }) {
  const [brief, setBrief] = useState<AiBrief | null>(null)
  const [briefLoading, setBriefLoading] = useState(false)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  async function generateBrief() {
    controller.current?.abort()
    const operation = new AbortController()
    controller.current = operation
    setBriefLoading(true)
    const result = await requestAiBrief(request, operation.signal)
    if (!operation.signal.aborted) {
      setBrief(result)
      setBriefLoading(false)
    }
  }

  let buttonLabel = brief ? 'Regenerate brief' : 'Generate brief'
  if (briefLoading) buttonLabel = 'Working…'

  return (
      <section className="brief-card" aria-labelledby="brief-heading">
        <div className="card-heading">
          <div>
            <small>OPTIONAL GEMINI BRIEF</small>
            <h2 id="brief-heading">AI daily brief</h2>
          </div>
          <button type="button" className="secondary-button" onClick={generateBrief} disabled={briefLoading}>
            <Sparkles size={16} aria-hidden="true" /> {buttonLabel}
          </button>
        </div>
        {brief === null && (
          <p className="empty-copy">
            Add a short, validated explanation based on the same provider data. The plan above already works without
            it, and the AI never calculates AQI or emission numbers.
          </p>
        )}
        {brief?.source === 'unavailable' && (
          <p className="empty-copy" role="status">{brief.reason ?? 'AI brief is unavailable. The deterministic plan remains active.'}</p>
        )}
        {brief?.source === 'gemini' && (
          <>
            {brief.greeting && <p className="brief-greeting">{brief.greeting}</p>}
            <div className="brief-sections">
              {brief.sections.map(section => (
                <div key={section.title}>
                  <h3>{section.title}</h3>
                  <p>{section.guidance}</p>
                </div>
              ))}
            </div>
            {brief.sources.length > 0 && <p className="data-note"><SourceLinks sources={brief.sources} prefix="Sources: " /></p>}
            <p className="data-note">AI explanations are validated for shape and length, but they are not a substitute for the deterministic plan or medical advice.</p>
          </>
        )}
      </section>
  )
}
