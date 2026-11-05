import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  runSudoCommand,
  runTerminalCommand,
  sudoPassword,
  terminalCommands,
  wrapTerminalLine,
  type TerminalContext,
} from '../../app/content/terminal'

const en = JSON.parse(
  readFileSync(new URL('../../i18n/locales/en.json', import.meta.url), 'utf8'),
) as Record<string, unknown>
const ru = JSON.parse(
  readFileSync(new URL('../../i18n/locales/ru.json', import.meta.url), 'utf8'),
) as Record<string, unknown>

const resolve = (
  messages: Record<string, unknown>,
  key: string,
): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (current, part) =>
        (current as Record<string, unknown> | undefined)?.[part],
      messages,
    )

  if (typeof value !== 'string') throw new Error(`Missing message: ${key}`)
  return value
}

const translate = (messages: Record<string, unknown>) => {
  return (key: string, params?: Record<string, unknown>) =>
    resolve(messages, key)
      .replace(/\{'\|'\}/g, '|')
      .replace(/\{(\w+)\}/g, (_match, name: string) =>
        String(params?.[name] ?? `{${name}}`),
      )
}

const context = (
  locale: 'en' | 'ru',
  overrides: Partial<TerminalContext> = {},
): TerminalContext => ({
  t: translate(locale === 'en' ? en : ru),
  muted: false,
  theme: 'green',
  history: ['help', 'pwd'],
  now: new Date('2026-11-05T12:00:00Z'),
  random: () => 0,
  ...overrides,
})

const allInputs = [
  'help',
  'ls',
  'cd',
  'pwd',
  'whoami',
  'cat about.txt',
  'echo hello',
  'clear',
  'date',
  'uname',
  'history',
  'man alexander',
  'sudo',
  'rm',
  'ping',
  'top',
  'ssh',
  'git status',
  'npm install',
  'node',
  'vim',
  'exit',
  'neofetch',
  'projects',
  'frontend',
  'backend',
  'contact',
  'theme',
  'sound',
  'coffee',
  'cowsay',
  'fortune',
  'apt moo',
  'sl',
  'docker ps',
  'shutdown now',
  'dd if=/dev/zero of=/dev/sda',
  'lang',
  'matrix',
  'hello',
  'hi',
]

