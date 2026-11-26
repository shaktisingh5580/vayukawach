import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AqiGauge } from './AqiGauge'

describe('AqiGauge', () => {
  it('renders decorative aria-hidden gauge for numeric and null AQI', () => {
    const { container } = render(
      <div>
        <AqiGauge aqi={180} />
        <AqiGauge aqi={null} />
      </div>,
    )
    const gauges = container.querySelectorAll('.aqi-gauge')
    expect(gauges).toHaveLength(2)
    expect(gauges[0]).toHaveAttribute('aria-hidden', 'true')
  })
})
