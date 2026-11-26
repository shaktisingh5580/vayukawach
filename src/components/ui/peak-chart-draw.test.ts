import { describe, expect, it, vi } from 'vitest'
import { drawPeakFrame } from './peak-chart-draw'
import { buildCurve, frameAt } from './peak-chart-math'

describe('peak-chart-draw', () => {
  it('draws a frame onto a 2d canvas context without throwing', () => {
    const ctx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      arcTo: vi.fn(),
      closePath: vi.fn(),
      clip: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D
    const dummyCanvas = document.createElement('canvas')

    expect(() =>
      drawPeakFrame({
        ctx,
        canvas: dummyCanvas,
        field: dummyCanvas,
        bright: dummyCanvas,
        grid: dummyCanvas,
        halo: dummyCanvas,
        dpr: 1,
        u: 0.7,
        bx: 10,
        by: 10,
        t: 2,
        tLand: () => 1,
        frame: frameAt(2, 0),
        reduce: false,
        curve: buildCurve([20, 80, 50]),
        from: null,
        morph: 1,
        hoverX: 100,
        hoverMix: 0,
        suffix: '',
        readRef: null,
        readValRef: null,
        readLabRef: null,
      }),
    ).not.toThrow()
  })
})
