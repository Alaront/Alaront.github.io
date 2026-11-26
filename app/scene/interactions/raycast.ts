import type * as THREE from 'three'
import type { Monitor, SceneContext } from '../context'
import { findPropObject } from './propActions'

export type SceneClick =
  | { type: 'power'; monitor: Monitor }
  | { type: 'knock'; monitor: Monitor }
  | { type: 'prop'; object: THREE.Object3D }

const materialIsVisible = (material: THREE.Material | THREE.Material[]): boolean => {
  const materials = Array.isArray(material) ? material : [material]
  return materials.every(
    (item) => !item.transparent || item.opacity > 0,
  )
}

export function isVisibleIntersection(
  intersection: THREE.Intersection,
): boolean {
  const object = intersection.object
  if (object.userData.monitorBodyHit) return true
  if (object.visible === false) return false
  return materialIsVisible(
    (object as THREE.Mesh).material as THREE.Material | THREE.Material[],
  )
}

export function findMonitorObject(
  object: THREE.Object3D | undefined,
  context: SceneContext,
): Monitor | undefined {
  let current = object
  while (current) {
    const monitor = current.userData.monitor as Monitor | undefined
    if (monitor && context.monitors.includes(monitor)) return monitor
    current = current.parent ?? undefined
  }
  return undefined
}

export function resolveSceneClick(
  raycaster: THREE.Raycaster,
  context: SceneContext,
): SceneClick | null {
  const powerHit = raycaster.intersectObjects(context.hits, false)[0]
  const powerMonitor = powerHit
    ? (powerHit.object.userData.monitor as Monitor | undefined)
    : undefined
  if (powerMonitor) return { type: 'power', monitor: powerMonitor }

  const propHit = raycaster.intersectObjects(context.props, true)[0]
  const monitorHit = raycaster
    .intersectObjects(
      context.monitors.map((monitor) => monitor.group),
      true,
    )
    .find(isVisibleIntersection)
  const monitor = findMonitorObject(monitorHit?.object, context)

  if (
    monitor &&
    monitorHit &&
    (!propHit || monitorHit.distance < propHit.distance)
  ) {
    return { type: 'knock', monitor }
  }

  const prop = findPropObject(propHit?.object)
  if (prop) return { type: 'prop', object: prop }

  return null
}
