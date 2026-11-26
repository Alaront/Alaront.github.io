import * as THREE from 'three'
import type { Monitor, SceneApi, SceneContext, ScreenKey } from './context'
import {
  STOP_SCREENS,
  cacheMonitorCenters,
  computeStops,
  getActiveStop,
  getCameraPose,
} from './camera/stops'
import { overlayMatrix } from './camera/overlayTransform'
import { disposeObject } from './core/dispose'
import { startLoop } from './core/loop'
import { batchStaticGeometry } from './core/batchStatic'
import { createRenderer, detectQuality } from './core/renderer'
import { createRoom } from './models/room'
import { AmbientAudio } from './audio/ambient'
import { AudioEngine } from './audio/engine'
import { createRecipes } from './audio/recipes'
import { createPropActions } from './interactions/propActions'
import { knockMonitor, retroStart } from './interactions/knock'
import { resolveSceneClick } from './interactions/raycast'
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
  let quality = detectQuality()
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  const { renderer, scene, camera, resize } = createRenderer(canvas, quality)
  document.documentElement.dataset.quality = quality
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
    quality,
    reducedMotion,
  }

  const audioEngine = new AudioEngine()
  const recipes = createRecipes(audioEngine)
  const ambient = new AmbientAudio(audioEngine)
  const propActions = createPropActions(context, recipes)
  const retroTimers = new Map<Monitor, () => void>()

  const clearRetroTimer = (monitor: Monitor): void => {
    const cancel = retroTimers.get(monitor)
    if (!cancel) return
    cancel()
    retroTimers.delete(monitor)
  }

  const playPowerToggle = (monitor: Monitor, now: number): void => {
    toggle(monitor, now)
    if (monitor.state === 'boot') recipes.monitorOn()
    else if (monitor.state === 'closing') recipes.monitorOff()
    else if (monitor.state === 'noise') recipes.uiClick()
  }

  const resetMonitorMotion = (monitor: Monitor): void => {
    if (monitor.base) {
      monitor.group.position.x = monitor.base.x
      monitor.group.rotation.z = 0
      monitor.base = undefined
    }
    monitor.kn = 0
    monitor.knT = 0
    monitor.next = null
    clearRetroTimer(monitor)
  }

  scene.add(createRoom(context))
  scene.updateMatrixWorld(true)
  batchStaticGeometry(scene)
  cacheMonitorCenters(context)

  let stops = computeStops(context, camera.aspect)
  let smoothedProgress = 0
  let pointerX = 0
  let pointerY = 0
  let smoothPointerX = 0
  let smoothPointerY = 0
  let lastActiveStop = -2
  let lastHint = false
  let frozen = false
  let bricked = false
  let parallaxEnabled = quality === 'high' && !reducedMotion
  let noiseInterval = quality === 'low' ? 100 : 50
  let performanceStart = 0
  let performanceFrames = 0
  let performanceTotal = 0
  let performanceSampled = false
  let lastFrameTime = 0

  const position = new THREE.Vector3()
  const target = new THREE.Vector3()
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  const updateStops = () => {
    resize()
    stops = computeStops(context, camera.aspect)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!parallaxEnabled || event.pointerType !== 'mouse') return
    pointerX = (event.clientX / window.innerWidth) * 2 - 1
    pointerY = -((event.clientY / window.innerHeight) * 2 - 1)
  }

  const onCanvasPointerMove = (event: PointerEvent) => {
    if (frozen) {
      canvas.style.cursor = 'default'
      return
    }
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -((event.clientY / window.innerHeight) * 2 - 1),
    )
    raycaster.setFromCamera(pointer, camera)
    canvas.style.cursor = resolveSceneClick(raycaster, context)
      ? 'pointer'
      : 'default'
  }

  const onCanvasClick = (event: MouseEvent) => {
    if (frozen) return
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -((event.clientY / window.innerHeight) * 2 - 1),
    )
    raycaster.setFromCamera(pointer, camera)
    const click = resolveSceneClick(raycaster, context)
    if (!click) return

    const now = performance.now()

    if (click.type === 'power') {
      const monitor = click.monitor
      if (bricked) {
        if (monitor.state === 'off' || monitor.state === 'closing') {
          monitor.state = 'noise'
          monitor.autoPowered = true
          recipes.monitorOn()
        } else {
          monitor.state = 'closing'
          monitor.next = null
          monitor.texture.capture()
          recipes.monitorOff()
        }
        clearRetroTimer(monitor)
        monitor.t0 = now
        monitor.pressedAt = now
        monitor.texture.t0 = now
        monitor.texture.markDirty()
        monitor.texture.draw(monitor.state, now)
        return
      }

      playPowerToggle(monitor, now)
      return
    }

    if (click.type === 'knock') {
      knockMonitor(click.monitor, now, {
        recipes,
        effects: context.effects,
        reducedMotion,
      })
      return
    }

    const act = click.object.userData.act as
      | keyof typeof propActions
      | undefined
    if (act) propActions[act](click.object)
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

  const resetCamera = () => {
    smoothedProgress = 0
    getCameraPose(0, 0, stops, position, target)
    camera.position.copy(position)
    camera.lookAt(target)
    camera.updateMatrixWorld()
  }

  const stopLoop = startLoop((time) => {
    if (frozen) {
      renderer.render(scene, camera)
      return
    }

    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight
    const progress =
      maxScroll > 0
        ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
        : 0
    if (lastFrameTime === 0) lastFrameTime = time
    const frameTime = time - lastFrameTime
    lastFrameTime = time

    if (quality === 'high' && !reducedMotion && !performanceSampled) {
      if (performanceStart === 0) performanceStart = time
      if (time - performanceStart < 3000) {
        performanceFrames++
        performanceTotal += frameTime
      } else {
        const average = performanceTotal / Math.max(1, performanceFrames)
        if (average > 24) {
          quality = 'low'
          context.quality = 'low'
          parallaxEnabled = false
          noiseInterval = 100
          renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 1.25),
          )
          document.documentElement.dataset.quality = 'low'
        }
        performanceSampled = true
      }
    }

    if (reducedMotion) {
      smoothedProgress = progress
    } else {
      smoothedProgress += (progress - smoothedProgress) * 0.07
    }

    if (parallaxEnabled) {
      smoothPointerX += (pointerX - smoothPointerX) * 0.05
      smoothPointerY += (pointerY - smoothPointerY) * 0.05
    } else {
      smoothPointerX = 0
      smoothPointerY = 0
    }

    getCameraPose(progress, smoothedProgress, stops, position, target)
    const activeStop = getActiveStop(progress)
    position.x += smoothPointerX * 0.12
    position.y += smoothPointerY * 0.06
    camera.position.copy(position)
    camera.lookAt(target)
    camera.updateMatrixWorld()

    if (activeStop >= 0 && !bricked) {
      for (const key of STOP_SCREENS[activeStop]!) {
        const monitor = context.monitorByKey[key]
        if (monitor && onArrive(monitor, time)) recipes.monitorOn()
      }
    }

    for (const monitor of context.monitors) {
      const event = tick(monitor, time)

      if (event === 'retroBoot') {
        clearRetroTimer(monitor)
        retroTimers.set(monitor, retroStart(monitor, recipes))
      } else if (event === 'monitorOn') {
        recipes.monitorOn()
      } else if (event === 'retro' || monitor.state !== 'retroBoot') {
        clearRetroTimer(monitor)
      }

      const frameKey =
        monitor.state === 'noise'
          ? Math.floor(time / noiseInterval)
          : monitor.state === 'boot' ||
              monitor.state === 'closing' ||
              monitor.state === 'retroBoot'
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

    const noiseDistance = Math.min(
      99,
      ...context.monitors
        .filter((monitor) => monitor.kind === 'noise')
        .map((monitor) => monitor.group.position.distanceTo(camera.position)),
    )
    ambient.update(noiseDistance)

    context.animators.forEach((animate) => animate(time))
    context.effects = context.effects.filter((effect) => effect(time) !== false)
    renderer.render(scene, camera)
  })

  return {
    scene,
    camera,
    renderer,
    context,
    resetView: resetCamera,
    audio: {
      unlock: async () => {
        await audioEngine.unlock()
        ambient.start()
      },
      setMuted: (muted) => audioEngine.setMuted(muted),
      setVolume: (volume) => audioEngine.setVolume(volume),
      playUiClick: recipes.uiClick,
      playUiKey: recipes.uiKey,
      playDing: recipes.uiDing,
    },
    setPhosphor: (color) => {
      context.phosphor = color
      document.documentElement.style.setProperty('--ph', color)
      context.monitors.forEach((monitor) => {
        monitor.texture.phosphor = color
        monitor.texture.markDirty()
      })
    },
    brick: () => {
      bricked = true
      frozen = false
      const now = performance.now()
      context.monitors.forEach((monitor) => {
        resetMonitorMotion(monitor)
        monitor.state = 'off'
        monitor.autoPowered = true
        monitor.t0 = 0
        monitor.pressedAt = -1e9
        monitor.frameKey = -1
        monitor.texture.t0 = now
        monitor.texture.markDirty()
        monitor.texture.draw('off', now)
      })
      Object.values(overlays).forEach((overlay) => {
        overlay?.classList.remove('on')
        overlay?.style.removeProperty('transform')
      })
    },
    freeze: () => {
      frozen = true
      retroTimers.forEach((cancel) => cancel())
      retroTimers.clear()
      Object.values(overlays).forEach((overlay) =>
        overlay?.classList.remove('on'),
      )
    },
    rebootMonitors: () => {
      frozen = false
      bricked = false
      const now = performance.now()
      context.monitors.forEach((monitor) => {
        resetMonitorMotion(monitor)
        if (monitor.kind === 'content') {
          monitor.state = 'boot'
          monitor.t0 = now
          monitor.texture.t0 = now
        } else if (monitor.kind === 'noise') {
          monitor.state = 'noise'
          monitor.texture.t0 = now
        }
        monitor.autoPowered = true
        monitor.texture.markDirty()
      })
    },
    glitch: () => {
      context.monitors.forEach((monitor) => {
        if (monitor.state === 'on') {
          monitor.state = 'boot'
          monitor.t0 = performance.now()
          monitor.texture.t0 = monitor.t0
          monitor.texture.markDirty()
        }
      })
    },
    dispose: () => {
      stopLoop()
      retroTimers.forEach((cancel) => cancel())
      retroTimers.clear()
      ambient.dispose()
      audioEngine.dispose()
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
