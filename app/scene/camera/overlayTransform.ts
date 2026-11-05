import * as THREE from 'three'
import type { Monitor } from '../context'

export const OVERLAY_WIDTH = 640
export const OVERLAY_HEIGHT = 480

const LOCAL_CORNERS: Array<[number, number]> = [
  [-0.75, 0.5625],
  [0.75, 0.5625],
  [0.75, -0.5625],
  [-0.75, -0.5625],
]

export function projectCorners(
  monitor: Monitor,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
): Array<[number, number]> {
  return LOCAL_CORNERS.map(([x, y]) => {
    const point = new THREE.Vector3(x, y, 0.1)
    monitor.glass.localToWorld(point)
    point.project(camera)
    return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height]
  })
}

export function homographyMatrix3d(corners: Array<[number, number]>): string | null {
  const [x0, y0] = corners[0]!
  const [x1, y1] = corners[1]!
  const [x2, y2] = corners[2]!
  const [x3, y3] = corners[3]!
  if ([x0, y0, x1, y1, x2, y2, x3, y3].some((value) => !Number.isFinite(value))) {
    return null
  }

  const sx = x0! - x1! + x2! - x3!
  const sy = y0! - y1! + y2! - y3!
  const a1 = x1! - x2!
  const a2 = x3! - x2!
  const b1 = y1! - y2!
  const b2 = y3! - y2!
  const determinant = a1 * b2 - a2 * b1

  if (Math.abs(determinant) < 1e-9) return null

  const g = (sx * b2 - a2 * sy) / determinant
  const h = (a1 * sy - sx * b1) / determinant
  const a = x1! - x0! + g * x1!
  const b = x3! - x0! + h * x3!
  const d = y1! - y0! + g * y1!
  const e = y3! - y0! + h * y3!

  const values = [a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, x0!, y0!, 0, 1]
  if (values.some((value) => !Number.isFinite(value))) return null

  return `matrix3d(${a / OVERLAY_WIDTH},${d / OVERLAY_WIDTH},0,${g / OVERLAY_WIDTH},${b / OVERLAY_HEIGHT},${e / OVERLAY_HEIGHT},0,${h / OVERLAY_HEIGHT},0,0,1,0,${x0},${y0},0,1)`
}

export function overlayMatrix(
  monitor: Monitor,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
): string | null {
  return homographyMatrix3d(projectCorners(monitor, camera, width, height))
}
