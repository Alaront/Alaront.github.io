import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { SceneContext } from '../../app/scene/context'
import { SCENE_PALETTE } from '../../app/scene'
import { createRoom } from '../../app/scene/models/room'

const createContext = (quality: 'high' | 'low'): SceneContext => {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera()
  scene.add(camera)

  return {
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
    quality,
    reducedMotion: true,
  }
}

describe('room quality', () => {
  it('limits point lights to four on the low profile', () => {
    const context = createContext('low')
    context.scene.add(createRoom(context))

    let pointLights = 0
    context.scene.traverse((object) => {
      if (object instanceof THREE.PointLight) pointLights++
    })

    expect(pointLights).toBeLessThanOrEqual(4)
  })
})
