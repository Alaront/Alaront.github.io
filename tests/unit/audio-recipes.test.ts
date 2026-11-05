import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createRecipes } from '../../app/scene/audio/recipes'
import { mulberry32 } from '../../app/scene/audio/random'
import type { SoundSink } from '../../app/scene/audio/engine'

interface RecordedEvent {
  k: 'osc' | 'noise'
  type: string
  f1?: number
  f2?: number
  du: number
  v: number
  w: number
  f?: number
  q?: number
}

interface SoundsFixture {
  sounds: Record<string, { events: RecordedEvent[] }>
}

const fixture = JSON.parse(
  readFileSync(new URL('../fixtures/sounds.json', import.meta.url), 'utf8'),
) as SoundsFixture

const recipes = {
  'ui-click': 'uiClick',
  'ui-key': 'uiKey',
  'ui-ding': 'uiDing',
  'monitor-on': 'monitorOn',
  'monitor-off': 'monitorOff',
  'prop-tower': 'tower',
  'prop-chair': 'chair',
  'prop-keyboard': 'kbd',
  'prop-mouse': 'mouse',
  'prop-mug': 'mug',
  'prop-lamp-off': 'lampOff',
  'prop-lamp-on': 'lampOn',
  'prop-tapes': 'tapes',
  'prop-extinguisher': 'ext',
  'prop-clock': 'clock',
  'prop-sign': 'sign',
} as const

const expectClose = (
  actual: unknown,
  expected: unknown,
  path: string,
): void => {
  if (typeof actual === 'number' && typeof expected === 'number') {
    expect(
      Math.abs(actual - expected),
      `${path}: ${actual} vs ${expected}`,
    ).toBeLessThanOrEqual(1e-9)
    return
  }

  if (Array.isArray(actual) && Array.isArray(expected)) {
    expect(actual.length, `${path}: length`).toBe(expected.length)
    actual.forEach((value, index) => {
      expectClose(value, expected[index], `${path}[${index}]`)
    })
    return
  }

  if (actual && expected && typeof actual === 'object' && typeof expected === 'object') {
    const actualRecord = actual as Record<string, unknown>
    const expectedRecord = expected as Record<string, unknown>
    expect(
      Object.keys(actualRecord).sort(),
      `${path}: keys`,
    ).toEqual(Object.keys(expectedRecord).sort())
    for (const key of Object.keys(expectedRecord)) {
      expectClose(actualRecord[key], expectedRecord[key], `${path}.${key}`)
    }
    return
  }

  expect(actual, path).toBe(expected)
}

describe('audio recipes golden test', () => {
  for (const [fixtureName, recipeName] of Object.entries(recipes)) {
    it(`${fixtureName} matches sounds.json`, () => {
      const events: RecordedEvent[] = []
      const sink: SoundSink = {
        blip: (type, f1, f2, du, v, w = 0) => {
          events.push({ k: 'osc', type, f1, f2, du, v, w })
        },
        noiseBurst: (du, v, f, q, type, w = 0) => {
          events.push({ k: 'noise', du, v, f, q, type, w })
        },
      }
      const random = mulberry32(1234)
      const allRecipes = createRecipes(sink, random)
      allRecipes[recipeName]()

      expectClose(events, fixture.sounds[fixtureName]!.events, fixtureName)
    })
  }
})
