import { describe, expect, it } from 'vitest'
import type { Monitor } from '../../app/scene/context'
import {
  BOOT_DURATION,
  CLOSING_DURATION,
  DARK_DURATION,
  RETRO_BOOT_DURATION,
  ledColor,
  onArrive,
  retroToggle,
  tick,
  toggle,
} from '../../app/scene/screens/state'

const createMonitor = (
  kind: Monitor['kind'] = 'content',
  state: Monitor['state'] = 'off',
): Monitor =>
  ({
    kind,
    state,
    t0: 0,
    pressedAt: -1e9,
    autoPowered: false,
    next: null,
    texture: {
      capture: () => undefined,
      markDirty: () => undefined,
      t0: 0,
    },
  }) as unknown as Monitor

describe('monitor state machine', () => {
  it('boots a content monitor and turns it on after 700ms', () => {
    const monitor = createMonitor('content', 'off')
    toggle(monitor, 100)
    expect(monitor.state).toBe('boot')
    expect(monitor.t0).toBe(100)
    expect(monitor.pressedAt).toBe(100)

    tick(monitor, 100 + BOOT_DURATION - 1)
    expect(monitor.state).toBe('boot')
    tick(monitor, 100 + BOOT_DURATION)
    expect(monitor.state).toBe('on')
  })

  it('closes a content monitor and turns it off after 400ms', () => {
    const monitor = createMonitor('content', 'on')
    toggle(monitor, 500)
    expect(monitor.state).toBe('closing')
    tick(monitor, 500 + CLOSING_DURATION)
    expect(monitor.state).toBe('off')
  })

  it('treats a click during closing as a click on an off monitor', () => {
    const content = createMonitor('content', 'closing')
    toggle(content, 200)
    expect(content.state).toBe('boot')

    const decor = createMonitor('noise', 'closing')
    toggle(decor, 200)
    expect(decor.state).toBe('noise')
  })

  it('toggles decorative monitors between off and noise', () => {
    const monitor = createMonitor('noise', 'off')
    toggle(monitor, 10)
    expect(monitor.state).toBe('noise')
    toggle(monitor, 20)
    expect(monitor.state).toBe('closing')
    tick(monitor, 20 + CLOSING_DURATION)
    expect(monitor.state).toBe('off')
  })

  it('auto-powers only the first time a content monitor is reached', () => {
    const monitor = createMonitor('content', 'off')
    expect(onArrive(monitor, 100)).toBe(true)
    expect(monitor.state).toBe('boot')
    expect(monitor.autoPowered).toBe(true)

    monitor.state = 'off'
    expect(onArrive(monitor, 200)).toBe(false)
    expect(monitor.state).toBe('off')
  })

  it('does not auto-power decorative monitors', () => {
    const monitor = createMonitor('noise', 'off')
    expect(onArrive(monitor, 100)).toBe(false)
    expect(monitor.autoPowered).toBe(false)
  })

  it('runs the retro sequence as closing > dark > retroBoot > retro', () => {
    const monitor = createMonitor('content', 'on')
    expect(retroToggle(monitor, 1000)).toBe('retro')
    expect(monitor.state).toBe('closing')
    expect(monitor.next).toBe('retro')

    expect(tick(monitor, 1000 + CLOSING_DURATION)).toBeNull()
    expect(monitor.state).toBe('dark')
    expect(monitor.next).toBeNull()

    expect(tick(monitor, 1000 + CLOSING_DURATION + 1)).toBeNull()
    expect(tick(monitor, 1000 + CLOSING_DURATION + DARK_DURATION)).toBe(
      'retroBoot',
    )
    expect(monitor.state).toBe('retroBoot')

    expect(
      tick(
        monitor,
        1000 + CLOSING_DURATION + DARK_DURATION + RETRO_BOOT_DURATION,
      ),
    ).toBe('retro')
    expect(monitor.state).toBe('retro')
  })

  it('turns off a monitor immediately after three knocks when it is off', () => {
    const monitor = createMonitor('noise', 'off')
    expect(retroToggle(monitor, 50)).toBe('dark')
    expect(monitor.state).toBe('dark')
    expect(monitor.next).toBeNull()
  })

  it('returns from retro to normal content or noise', () => {
    const content = createMonitor('content', 'retro')
    expect(retroToggle(content, 100)).toBe('normal')
    expect(content.state).toBe('closing')
    expect(tick(content, 100 + CLOSING_DURATION)).toBe('monitorOn')
    expect(content.state).toBe('boot')
    tick(content, 100 + CLOSING_DURATION + BOOT_DURATION)
    expect(content.state).toBe('on')

    const decor = createMonitor('noise', 'retro')
    expect(retroToggle(decor, 100)).toBe('normal')
    tick(decor, 100 + CLOSING_DURATION)
    expect(decor.state).toBe('noise')
  })

  it('cancels the retro sequence from the power button', () => {
    const monitor = createMonitor('content', 'retro')
    toggle(monitor, 100)
    expect(monitor.state).toBe('closing')
    expect(monitor.next).toBeNull()
    tick(monitor, 100 + CLOSING_DURATION)
    expect(monitor.state).toBe('off')

    const booting = createMonitor('content', 'dark')
    expect(retroToggle(booting, 10)).toBeNull()
    expect(booting.state).toBe('dark')
    toggle(booting, 20)
    expect(booting.state).toBe('closing')
    tick(booting, 20 + CLOSING_DURATION)
    expect(booting.state).toBe('off')
  })

  it('ignores retro toggles while closing, dark or retroBoot', () => {
    for (const state of ['closing', 'dark', 'retroBoot'] as const) {
      const monitor = createMonitor('content', state)
      expect(retroToggle(monitor, 100)).toBeNull()
      expect(monitor.state).toBe(state)
    }
  })

  it('uses green LEDs for the retro states and dark red for dark', () => {
    expect(ledColor(createMonitor('content', 'retroBoot'), 0)).toBe(0x6bff9e)
    expect(ledColor(createMonitor('content', 'retro'), 0)).toBe(0x6bff9e)
    expect(ledColor(createMonitor('content', 'dark'), 0)).toBe(0x3a1414)
  })
})