describe('terminal commands', () => {
  it('has at least 30 commands', () => {
    expect(Object.keys(terminalCommands).length).toBeGreaterThanOrEqual(30)
  })

  for (const locale of ['en', 'ru'] as const) {
    it(`runs every command without empty output on ${locale}`, () => {
      for (const input of allInputs) {
        const result = runTerminalCommand(input, context(locale))
        expect(Array.isArray(result.lines), input).toBe(true)
        if (input !== 'clear' && input !== 'sudo') {
          expect(result.lines.length, input).toBeGreaterThan(0)
        }
        for (const line of result.lines) {
          expect(typeof line, input).toBe('string')
        }
      }
    })
  }

  it('handles parameterized branches', () => {
    const ctx = context('en')
    expect(runTerminalCommand('cat about.txt', ctx).lines[0]).toContain(
      'Front-end developer',
    )
    expect(runTerminalCommand('cat nope', ctx).lines[0]).toContain('No such')
    expect(runTerminalCommand('man', ctx).lines[0]).toContain('manual page')
    expect(runTerminalCommand('man nope', ctx).lines[0]).toContain(
      'No manual entry',
    )
    expect(runTerminalCommand('git log', ctx).effects).toEqual([
      { type: 'goto', screen: 'pl' },
    ])
    expect(runTerminalCommand('git nope', ctx).lines[0]).toContain('try status')
    expect(runTerminalCommand('npm i', ctx).lines).toHaveLength(2)
    expect(runTerminalCommand('npm nope', ctx).lines[0]).toContain('npm install')
    expect(runTerminalCommand('sudo hire-me', ctx).effects).toEqual([
      { type: 'sudo', args: ['hire-me'] },
    ])
    expect(runTerminalCommand('sudo', ctx).effects).toEqual([
      { type: 'sudo', args: [] },
    ])
    expect(sudoPassword).toBe('warrior4321')
    expect(runSudoCommand(['hire-me'], ctx).effects).toEqual([
      { type: 'goto', screen: 'ct' },
    ])
    expect(runSudoCommand([], ctx).lines[0]).toContain('root access')
    expect(runSudoCommand(['rm', '-rf', '/'], ctx).effects).toEqual([
      { type: 'brick' },
    ])
    expect(runSudoCommand(['dd', 'if=/dev/zero', 'of=/dev/sda'], ctx).effects).toEqual([
      { type: 'brick' },
    ])
    expect(runSudoCommand(['reboot'], ctx).effects).toEqual([
      { type: 'reboot' },
    ])
    expect(runSudoCommand(['make', 'me', 'a', 'sandwich'], ctx).lines[0]).toBe(
      'Okay.',
    )
    expect(runSudoCommand(['su'], ctx).lines[0]).toContain('root')
    expect(runSudoCommand(['ls'], ctx).lines).toEqual(
      runTerminalCommand('ls', ctx).lines,
    )
    expect(runSudoCommand(['whoami'], ctx).lines[0]).toBe('root')
    expect(runSudoCommand(['nope'], ctx).lines[0]).toContain(
      'sudo: nope: command not found',
    )
    expect(runTerminalCommand('shutdown now', ctx).effects).toEqual([
      { type: 'reboot' },
    ])
    expect(runTerminalCommand('dd if=/dev/zero of=/dev/sda', ctx).effects).toEqual([
      { type: 'brick' },
    ])
    expect(runTerminalCommand(':(){ :|:& };:', ctx).effects).toEqual([
      { type: 'freeze' },
    ])
    expect(runTerminalCommand('apt moo', ctx).lines.length).toBeGreaterThan(1)
    expect(runTerminalCommand('sl', ctx).lines[0]).toContain('====')
    expect(runTerminalCommand('docker ps', ctx).lines[0]).toContain('CONTAINER')
    expect(runTerminalCommand('rm -rf /', ctx).effects).toEqual([
      { type: 'glitch' },
    ])
    expect(runTerminalCommand('rm', ctx).lines[0]).toContain('remove what')
    expect(runTerminalCommand('theme', ctx).effects).toEqual([
      { type: 'theme', value: 'amber' },
    ])
    expect(runTerminalCommand('theme green', ctx).effects).toEqual([
      { type: 'theme', value: 'green' },
    ])
    expect(runTerminalCommand('theme blue', ctx).lines[0]).toContain(
      'theme [green|amber]',
    )
    expect(runTerminalCommand('sound off', ctx).effects).toEqual([
      { type: 'sound', value: 'off' },
    ])
    expect(runTerminalCommand('sound on', { ...ctx, muted: true }).effects).toEqual([
      { type: 'sound', value: 'on' },
    ])
    expect(runTerminalCommand('sound bad', ctx).lines[0]).toContain(
      'sound [on|off]',
    )
    expect(runTerminalCommand('lang ru', ctx).effects).toEqual([
      { type: 'lang', value: 'ru' },
    ])
    expect(runTerminalCommand('lang', ctx).effects).toEqual([
      { type: 'lang', value: 'en' },
    ])
    expect(runTerminalCommand('coffee', ctx).effects).toEqual([
      { type: 'ding' },
    ])
    expect(runTerminalCommand('matrix', ctx).effects).toEqual([
      { type: 'matrix' },
    ])
    expect(runTerminalCommand('clear', ctx).effects).toEqual([
      { type: 'clear' },
    ])
  })

  it('uses history and fortune RNG', () => {
    const ctx = context('en', { random: () => 0.99 })
    expect(runTerminalCommand('history', ctx).lines).toHaveLength(2)
    expect(runTerminalCommand('fortune', ctx).lines[0]).toContain('Code never')
    expect(runTerminalCommand('fortune', context('en')).lines[0]).toContain(
      'A bug fixed',
    )
    expect(runTerminalCommand('cowsay', context('en')).lines[0]).toContain('moo')
  })

  it('reports unknown commands in both locales', () => {
    expect(runTerminalCommand('nope', context('en')).lines[0]).toContain(
      'command not found',
    )
    expect(runTerminalCommand('nope', context('ru')).lines[0]).toContain(
      'команда не найдена',
    )
  })

  it('does not leave unescaped plural separators in locale messages', () => {
    for (const messages of [en, ru]) {
      const walk = (value: unknown) => {
        if (typeof value === 'string') {
          expect(value.replace(/\{'\|'\}/g, '')).not.toContain('|')
        } else if (value && typeof value === 'object') {
          Object.values(value).forEach(walk)
        }
      }
      walk(messages)
    }
  })

  it('wraps long lines at 64 characters', () => {
    const wrapped = wrapTerminalLine('word '.repeat(20).trim())
    expect(wrapped.length).toBeGreaterThan(1)
    expect(wrapped.every((line) => line.length <= 64)).toBe(true)
  })
})
