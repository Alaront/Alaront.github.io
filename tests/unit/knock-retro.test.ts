import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { createRoom } from '../../app/scene/models/room'
import { SCENE_PALETTE } from '../../app/scene'
import {
  cacheMonitorCenters,
  computeStops,
} from '../../app/scene/camera/stops'
import type { Monitor, SceneContext } from '../../app/scene/context'
import {
  knockMonitor,
  registerKnock,
  retroStart,
  shakeMonitor,
} from '../../app/scene/interactions/knock'
import { resolveSceneClick } from '../../app/scene/interactions/raycast'
import { ScreenTexture } from '../../app/scene/screens/texture'
import {
  BOOT_DURATION,
  CLOSING_DURATION,
  DARK_DURATION,
  KNOCKS,
  RETRO_BOOT_DURATION,
  retroToggle,
  tick,
} from '../../app/scene/screens/state'

const createMonitor = (
  state: Monitor['state'] = 'on',
  kind: Monitor['kind'] = 'content',
): Monitor => {
  const group = new THREE.Group()
  return {
    kind,
    state,
    group,
    texture: {
      capture: vi.fn(),
      markDirty: vi.fn(),
      t0: 0,
    },
    t0: 0,
    pressedAt: 0,
    autoPowered: false,
    frameKey: -1,
    kn: 0,
    knT: -1e9,
    next: null,
  } as unknown as Monitor
}

const createContext = (): SceneContext => {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 60)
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
  cacheMonitorCenters(context)
  return context
}

const pointOnScreen = (
  context: SceneContext,
  point: THREE.Vector3,
): THREE.Raycaster => {
  const projected = point.clone().project(context.camera)
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(
    new THREE.Vector2(projected.x, projected.y),
    context.camera,
  )
  return raycaster
}

describe('knock counter', () => {
  it('increments within 1200ms and resets after a longer pause', () => {
    const monitor = createMonitor()
    expect(registerKnock(monitor, 1000)).toBe(1)
    expect(registerKnock(monitor, 2100)).toBe(2)
    expect(registerKnock(monitor, 2100 + 1200)).toBe(1)
    expect(registerKnock(monitor, 2100 + 1200 + 1201)).toBe(1)
  })

  it('resets the counter on every third hit', () => {
    const monitor = createMonitor()
    expect(registerKnock(monitor, 0)).toBe(1)
    expect(registerKnock(monitor, 100)).toBe(2)
    expect(registerKnock(monitor, 200)).toBe(KNOCKS)
    expect(monitor.kn).toBe(0)
    expect(registerKnock(monitor, 300)).toBe(1)
  })
})

describe('knock interaction', () => {
  it('plays a knock and starts retro on the third hit', () => {
    const monitor = createMonitor('on')
    const recipes = { knock: vi.fn(), monitorOff: vi.fn() }
    const effects: SceneContext['effects'] = []

    expect(knockMonitor(monitor, 100, { recipes, effects }).count).toBe(1)
    expect(knockMonitor(monitor, 200, { recipes, effects }).count).toBe(2)
    expect(knockMonitor(monitor, 300, { recipes, effects }).count).toBe(3)

    expect(recipes.knock.mock.calls.map(([count]) => count)).toEqual([
      1, 2, 3,
    ])
    expect(recipes.monitorOff).toHaveBeenCalledTimes(1)
    expect(monitor.state).toBe('closing')
    expect(monitor.next).toBe('retro')
    expect(effects).toHaveLength(3)
  })

  it('keeps the sound but skips shake when reduced motion is enabled', () => {
    const monitor = createMonitor('on')
    const recipes = { knock: vi.fn(), monitorOff: vi.fn() }
    const effects: SceneContext['effects'] = []

    knockMonitor(monitor, 100, { recipes, effects, reducedMotion: true })
    expect(recipes.knock).toHaveBeenCalledTimes(1)
    expect(effects).toHaveLength(0)
  })
})

describe('monitor shake', () => {
  it('returns exactly to the resting position and resets rotation', () => {
    const monitor = createMonitor('on')
    monitor.group.position.set(2, 3, 4)
    const effects: SceneContext['effects'] = []

    shakeMonitor(monitor, 1000, effects)
    const effect = effects[0]!
    expect(effect(1000)).toBe(true)
    expect(monitor.group.position.x).toBe(2)

    effect(1200)
    expect(monitor.group.position.x).not.toBe(2)
    expect(monitor.group.rotation.z).not.toBe(0)

    expect(effect(1400)).toBe(false)
    expect(monitor.group.position.x).toBe(2)
    expect(monitor.group.position.y).toBe(3)
    expect(monitor.group.position.z).toBe(4)
    expect(monitor.group.rotation.z).toBe(0)
  })

  it('keeps camera stops at the cached rest center while the monitor shakes', () => {
    const context = createContext()
    const monitor = context.monitorByKey.ab!
    const before = computeStops(context, 16 / 9)
    const effects: SceneContext['effects'] = []

    shakeMonitor(monitor, 1000, effects)
    effects[0]!(1200)
    const after = computeStops(context, 16 / 9)

    expect(after[0]!.target.distanceTo(before[0]!.target)).toBe(0)
    expect(after[0]!.position.distanceTo(before[0]!.position)).toBe(0)
    effects[0]!(1400)
  })

  it('does not rebuild the cached center from a shaken glass position', () => {
    const context = createContext()
    const monitor = context.monitorByKey.fe!
    const resting = monitor.c0!.clone()
    const effects: SceneContext['effects'] = []

    shakeMonitor(monitor, 0, effects)
    effects[0]!(200)
    computeStops(context, 16 / 9)
    expect(monitor.c0!.distanceTo(resting)).toBe(0)
    effects[0]!(400)
  })
})

