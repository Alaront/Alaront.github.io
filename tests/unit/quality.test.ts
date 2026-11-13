import { describe, expect, it } from 'vitest'
import { detectQuality } from '../../app/scene/core/renderer'

describe('quality detection', () => {
  it('uses low quality for weak CPUs and small high-DPR screens', () => {
    expect(
      detectQuality({ hardwareConcurrency: 4, width: 1200, devicePixelRatio: 1 }),
    ).toBe('low')
    expect(
      detectQuality({ hardwareConcurrency: 8, width: 390, devicePixelRatio: 2 }),
    ).toBe('low')
  })

  it('keeps high quality for desktop-class devices', () => {
    expect(
      detectQuality({ hardwareConcurrency: 8, width: 1904, devicePixelRatio: 1 }),
    ).toBe('high')
    expect(
      detectQuality({ hardwareConcurrency: 12, width: 1440, devicePixelRatio: 2 }),
    ).toBe('high')
  })
})
