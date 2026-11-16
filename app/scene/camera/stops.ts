import * as THREE from 'three'
import type { SceneContext, ScreenKey } from '../context'
import { STOP_FRACTIONS } from './fractions'

export { STOP_FRACTIONS } from './fractions'

export const STOP_SCREENS: ScreenKey[][] = [
  ['ab'],
  ['fe'],
  ['be'],
  ['pl', 'pd'],
  ['tm'],
  ['ct'],
]
export const STOP_PLATFORM = 0.035
export const OVERVIEW_POSE = {
  position: new THREE.Vector3(0, 1.75, 1.9),
  target: new THREE.Vector3(0, 1.75, -5.5),
}

export interface CameraStop {
  screens: ScreenKey[]
  index: number
  position: THREE.Vector3
  target: THREE.Vector3
}

export const KEYFRAMES: Array<[number, number]> = [
  [0, -1],
  [0.05, -1],
]

STOP_FRACTIONS.forEach((fraction, index) => {
  KEYFRAMES.push([fraction - STOP_PLATFORM, index])
  KEYFRAMES.push([fraction + STOP_PLATFORM, index])
})
KEYFRAMES.push([0.93, -1], [1, -1])

const GLASS_WIDTH = 1.5 * 0.58
const GLASS_HEIGHT = 1.125 * 0.58
const HALF_FOV = Math.tan((27.5 * Math.PI) / 180)

function glassCenter(
  context: SceneContext,
  key: ScreenKey,
): THREE.Vector3 {
  const monitor = context.monitorByKey[key]
  if (!monitor) return new THREE.Vector3()
  monitor.c0 ??= monitor.glass.localToWorld(new THREE.Vector3(0, 0, 0.15))
  return monitor.c0
}

export function cacheMonitorCenters(context: SceneContext): void {
  for (const monitor of context.monitors) {
    monitor.c0 ??= monitor.glass.localToWorld(new THREE.Vector3(0, 0, 0.15))
  }
}

export function computeStop(
  context: SceneContext,
  screens: ScreenKey[],
  index: number,
  aspect: number,
): CameraStop {
  const centers = screens.map((key) => glassCenter(context, key))
  const center = centers
    .reduce((sum, value) => sum.add(value), new THREE.Vector3())
    .divideScalar(centers.length)
  const two = centers.length > 1
  const width =
    GLASS_WIDTH + (two ? Math.abs(centers[1]!.x - centers[0]!.x) : 0)
  const distance =
    Math.max(
      width / (two ? 0.9 : 0.85) / (2 * HALF_FOV * aspect),
      GLASS_HEIGHT / 0.88 / (2 * HALF_FOV),
    ) + 0.15

  return {
    screens,
    index,
    position: center.clone().add(new THREE.Vector3(0, 0, distance)),
    target: center,
  }
}

export function computeStops(
  context: SceneContext,
  aspect: number,
): CameraStop[] {
  return STOP_SCREENS.map((screens, index) =>
    computeStop(context, screens, index, aspect),
  )
}

export function getActiveStop(progress: number): number {
  for (let index = 0; index < STOP_FRACTIONS.length; index++) {
    if (
      Math.abs(progress - STOP_FRACTIONS[index]!) <=
      STOP_PLATFORM + Number.EPSILON
    ) {
      return index
    }
  }
  return -1
}

export function getCameraPose(
  progress: number,
  smoothed: number,
  stops: CameraStop[],
  position: THREE.Vector3,
  target: THREE.Vector3,
): number {
  let keyframe = 0
  while (
    keyframe < KEYFRAMES.length - 2 &&
    smoothed > KEYFRAMES[keyframe + 1]![0]
  ) {
    keyframe++
  }

  const from = KEYFRAMES[keyframe]!
  const to = KEYFRAMES[keyframe + 1]!
  const range = to[0] - from[0]
  const local = range > 0 ? (smoothed - from[0]) / range : 0
  const amount = Math.min(1, Math.max(0, local))
  const eased = amount * amount * (3 - 2 * amount)

  const fromPose = from[1] === -1 ? OVERVIEW_POSE : stops[from[1]]!
  const toPose = to[1] === -1 ? OVERVIEW_POSE : stops[to[1]]!
  position.lerpVectors(fromPose.position, toPose.position, eased)
  target.lerpVectors(fromPose.target, toPose.target, eased)

  const sameStop = from[1] === to[1] && from[1] !== -1
  return sameStop && Math.abs(smoothed - progress) < 0.012 ? from[1] : -1
}
