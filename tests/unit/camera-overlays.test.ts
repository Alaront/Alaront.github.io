import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import type { SceneContext } from '../../app/scene/context'
import {
  STOP_FRACTIONS,
  STOP_PLATFORM,
  STOP_SCREENS,
  computeStops,
  getActiveStop,
  type CameraStop,
} from '../../app/scene/camera/stops'
import {
  overlayMatrix,
  projectCorners,
} from '../../app/scene/camera/overlayTransform'
import { createRoom } from '../../app/scene/models/room'
import { SCENE_PALETTE } from '../../app/scene'

const createContext = (): SceneContext => {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60)
  scene.add(camera)
  const context: SceneContext = {
    scene,
    camera,
    palette: SCENE_PALETTE,
    monitors: [],
    monitorByKey: {},
    hits: [],
    props: [],
    animators: [],
    effects: [],
    greenLights: [],
    phosphor: '#6bff9e',
  }
  scene.add(createRoom(context))
  scene.updateMatrixWorld(true)
  return context
}

const setCamera = (
  context: SceneContext,
  stop: CameraStop,
  width: number,
  height: number,
) => {
  context.camera.aspect = width / height
  context.camera.updateProjectionMatrix()
  context.camera.position.copy(stop.position)
  context.camera.lookAt(stop.target)
  context.camera.updateMatrixWorld()
}

const framing = (
  context: SceneContext,
  stop: CameraStop,
  width: number,
  height: number,
) => {
  const points = stop.screens.flatMap((key) =>
    projectCorners(context.monitorByKey[key]!, context.camera, width, height),
  )
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return {
    width: (Math.max(...xs) - Math.min(...xs)) / width,
    height: (Math.max(...ys) - Math.min(...ys)) / height,
  }
}

const raycastMonitor = (context: SceneContext, key: string) => {
  const monitor = context.monitorByKey[key as keyof typeof context.monitorByKey]!
  const point = monitor.button.getWorldPosition(new THREE.Vector3())
  point.project(context.camera)
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(new THREE.Vector2(point.x, point.y), context.camera)
  return raycaster.intersectObjects(context.hits, false)[0]?.object.userData
    .monitor
}

describe('active stop selection', () => {
  it('keeps a stop active inside its platform and clears it in between', () => {
    STOP_FRACTIONS.forEach((fraction, index) => {
      expect(getActiveStop(fraction)).toBe(index)
      expect(getActiveStop(fraction - STOP_PLATFORM)).toBe(index)
      expect(getActiveStop(fraction + STOP_PLATFORM)).toBe(index)
      expect(getActiveStop(fraction - STOP_PLATFORM - 0.001)).toBe(-1)
      expect(getActiveStop(fraction + STOP_PLATFORM + 0.001)).toBe(-1)
    })
    expect(getActiveStop(0.5)).toBe(-1)
  })
})

describe('camera stops and overlays', () => {
  let context: SceneContext

  beforeAll(() => {
    context = createContext()
  })

  it('computes all six stops', () => {
    const stops = computeStops(context, 16 / 9)
    expect(stops).toHaveLength(6)
    expect(stops.map((stop) => stop.screens)).toEqual(STOP_SCREENS)
  })

  for (const [name, width, height] of [
    ['desktop', 1280, 720],
    ['mobile', 390, 844],
  ] as const) {
    it(`fits and projects every stop on ${name}`, () => {
      const stops = computeStops(context, width / height)

      for (const stop of stops) {
        setCamera(context, stop, width, height)
        const box = framing(context, stop, width, height)

        if (stop.screens.length > 1) {
          expect(box.width, `${name}: pair width`).toBeGreaterThan(0.75)
        } else {
          expect(box.width, `${name}: single width`).toBeGreaterThan(
            name === 'mobile' ? 0.75 : 0.5,
          )
          if (name === 'desktop') {
            expect(box.height, `${name}: single height`).toBeGreaterThan(0.65)
          }
        }

        for (const key of stop.screens) {
          const matrix = overlayMatrix(
            context.monitorByKey[key]!,
            context.camera,
            width,
            height,
          )
          expect(matrix, `${name}: ${key} matrix`).toMatch(/^matrix3d\(/)
          expect(matrix, `${name}: ${key} NaN`).not.toContain('NaN')
        }
      }
    })

    it(`raycasts every power button on ${name}`, () => {
      const stops = computeStops(context, width / height)

      for (const stop of stops) {
        setCamera(context, stop, width, height)
        for (const key of stop.screens) {
          expect(raycastMonitor(context, key), `${name}: ${key}`).toBe(
            context.monitorByKey[key],
          )
        }
      }
    })
  }
})
