import type { Monitor } from '../context'

export const BOOT_DURATION = 700
export const CLOSING_DURATION = 400

const LED_COLORS = {
  on: 0x6bff9e,
  boot: 0x6bff9e,
  noise: 0xffb347,
  closing: 0x3a1414,
  off: 0x3a1414,
} as const

export function toggle(monitor: Monitor, now: number): void {
  if (
    monitor.state === 'on' ||
    monitor.state === 'noise' ||
    monitor.state === 'boot'
  ) {
    monitor.texture.capture()
    monitor.state = 'closing'
  } else if (monitor.kind === 'content') {
    monitor.state = 'boot'
  } else {
    monitor.state = 'noise'
  }

  monitor.t0 = now
  monitor.pressedAt = now
  monitor.texture.markDirty()
}

export function tick(monitor: Monitor, now: number): void {
  if (monitor.state === 'closing' && now - monitor.t0 >= CLOSING_DURATION) {
    monitor.state = 'off'
    monitor.texture.markDirty()
  } else if (monitor.state === 'boot' && now - monitor.t0 >= BOOT_DURATION) {
    monitor.state = 'on'
    monitor.texture.markDirty()
  }
}

export function onArrive(monitor: Monitor, now: number): boolean {
  if (monitor.kind !== 'content' || monitor.autoPowered) return false

  monitor.autoPowered = true
  if (monitor.state === 'off') {
    toggle(monitor, now)
    return true
  }

  return false
}

export function ledColor(monitor: Monitor, time: number): number {
  if (
    monitor.kind === 'content' &&
    monitor.state === 'off' &&
    Math.sin(time * 0.005) > 0
  ) {
    return 0xaa3a3a
  }

  return LED_COLORS[monitor.state]
}
