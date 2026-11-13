import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  about,
  backendSkills,
  contacts,
  frontendSkills,
  projects,
} from '../../app/content'
import type { LocalizedString } from '../../app/content/types'

const readJson = (path: string) =>
  JSON.parse(
    readFileSync(new URL(path, import.meta.url), 'utf8'),
  ) as Record<string, unknown>

const en = readJson('../../i18n/locales/en.json')
const ru = readJson('../../i18n/locales/ru.json')

const keyPaths = (value: unknown, prefix = ''): string[] => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return [prefix]
  }

  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key),
  )
}

const localizedValues = (value: LocalizedString) => [value.en, value.ru]

describe('i18n locales', () => {
  it('have the same keys', () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(ru).sort())
  })

  it('do not contain empty strings', () => {
    for (const locale of [en, ru]) {
      for (const path of keyPaths(locale)) {
        const value = path
          .split('.')
          .reduce<unknown>(
            (current, key) => (current as Record<string, unknown>)[key],
            locale,
          )
        expect(value, path).not.toBe('')
      }
    }
  })
})

describe('content', () => {
  it('has both locale values for every localized field', () => {
    const values = [
      ...Object.values(about),
      ...projects.flatMap((project) => [project.role, project.description]),
    ]

    for (const value of values) {
      for (const localized of localizedValues(value)) {
        expect(typeof localized).toBe('string')
        expect(localized.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('keeps the approved project order and hashes', () => {
    expect(projects.map((project) => project.hash)).toEqual([
      'a3f9c21',
      '7b20e4d',
      'c58d1fa',
      '19e6b03',
      'e4a7d95',
      '02bc8f6',
    ])
  })

  it('has launch-ready project descriptions and images', () => {
    for (const project of projects) {
      expect(project.description.en).not.toBe('OWNER-TODO')
      expect(project.description.ru).not.toBe('OWNER-TODO')
      expect(project.images.length).toBeGreaterThan(0)
      expect(project.name.length).toBeGreaterThan(0)
      expect(project.stack.length).toBeGreaterThan(0)
      expect(project.demo || project.code).toBeTruthy()
    }
  })

  it('has non-empty contacts', () => {
    expect(contacts.email).toContain('@')
    expect(contacts.github).toMatch(/^https:\/\//)
    expect(contacts.habr).toMatch(/^https:\/\//)
  })

  it('has non-empty skill groups', () => {
    for (const group of [...frontendSkills, ...backendSkills]) {
      expect(group.label.length).toBeGreaterThan(0)
      expect(group.items.length).toBeGreaterThan(0)
      for (const item of group.items) {
        expect(item.length).toBeGreaterThan(0)
      }
    }
  })
})
