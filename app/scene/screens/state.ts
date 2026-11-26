import type { Monitor, MonitorState } from '../context'
import {
  BOOT_DURATION,
  CLOSING_DURATION,
  DARK_DURATION,
  RETRO_BOOT_DURATION,
} from './constants'

export {
  BOOT_DURATION,
  CLOSING_DURATION,
  DARK_DURATION,
  KNOCK_GAP,
  KNOCKS,
  RETRO_BOOT_DURATION,
  RETRO_CHIME_DELAY,
  RETRO_HDD_DELAYS,
  SHAKE_DURATION,
} from './constants'

export type MonitorTickEvent =
  | 'monitorOn'
  | 'retroBoot'
  | 'retro'
  | null

export type RetroToggleResult = 'retro' | 'normal' | 'dark' | null

const LED_COLORS: Record<MonitorState, number> = {
  on: 0x6bff9e,
  boot: 0x6bff9e,
  noise: 0xffb347,
  closing: 0x3a1414,
  off: 0x3a1414,
  dark: 0x3a1414,
  retroBoot: 0x6bff9e,
  retro: 0x6bff9e,
}

const enter = (monitor: Monitor, state: MonitorState, now: number): void => {
  monitor.state = state
  monitor.t0 = now
  monitor.texture.t0 = now
  monitor.texture.markDirty()
}

const capture = (monitor: Monitor): void => {
  monitor.texture.capture()
}

const isPowered = (state: MonitorState): boolean =>
  state === 'on' ||
  state === 'noise' ||
  state === 'boot' ||
  state === 'dark' ||
  state === 'retroBoot' ||
  state === 'retro'

export function toggle(monitor: Monitor, now: number): void {
  if (isPowered(monitor.state)) {
    capture(monitor)
    monitor.next = null
    enter(monitor, 'closing', now)
  } else if (monitor.kind === 'content') {
    monitor.next = null
    enter(monitor, 'boot', now)
  } else {
    monitor.next = null
    enter(monitor, 'noise', now)
  }

  monitor.pressedAt = now
}

export function retroToggle(monitor: Monitor, now: number): RetroToggleResult {
  if (
    monitor.state === 'closing' ||
    monitor.state === 'dark' ||
    monitor.state === 'retroBoot'
  ) {
    return null
  }

  if (monitor.state === 'retro') {
    capture(monitor)
    monitor.next = 'normal'
    enter(monitor, 'closing', now)
    return 'normal'
  }

  if (monitor.state === 'off') {
    monitor.next = null
    enter(monitor, 'dark', now)
    return 'dark'
  }

  capture(monitor)
  monitor.next = 'retro'
  enter(monitor, 'closing', now)
  return 'retro'
}

export function tick(monitor: Monitor, now: number): MonitorTickEvent {
  let event: MonitorTickEvent = null

  if (monitor.state === 'closing' && now - monitor.t0 >= CLOSING_DURATION) {
    const next = monitor.next
    monitor.next = null

    if (next === 'retro') {
      enter(monitor, 'dark', now)
    } else if (next === 'normal') {
      if (monitor.kind === 'content') {
        enter(monitor, 'boot', now)
        event = 'monitorOn'
      } else {
        enter(monitor, 'noise', now)
      }
    } else {
      enter(monitor, 'off', now)
    }
  } else if (monitor.state === 'dark' && now - monitor.t0 >= DARK_DURATION) {
    enter(monitor, 'retroBoot', now)
    event = 'retroBoot'
  } else if (
    monitor.state === 'retroBoot' &&
    now - monitor.t0 >= RETRO_BOOT_DURATION
  ) {
    enter(monitor, 'retro', now)
    event = 'retro'
  } else if (monitor.state === 'boot' && now - monitor.t0 >= BOOT_DURATION) {
    enter(monitor, 'on', now)
  }

  return event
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
