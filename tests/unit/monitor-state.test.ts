import { describe, expect, it } from 'vitest'
import type { Monitor } from '../../app/scene/context'
import {
  BOOT_DURATION,
  CLOSING_DURATION,
  onArrive,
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
    texture: {
      capture: () => undefined,
      markDirty: () => undefined,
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
})
