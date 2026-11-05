<script setup lang="ts">
import * as THREE from 'three'
import {
  SCENE_PALETTE,
  createCrt,
  createChair,
  createClock,
  createExtinguisher,
  createKeyboard,
  createLamp,
  createMouse,
  createMug,
  createRack,
  createRenderer,
  createRoom,
  createSign,
  createTapes,
  createTower,
  disposeObject,
  placeProp,
} from '~/scene'
import type { SceneContext } from '~/scene'

type Tab = 'Monitor' | 'Rack' | 'Props' | 'Room'

const tabs: Tab[] = ['Monitor', 'Rack', 'Props', 'Room']
const active = ref<Tab>('Monitor')
const canvas = ref<HTMLCanvasElement | null>(null)

let bundle: ReturnType<typeof createRenderer> | undefined
let context: SceneContext | undefined
let model: THREE.Object3D | undefined
let frame = 0
let dragging = false
let lastX = 0
let lastY = 0
let theta = 0
let phi = 1.3
let distance = 6
const target = new THREE.Vector3(0, 1, 0)

const createContext = (
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
): SceneContext => ({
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
})

const clearModel = () => {
  if (!model || !bundle) return
  bundle.scene.remove(model)
  disposeObject(model)
  model = undefined
  context = undefined
}

const show = (tab: Tab) => {
  if (!bundle) return
  clearModel()
  active.value = tab
  context = createContext(bundle.scene, bundle.camera)

  if (tab === 'Monitor') {
    const monitor = createCrt(context, { kind: 'content', key: 'ab' })
    monitor.state = 'on'
    monitor.texture.draw('on', 0)
    model = monitor.group
    target.set(0, 1, 0)
    distance = 6
    phi = 1.25
  } else if (tab === 'Rack') {
    model = createRack(context)
    target.set(0, 1.35, 0)
    distance = 7
    phi = 1.4
  } else if (tab === 'Props') {
    const group = new THREE.Group()
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 6),
      new THREE.MeshPhongMaterial({ color: 0x111b17 }),
    )
    floor.rotation.x = -Math.PI / 2
    group.add(floor)
    placeProp(context, group, createTower(context), -5, 0, 0, 0.3, 0.9)
    placeProp(context, group, createChair(context), -3.3, 0, 0, 0.5)
    placeProp(context, group, createKeyboard(context), -1.8, 0, 0, 0, 1.2)
    placeProp(context, group, createMouse(context), -0.8, 0, 0, 0, 1.4)
    placeProp(context, group, createMug(context), -0.1, 0, 0, 0, 1.6)
    placeProp(context, group, createLamp(context), 0.9, 0, 0)
    placeProp(context, group, createTapes(context), 2.2, 0, 0)
    placeProp(context, group, createExtinguisher(context), 3.4, 0, 0)
    placeProp(context, group, createClock(context), 4.5, 0.6, 0, -0.3)
    placeProp(context, group, createSign(context), 6, 0.5, 0, -0.3, 0.7)
    model = group
    target.set(0.5, 0.5, 0)
    distance = 11
    phi = 1.3
  } else {
    model = createRoom(context)
    target.set(0, 1.5, -3.2)
    distance = 8.4
    phi = 1.4
  }

  bundle.scene.add(model)
  bundle.scene.updateMatrixWorld(true)
  theta = 0
}

const updateCamera = () => {
  if (!bundle) return
  const { camera } = bundle
  camera.position.set(
    target.x + distance * Math.sin(phi) * Math.sin(theta),
    target.y + distance * Math.cos(phi),
    target.z + distance * Math.sin(phi) * Math.cos(theta),
  )
  camera.lookAt(target)
}

const loop = (time: number) => {
  if (!bundle) return
  context?.animators.forEach((animate) => animate(time))
  if (context) {
    context.effects = context.effects.filter(
      (effect) => effect(time) !== false,
    )
  }
  updateCamera()
  bundle.renderer.render(bundle.scene, bundle.camera)
  frame = requestAnimationFrame(loop)
}

const onPointerDown = (event: PointerEvent) => {
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  ;(event.currentTarget as HTMLCanvasElement).setPointerCapture(event.pointerId)
}

const onPointerMove = (event: PointerEvent) => {
  if (!dragging) return
  theta -= (event.clientX - lastX) * 0.006
  phi = Math.min(2.8, Math.max(0.2, phi - (event.clientY - lastY) * 0.006))
  lastX = event.clientX
  lastY = event.clientY
}

const onPointerUp = () => {
  dragging = false
}

const onWheel = (event: WheelEvent) => {
  event.preventDefault()
  distance = Math.min(26, Math.max(1.5, distance * (1 + event.deltaY * 0.001)))
}

onMounted(() => {
  if (!canvas.value) return
  bundle = createRenderer(canvas.value)
  bundle.scene.add(new THREE.PointLight(0xd9f7e6, 0.9, 24).translateX(3))
  bundle.scene.add(new THREE.PointLight(0x6bffa0, 0.45, 18).translateX(-3))
  window.addEventListener('resize', bundle.resize)
  show('Monitor')
  frame = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', bundle?.resize || (() => undefined))
  clearModel()
  bundle?.renderer.dispose()
  bundle = undefined
})
</script>

<template>
  <div class="gallery">
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab"
        :aria-pressed="active === tab"
        @click="show(tab)"
      >
        {{ tab }}
      </button>
    </div>

    <canvas
      id="c"
      ref="canvas"
      aria-label="Model gallery"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @wheel="onWheel"
    />

    <p class="caption">
      {{ active }} · drag to orbit · wheel to zoom
    </p>
  </div>
</template>

<style scoped>
.gallery {
  height: 100vh;
  overflow: hidden;
}

#c {
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
  touch-action: none;
}

.tabs {
  position: fixed;
  top: 8px;
  left: 50%;
  z-index: 2;
  display: flex;
  gap: 6px;
  transform: translateX(-50%);
}

.tabs button {
  height: 40px;
  padding: 0 14px;
  color: var(--ph);
  cursor: pointer;
  background: rgba(6, 16, 11, 0.85);
  border: 1px solid var(--ph);
}

.tabs button[aria-pressed='true'] {
  color: var(--screen);
  background: var(--ph);
}

.caption {
  position: fixed;
  right: 12px;
  bottom: 12px;
  left: 12px;
  margin: 0;
  color: var(--dim);
  text-align: center;
  text-shadow: 0 0 6px #000;
  pointer-events: none;
}
</style>
