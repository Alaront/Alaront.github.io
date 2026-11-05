import type * as THREE from 'three'
import type { SceneApi, SceneContext } from './context'
import { disposeObject } from './core/dispose'
import { startLoop } from './core/loop'
import { createRenderer } from './core/renderer'
import { createRoom } from './models/room'

export const SCENE_PALETTE = {
  plastic: 0x2c3a34,
  dark: 0x1c2824,
  black: 0x0b110f,
  phosphor: 0x6bff9e,
  amber: 0xffb347,
  amberDim: 0xb8862f,
}

export function createScene({
  canvas,
}: {
  canvas: HTMLCanvasElement
}): SceneApi {
  const { renderer, scene, camera, resize } = createRenderer(canvas)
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

  camera.position.set(0, 1.75, 1.9)
  camera.lookAt(0, 1.75, -5.5)

  window.addEventListener('resize', resize)

  void Promise.all(
    context.monitors.map((monitor) => monitor.texture.loadFont()),
  ).then(() => {
    context.monitors.forEach((monitor) => {
      monitor.texture.draw(monitor.state, performance.now())
    })
  })

  const stopLoop = startLoop((time) => {
    context.animators.forEach((animate) => animate(time))
    context.effects = context.effects.filter((effect) => effect(time) !== false)
    renderer.render(scene, camera)
  })

  return {
    scene,
    camera,
    renderer,
    context,
    dispose: () => {
      stopLoop()
      window.removeEventListener('resize', resize)
      disposeObject(scene)
      renderer.dispose()
    },
  }
}

export type { SceneApi, SceneContext } from './context'
export { createCrt } from './models/crt'
export { createRoom } from './models/room'
export { createRack } from './models/rack'
export {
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
  placeProp,
} from './models/props'
export { disposeObject } from './core/dispose'
export { createRenderer } from './core/renderer'
export type { THREE }
