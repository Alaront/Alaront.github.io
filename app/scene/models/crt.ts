import * as THREE from 'three'
import type {
  Monitor,
  MonitorKind,
  SceneContext,
  ScreenKey,
} from '../context'
import { ScreenTexture } from '../screens/texture'
import { box, cylinder, led, mat, tube } from './helpers'

const LED_COLORS = {
  on: 0x6bff9e,
  boot: 0x6bff9e,
  noise: 0xffb347,
  closing: 0x3a1414,
  off: 0x3a1414,
} as const

export function createCrt(
  context: SceneContext,
  { kind, key }: { kind: MonitorKind; key?: ScreenKey },
): Monitor {
  const { plastic: B, dark: K, black: D, amber: AM, amberDim: AMD } =
    context.palette
  const group = new THREE.Group()
  const bodyWidth = 1.9
  const bodyHeight = 1.6
  const screenY = 0.1
  const screenWidth = 1.5
  const screenHeight = 1.125

  box(group, bodyWidth, 0.125, 0.3, B, 0, 0.7375, 0)
  box(group, bodyWidth, 0.325, 0.3, B, 0, -0.6375, 0)
  box(group, 0.2, screenHeight, 0.3, B, -0.85, screenY, 0)
  box(group, 0.2, screenHeight, 0.3, B, 0.85, screenY, 0)

  box(group, screenWidth + 0.1, 0.04, 0.06, K, 0, screenY + screenHeight / 2 + 0.02, 0.16)
  box(group, screenWidth + 0.1, 0.04, 0.06, K, 0, screenY - screenHeight / 2 - 0.02, 0.16)
  box(group, 0.04, screenHeight, 0.06, K, -screenWidth / 2 - 0.02, screenY, 0.16)
  box(group, 0.04, screenHeight, 0.06, K, screenWidth / 2 + 0.02, screenY, 0.16)

  box(group, screenWidth, screenHeight, 0.05, 0x050a08, 0, screenY, 0.04)

  const glassGeometry = new THREE.PlaneGeometry(
    screenWidth,
    screenHeight,
    20,
    16,
  )
  const position = glassGeometry.attributes.position!
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / (screenWidth / 2)
    const v = position.getY(i) / (screenHeight / 2)
    position.setZ(i, 0.1 + 0.1 * (1 - u * u) * (1 - v * v))
  }
  glassGeometry.computeVertexNormals()

  const texture = new ScreenTexture(kind, key)
  const glass = new THREE.Mesh(
    glassGeometry,
    new THREE.MeshBasicMaterial({ map: texture.texture }),
  )
  glass.position.y = screenY
  group.add(glass)

  const reflection = new THREE.Mesh(
    glassGeometry,
    new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      shininess: 120,
      specular: 0xffffff,
      depthWrite: false,
    }),
  )
  reflection.position.set(0, screenY, 0.003)
  reflection.userData.batchTransparent = true
  group.add(reflection)

  const backGeometry = new THREE.BoxGeometry(
    bodyWidth - 0.2,
    bodyHeight - 0.2,
    1.3,
  )
  const backPosition = backGeometry.attributes.position!
  for (let i = 0; i < backPosition.count; i++) {
    if (backPosition.getZ(i) < 0) {
      backPosition.setX(i, backPosition.getX(i) * 0.5)
      backPosition.setY(i, backPosition.getY(i) * 0.42)
    }
  }
  backGeometry.computeVertexNormals()
  const back = new THREE.Mesh(backGeometry, mat(K))
  back.position.z = -0.8
  group.add(back)

  ;[0.12, 0.24, 0.36, 0.48, 0.6].forEach((offset) => {
    const vent = box(
      group,
      0.9,
      0.012,
      0.05,
      D,
      0,
      0.7 - 0.406 * offset + 0.007,
      -0.15 - 1.3 * offset,
    )
    vent.rotation.x = -0.303
  })

  box(group, 1.1, 0.12, 0.9, K, 0, -0.86, -0.35)
  cylinder(group, 0.62, 0.7, 0.06, K, 0, -0.95, -0.4, null, 8)

  const button = cylinder(group, 0.07, 0.07, 0.05, 0x3a4a43, 0.72, -0.64, 0.16, 'z')
  button.userData.dynamic = true
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  )
  hit.position.set(0.72, -0.64, 0.2)
  hit.visible = false
  group.add(hit)
  context.hits.push(hit)

  const bodyHit = new THREE.Mesh(
    new THREE.BoxGeometry(bodyWidth, bodyHeight + 0.2, 1.2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  )
  bodyHit.position.set(0, screenY - 0.05, -0.25)
  bodyHit.visible = false
  bodyHit.userData.monitorBodyHit = true
  group.add(bodyHit)

  const state = kind === 'noise' ? 'noise' : 'off'
  const ledMesh = led(group, LED_COLORS[state], 0.57, -0.64, 0.17, 0.05)
  ledMesh.userData.dynamic = true

  cylinder(group, 0.05, 0.05, 0.04, D, 0.3, -0.66, 0.16, 'z')
  cylinder(group, 0.05, 0.05, 0.04, D, 0.42, -0.66, 0.16, 'z')
  box(group, 0.35, 0.07, 0.02, AMD, -0.65, -0.64, 0.16)

  for (let i = 0; i < 5; i++) {
    box(group, 0.03, 0.18, 0.01, D, -0.05 - i * 0.06, -0.64, 0.16)
  }

  const screws: Array<[number, number]> = [
    [-0.86, 0.75],
    [0.86, 0.75],
    [-0.86, -0.77],
    [0.86, -0.77],
  ]
  screws.forEach(([x, y]) => {
    cylinder(group, 0.025, 0.025, 0.03, D, x, y, 0.16, 'z', 6)
  })

  box(group, 0.22, 0.22, 0.012, AM, 0.76, 0.74, 0.16).rotation.z = 0.2
  tube(
    group,
    [
      [0, -0.1, -1.5],
      [0, -0.5, -2.1],
      [0.3, -0.95, -2.8],
    ],
    0.035,
    D,
  )

  const monitor: Monitor = {
    kind,
    key,
    state,
    group,
    glass,
    led: ledMesh,
    button,
    hit,
    texture,
    t0: 0,
    pressedAt: -1e9,
    autoPowered: false,
    frameKey: -1,
    kn: 0,
    knT: -1e9,
    next: null,
  }

  hit.userData.monitor = monitor
  group.userData.monitor = monitor
  context.monitors.push(monitor)
  if (key) context.monitorByKey[key] = monitor

  return monitor
}
