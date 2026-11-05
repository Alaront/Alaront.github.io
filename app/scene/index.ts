import * as THREE from 'three'
import type { SceneApi, SceneContext, ScreenKey } from './context'
import {
  STOP_SCREENS,
  computeStops,
  getCameraPose,
} from './camera/stops'
import { overlayMatrix } from './camera/overlayTransform'
import { disposeObject } from './core/dispose'
import { startLoop } from './core/loop'
import { createRenderer } from './core/renderer'
import { createRoom } from './models/room'
import { ledColor, onArrive, tick, toggle } from './screens/state'

export const SCENE_PALETTE = {
  plastic: 0x2c3a34,
  dark: 0x1c2824,
  black: 0x0b110f,
  phosphor: 0x6bff9e,
  amber: 0xffb347,
  amberDim: 0xb8862f,
}

export interface CreateSceneOptions {
  canvas: HTMLCanvasElement
  overlays?: Partial<Record<ScreenKey, HTMLElement>>
  onActiveStopChange?: (index: number) => void
  onHintChange?: (visible: boolean) => void
}

export function createScene({
  canvas,
  overlays = {},
  onActiveStopChange,
  onHintChange,
}: CreateSceneOptions): SceneApi {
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

  let stops = computeStops(context, camera.aspect)
  let smoothedProgress = 0
  let pointerX = 0
  let pointerY = 0
  let smoothPointerX = 0
  let smoothPointerY = 0
  let lastActiveStop = -2
  let lastHint = false

  const position = new THREE.Vector3()
  const target = new THREE.Vector3()
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  const updateStops = () => {
    resize()
    stops = computeStops(context, camera.aspect)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    pointerX = (event.clientX / window.innerWidth) * 2 - 1
    pointerY = -((event.clientY / window.innerHeight) * 2 - 1)
  }

  const onCanvasPointerMove = (event: PointerEvent) => {
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -((event.clientY / window.innerHeight) * 2 - 1),
    )
    raycaster.setFromCamera(pointer, camera)
    canvas.style.cursor = raycaster.intersectObjects(context.hits, false).length
      ? 'pointer'
      : 'default'
  }

  const onCanvasClick = (event: MouseEvent) => {
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -((event.clientY / window.innerHeight) * 2 - 1),
    )
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(context.hits, false)[0]
    if (!hit) return

    const monitor = hit.object.userData.monitor as
      | SceneContext['monitors'][number]
      | undefined
    if (monitor) toggle(monitor, performance.now())
  }

  window.addEventListener('resize', updateStops)
  window.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointermove', onCanvasPointerMove)
  canvas.addEventListener('click', onCanvasClick)

  getCameraPose(0, 0, stops, position, target)
  camera.position.copy(position)
  camera.lookAt(target)

  void Promise.all(
    context.monitors.map((monitor) => monitor.texture.loadFont()),
  ).then(() => {
    context.monitors.forEach((monitor) => {
      monitor.texture.draw(monitor.state, performance.now())
    })
  })

  const stopLoop = startLoop((time) => {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight
    const progress =
      maxScroll > 0
        ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
        : 0
    smoothedProgress += (progress - smoothedProgress) * 0.07
    smoothPointerX += (pointerX - smoothPointerX) * 0.05
    smoothPointerY += (pointerY - smoothPointerY) * 0.05

    const activeStop = getCameraPose(
      progress,
      smoothedProgress,
      stops,
      position,
      target,
    )
    position.x += smoothPointerX * 0.12
    position.y += smoothPointerY * 0.06
    camera.position.copy(position)
    camera.lookAt(target)
    camera.updateMatrixWorld()

    if (activeStop >= 0) {
      for (const key of STOP_SCREENS[activeStop]!) {
        const monitor = context.monitorByKey[key]
        if (monitor) onArrive(monitor, time)
      }
    }

    for (const monitor of context.monitors) {
      tick(monitor, time)

      const frameKey =
        monitor.state === 'noise'
          ? Math.floor(time / 50)
          : monitor.state === 'boot' || monitor.state === 'closing'
            ? Math.floor(time / 16)
            : 0
      if (frameKey !== monitor.frameKey || monitor.texture.dirty) {
        monitor.texture.draw(monitor.state, time)
        monitor.frameKey = frameKey
      }

      const led = monitor.led.material as THREE.MeshBasicMaterial
      led.color.setHex(ledColor(monitor, time))
      monitor.button.position.z =
        time - monitor.pressedAt < 150 ? 0.135 : 0.16
    }

    for (const key of Object.keys(context.monitorByKey) as ScreenKey[]) {
      const monitor = context.monitorByKey[key]
      const overlay = overlays[key]
      if (!monitor || !overlay) continue

      const active =
        activeStop >= 0 &&
        STOP_SCREENS[activeStop]!.includes(key) &&
        monitor.state === 'on'

      if (active) {
        const matrix = overlayMatrix(
          monitor,
          camera,
          window.innerWidth,
          window.innerHeight,
        )
        if (matrix) {
          overlay.style.transform = matrix
          overlay.classList.add('on')
          continue
        }
      }

      overlay.classList.remove('on')
    }

    const hint =
      activeStop >= 0 &&
      STOP_SCREENS[activeStop]!.some(
        (key) => context.monitorByKey[key]?.state === 'off',
      )

    if (activeStop !== lastActiveStop) {
      lastActiveStop = activeStop
      onActiveStopChange?.(activeStop)
    }
    if (hint !== lastHint) {
      lastHint = hint
      onHintChange?.(hint)
    }

    const onCount = context.monitors.filter(
      (monitor) => monitor.state === 'on',
    ).length
    context.greenLights.forEach((light) => {
      light.intensity += (0.15 + 0.12 * onCount - light.intensity) * 0.1
    })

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
      window.removeEventListener('resize', updateStops)
      window.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointermove', onCanvasPointerMove)
      canvas.removeEventListener('click', onCanvasClick)
      for (const overlay of Object.values(overlays)) {
        overlay?.classList.remove('on')
        overlay?.style.removeProperty('transform')
      }
      disposeObject(scene)
      renderer.dispose()
    },
  }
}

export type { SceneApi, SceneContext, ScreenKey } from './context'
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
export { STOP_FRACTIONS, STOP_SCREENS } from './camera/stops'
export { overlayMatrix } from './camera/overlayTransform'
