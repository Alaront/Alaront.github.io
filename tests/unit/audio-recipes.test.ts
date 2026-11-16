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
  'retro-hdd': 'retroHdd',
  'retro-chime': 'retroChime',
} as const

const knocks = [
  ['knock-1', 1],
  ['knock-2', 2],
  ['knock-3', 3],
] as const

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

const renderRecipe = (
  recipe: (recipes: ReturnType<typeof createRecipes>) => void,
): RecordedEvent[] => {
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
  recipe(allRecipes)
  return events
}

describe('audio recipes golden test', () => {
  for (const [fixtureName, recipeName] of Object.entries(recipes)) {
    it(`${fixtureName} matches sounds.json`, () => {
      const events = renderRecipe((allRecipes) => allRecipes[recipeName]())
      expectClose(events, fixture.sounds[fixtureName]!.events, fixtureName)
    })
  }

  for (const [fixtureName, count] of knocks) {
    it(`${fixtureName} matches sounds.json`, () => {
      const events = renderRecipe((allRecipes) => allRecipes.knock(count))
      expectClose(events, fixture.sounds[fixtureName]!.events, fixtureName)
    })
  }

  it('gives the third knock more layers than the first two', () => {
    const first = renderRecipe((allRecipes) => allRecipes.knock(1))
    const second = renderRecipe((allRecipes) => allRecipes.knock(2))
    const third = renderRecipe((allRecipes) => allRecipes.knock(3))
    expect([first.length, second.length, third.length]).toEqual([3, 3, 5])
  })
})
