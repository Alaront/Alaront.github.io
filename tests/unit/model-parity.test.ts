import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { SceneContext } from '../../app/scene/context'
import { createCrt } from '../../app/scene/models/crt'
import {
  createChair,
  createClock,
  createExtinguisher,
  createKeyboard,
  createLamp,
  createMouse,
  createMug,
  createSign,
  createTapes,
  createTower,
} from '../../app/scene/models/props'
import { createRack } from '../../app/scene/models/rack'
import { createRoom } from '../../app/scene/models/room'
import { SCENE_PALETTE } from '../../app/scene'
import { modelParity } from '../fixtures/model-parity'

const createContext = (): SceneContext => ({
  scene: new THREE.Scene(),
  camera: new THREE.PerspectiveCamera(),
  palette: SCENE_PALETTE,
  monitors: [],
  monitorByKey: {},
  hits: [],
  props: [],
  animators: [],
  effects: [],
  greenLights: [],
  phosphor: '#6bff9e',
})

const isVisible = (mesh: THREE.Mesh) => {
  const materials = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material]

  return materials.some((material) => {
    if (!material || material.visible === false) return false
    if (material.transparent && material.opacity === 0) return false
    return true
  })
}

const measure = (root: THREE.Object3D) => {
  root.updateMatrixWorld(true)
  const bounds = new THREE.Box3()
  const instanceMatrix = new THREE.Matrix4()
  let meshes = 0
  let triangles = 0

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !isVisible(object)) return

    const geometry = object.geometry
    const perMeshTriangles = geometry.index
      ? geometry.index.count / 3
      : geometry.attributes.position.count / 3

    if (object instanceof THREE.InstancedMesh) {
      meshes += object.count
      triangles += perMeshTriangles * object.count
      geometry.computeBoundingBox()
      if (geometry.boundingBox) {
        for (let index = 0; index < object.count; index++) {
          object.getMatrixAt(index, instanceMatrix)
          const box = geometry.boundingBox
            .clone()
            .applyMatrix4(instanceMatrix)
            .applyMatrix4(object.matrixWorld)
          bounds.union(box)
        }
      }
      return
    }

    meshes += 1
    triangles += perMeshTriangles
    geometry.computeBoundingBox()
    if (geometry.boundingBox) {
      bounds.union(
        geometry.boundingBox.clone().applyMatrix4(object.matrixWorld),
      )
    }
  })

  const size = bounds.getSize(new THREE.Vector3())

  return {
    meshes,
    triangles,
    size: [size.x, size.y, size.z] as [number, number, number],
  }
}

const models: Array<[string, () => THREE.Object3D]> = [
  ['monitor-crt', () => createCrt(createContext(), { kind: 'off' }).group],
  ['server-rack', () => createRack(createContext())],
  ['pc-tower', () => createTower(createContext())],
  ['keyboard', () => createKeyboard(createContext())],
  ['mouse', () => createMouse(createContext())],
  ['mug', () => createMug(createContext())],
  ['office-chair', () => createChair(createContext())],
  ['desk-lamp', () => createLamp(createContext())],
  ['tape-stacks', () => createTapes(createContext())],
  ['fire-extinguisher', () => createExtinguisher(createContext())],
  ['wall-clock', () => createClock(createContext())],
  ['warning-sign', () => createSign(createContext())],
  ['server-room', () => createRoom(createContext())],
]

describe('model parity', () => {
  for (const [name, build] of models) {
    it(`${name} matches reference counters and bounds`, () => {
      const expected = modelParity[name]
      expect(expected, `missing fixture for ${name}`).toBeDefined()

      const actual = measure(build())

      expect(actual.meshes, `${name}: mesh count`).toBe(expected.meshes)
      expect(actual.triangles, `${name}: triangle count`).toBe(
        expected.triangles,
      )

      for (let axis = 0; axis < 3; axis++) {
        expect(
          Math.abs(actual.size[axis] - expected.size[axis]),
          `${name}: size axis ${axis} (${actual.size[axis]} vs ${expected.size[axis]})`,
        ).toBeLessThanOrEqual(0.02)
      }
    })
  }
})
