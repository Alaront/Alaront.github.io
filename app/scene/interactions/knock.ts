import type { Monitor, SceneContext } from '../context'
import type { Recipes } from '../audio/recipes'
import {
  KNOCK_GAP,
  KNOCKS,
  RETRO_CHIME_DELAY,
  RETRO_HDD_DELAYS,
  SHAKE_DURATION,
} from '../screens/constants'
import { retroToggle, type RetroToggleResult } from '../screens/state'

export interface KnockDependencies {
  recipes: Pick<Recipes, 'knock' | 'monitorOff'>
  effects: SceneContext['effects']
  reducedMotion?: boolean
}

export interface KnockResult {
  count: number
  retro: RetroToggleResult
}

export function registerKnock(monitor: Monitor, now: number): number {
  const count =
    monitor.kn && monitor.knT !== undefined &&
    now - monitor.knT < KNOCK_GAP
      ? monitor.kn + 1
      : 1

  monitor.kn = count
  monitor.knT = now

  if (count >= KNOCKS) {
    monitor.kn = 0
    return KNOCKS
  }

  return count
}

export function shakeMonitor(
  monitor: Monitor,
  now: number,
  effects: SceneContext['effects'],
): void {
  monitor.base ??= monitor.group.position.clone()
  const base = monitor.base

  effects.push((time) => {
    const elapsed = time - now
    const falloff = Math.exp(-elapsed / 120)
    monitor.group.position.x =
      base.x + Math.sin(elapsed * 0.12) * 0.012 * falloff
    monitor.group.rotation.z = Math.sin(elapsed * 0.1) * 0.012 * falloff

    if (elapsed >= SHAKE_DURATION) {
      monitor.group.position.x = base.x
      monitor.group.rotation.z = 0
      return false
    }

    return true
  })
}

export function knockMonitor(
  monitor: Monitor,
  now: number,
  { recipes, effects, reducedMotion }: KnockDependencies,
): KnockResult {
  const count = registerKnock(monitor, now)
  recipes.knock(count)

  if (!reducedMotion) shakeMonitor(monitor, now, effects)

  const retro = count === KNOCKS ? retroToggle(monitor, now) : null
  if (retro === 'retro' || retro === 'normal') recipes.monitorOff()

  return { count, retro }
}

type TimerHandle = ReturnType<typeof setTimeout>
type Schedule = (callback: () => void, delay: number) => TimerHandle

export function retroStart(
  monitor: Monitor,
  recipes: Pick<Recipes, 'retroHdd' | 'retroChime'>,
  schedule: Schedule = setTimeout,
): () => void {
  const handles: TimerHandle[] = []

  const at = (delay: number, sound: () => void): void => {
    handles.push(
      schedule(() => {
        if (monitor.state === 'retroBoot') sound()
      }, delay),
    )
  }

  RETRO_HDD_DELAYS.forEach((delay) => at(delay, recipes.retroHdd))
  at(RETRO_CHIME_DELAY, recipes.retroChime)

  return () => {
    handles.forEach((handle) => clearTimeout(handle))
  }
}