describe('retro boot timers', () => {
  it('schedules HDD sounds at 400/1500ms and chime at 2600ms', () => {
    const monitor = createMonitor('retroBoot')
    const scheduled: Array<[number, () => void]> = []
    const hdd = vi.fn()
    const chime = vi.fn()

    retroStart(
      monitor,
      { retroHdd: hdd, retroChime: chime },
      (callback, delay) => {
        scheduled.push([delay, callback])
        return scheduled.length as unknown as ReturnType<typeof setTimeout>
      },
    )

    expect(scheduled.map(([delay]) => delay)).toEqual([400, 1500, 2600])
    scheduled.forEach(([, callback]) => callback())
    expect(hdd).toHaveBeenCalledTimes(2)
    expect(chime).toHaveBeenCalledTimes(1)
  })

  it('does not play pending boot sounds after the sequence is cancelled', () => {
    const monitor = createMonitor('retroBoot')
    const scheduled: Array<[number, () => void]> = []
    const hdd = vi.fn()
    const chime = vi.fn()

    retroStart(
      monitor,
      { retroHdd: hdd, retroChime: chime },
      (callback, delay) => {
        scheduled.push([delay, callback])
        return scheduled.length as unknown as ReturnType<typeof setTimeout>
      },
    )
    monitor.state = 'off'
    scheduled.forEach(([, callback]) => callback())
    expect(hdd).not.toHaveBeenCalled()
    expect(chime).not.toHaveBeenCalled()
  })
})

describe('retro state sequence', () => {
  it('keeps content hidden until it returns to on', () => {
    const monitor = createMonitor('on')
    expect(retroToggle(monitor, 100)).toBe('retro')
    expect(monitor.state).toBe('closing')
    tick(monitor, 100 + CLOSING_DURATION)
    expect(monitor.state).toBe('dark')
    tick(monitor, 100 + CLOSING_DURATION + DARK_DURATION)
    expect(monitor.state).toBe('retroBoot')
    tick(
      monitor,
      100 + CLOSING_DURATION + DARK_DURATION + RETRO_BOOT_DURATION,
    )
    expect(monitor.state).toBe('retro')
    expect(monitor.state).not.toBe('on')

    expect(retroToggle(monitor, 5000)).toBe('normal')
    tick(monitor, 5000 + CLOSING_DURATION)
    expect(monitor.state).toBe('boot')
    tick(monitor, 5000 + CLOSING_DURATION + BOOT_DURATION)
    expect(monitor.state).toBe('on')
  })
})

describe('real click resolution', () => {
  it('knocks on the glass and on the monitor body', () => {
    const context = createContext()
    const monitor = context.monitorByKey.ab!
    const stop = computeStops(context, 16 / 9)[0]!
    context.camera.position.copy(stop.position)
    context.camera.lookAt(stop.target)
    context.camera.updateMatrixWorld()

    const glassPoint = monitor.glass.localToWorld(new THREE.Vector3(0, 0, 0.15))
    expect(resolveSceneClick(pointOnScreen(context, glassPoint), context)).toEqual(
      { type: 'knock', monitor },
    )

    const bodyPoint = monitor.group.localToWorld(new THREE.Vector3(-0.85, 0.35, 0.2))
    expect(resolveSceneClick(pointOnScreen(context, bodyPoint), context)).toEqual(
      { type: 'knock', monitor },
    )
  })

  it('gives the power button priority over the monitor body', () => {
    const context = createContext()
    const monitor = context.monitorByKey.ab!
    const stop = computeStops(context, 16 / 9)[0]!
    context.camera.position.copy(stop.position)
    context.camera.lookAt(stop.target)
    context.camera.updateMatrixWorld()

    const buttonPoint = monitor.button.getWorldPosition(new THREE.Vector3())
    expect(resolveSceneClick(pointOnScreen(context, buttonPoint), context)).toEqual(
      { type: 'power', monitor },
    )
  })

  it('prefers a prop in front of the monitor', () => {
    const context = createContext()
    const monitor = context.monitorByKey.ab!
    const stop = computeStops(context, 16 / 9)[0]!
    context.camera.position.copy(stop.position)
    context.camera.lookAt(stop.target)
    context.camera.updateMatrixWorld()

    const mug = context.props.find((object) => object.userData.act === 'mug')!
    const point = mug.getWorldPosition(new THREE.Vector3())
    const click = resolveSceneClick(pointOnScreen(context, point), context)
    expect(click?.type).toBe('prop')
    expect(click).not.toMatchObject({ type: 'knock', monitor })
  })
})

describe('retro canvas', () => {
  it('renders dark, boot and desktop states at 512x384 without throwing', () => {
    const texture = new ScreenTexture('content', 'ab')
    expect(texture.canvas.width).toBe(512)
    expect(texture.canvas.height).toBe(384)

    expect(() => texture.draw('dark', 0)).not.toThrow()
    texture.t0 = 0
    expect(() => texture.draw('retroBoot', 300)).not.toThrow()
    expect(() => texture.draw('retro', 4000)).not.toThrow()
    expect(texture.canvas.width).toBe(512)
  })

  it('captures a 512x384 snapshot', () => {
    const texture = new ScreenTexture('content', 'ab')
    texture.capture()
    expect(texture.snapshot?.width).toBe(512)
    expect(texture.snapshot?.height).toBe(384)
  })
})
