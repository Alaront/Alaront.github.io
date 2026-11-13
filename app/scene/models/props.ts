import * as THREE from 'three'
import type { PropAct, SceneContext } from '../context'
import { createCanvas } from '../screens/canvas'
import { box, cylinder, led, mat, tube } from './helpers'

export function createTower(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, black: D, phosphor: PH } = context.palette
  const group = new THREE.Group()

  box(group, 0.6, 1.2, 1.1, B, 0, 0.6, 0)
  ;[1, 0.88, 0.76].forEach((y) => {
    box(group, 0.5, 0.09, 0.02, K, 0, y, 0.56)
  })
  box(group, 0.22, 0.015, 0.02, D, 0, 0.62, 0.56)
  cylinder(group, 0.05, 0.05, 0.03, D, -0.15, 0.45, 0.56, 'z')

  group.userData = {
    act: 'tower' satisfies PropAct,
    led: led(group, PH, 0.1, 0.45, 0.57, 0.03),
  }

  for (let i = 0; i < 6; i++) {
    box(group, 0.4, 0.012, 0.02, D, 0, 0.1 + i * 0.035, 0.56)
  }

  return group
}

export function createKeyboard(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, black: D } = context.palette
  const group = new THREE.Group()

  box(group, 1.1, 0.05, 0.4, K, 0, 0.025, 0)
  const keys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.065, 0.03, 0.065),
    mat(B),
    56,
  )
  const matrix = new THREE.Matrix4()
  let index = 0
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 14; column++) {
      matrix.setPosition(-0.49 + column * 0.075, 0.065, -0.14 + row * 0.075)
      keys.setMatrixAt(index++, matrix)
    }
  }
  group.add(keys)
  group.userData = { act: 'kbd' satisfies PropAct, keys }
  box(group, 0.45, 0.03, 0.065, B, 0, 0.065, 0.16)
  tube(
    group,
    [
      [0, 0.03, -0.2],
      [0, 0.02, -0.5],
      [0.2, 0.02, -0.9],
    ],
    0.012,
    D,
  )

  return group
}

export function createMouse(context: SceneContext): THREE.Group {
  const { plastic: B, dark: D } = context.palette
  const group = new THREE.Group()

  box(group, 0.12, 0.04, 0.2, B, 0, 0.02, 0)
  box(group, 0.005, 0.01, 0.08, D, 0, 0.042, -0.05)
  tube(
    group,
    [
      [0, 0.02, -0.1],
      [0, 0.015, -0.3],
      [-0.1, 0.015, -0.7],
    ],
    0.01,
    D,
  )
  group.userData = { act: 'mouse' satisfies PropAct }

  return group
}

export function createMug(context: SceneContext): THREE.Group {
  const { dark: D } = context.palette
  const group = new THREE.Group()

  cylinder(group, 0.09, 0.08, 0.15, 0x3a4a43, 0, 0.075, 0, null, 12)
  cylinder(group, 0.075, 0.075, 0.005, D, 0, 0.152, 0, null, 12)
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.012, 6, 10, Math.PI),
    mat(0x3a4a43),
  )
  handle.position.set(0.1, 0.08, 0)
  handle.rotation.z = -Math.PI / 2
  group.add(handle)
  group.userData = { act: 'mug' satisfies PropAct }

  return group
}

export function createChair(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, black: D } = context.palette
  const group = new THREE.Group()

  box(group, 0.6, 0.08, 0.6, B, 0, 0.5, 0)
  box(group, 0.56, 0.5, 0.07, B, 0, 0.85, -0.3).rotation.x = 0.12
  cylinder(group, 0.04, 0.04, 0.35, K, 0, 0.3, 0)

  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Group()
    spoke.rotation.y = i * 1.2566
    box(spoke, 0.45, 0.04, 0.06, K, 0.22, 0.12, 0)
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), mat(D))
    wheel.position.set(0.44, 0.05, 0)
    spoke.add(wheel)
    group.add(spoke)
  }
  group.userData = { act: 'chair' satisfies PropAct }

  return group
}

export function createLamp(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, amber: AM } = context.palette
  const group = new THREE.Group()

  cylinder(group, 0.15, 0.18, 0.04, K, 0, 0.02, 0)
  box(group, 0.04, 0.5, 0.04, K, 0, 0.27, 0).rotation.z = 0.25
  box(group, 0.04, 0.4, 0.04, K, 0.1, 0.58, 0).rotation.z = -0.9
  cylinder(group, 0.03, 0.14, 0.16, B, 0.28, 0.7, 0)

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshBasicMaterial({ color: AM }),
  )
  bulb.position.set(0.28, 0.64, 0)
  group.add(bulb)

  const light = new THREE.PointLight(AM, 0.5, 4)
  light.position.set(0.28, 0.6, 0)
  group.add(light)
  group.userData = { act: 'lamp' satisfies PropAct, bulb, light }

  return group
}

export function createTapes(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, amberDim: AMD } = context.palette
  const group = new THREE.Group()

  ;[0, 0.4].forEach((x) => {
    for (let i = 0; i < 6; i++) {
      const y = 0.0225 + i * 0.05
      box(group, 0.3, 0.045, 0.3, i % 2 ? B : K, x, y, 0)
      box(group, 0.12, 0.03, 0.005, AMD, x, y, 0.152)
    }
  })
  group.userData = { act: 'tapes' satisfies PropAct }

  return group
}

export function createExtinguisher(context: SceneContext): THREE.Group {
  const { dark: K, black: D } = context.palette
  const group = new THREE.Group()

  cylinder(group, 0.1, 0.1, 0.4, 0x7a3030, 0, 0.2, 0, null, 12)
  cylinder(group, 0.04, 0.04, 0.1, K, 0, 0.45, 0)
  box(group, 0.14, 0.04, 0.06, K, 0.03, 0.53, 0)
  tube(
    group,
    [
      [-0.04, 0.5, 0],
      [-0.15, 0.35, 0.05],
      [-0.12, 0.15, 0.1],
    ],
    0.015,
    D,
  )
  group.userData = { act: 'ext' satisfies PropAct }

  return group
}

export function createClock(context: SceneContext): THREE.Group {
  const { dark: K, black: D, amber: AM } = context.palette
  const group = new THREE.Group()

  cylinder(group, 0.3, 0.3, 0.04, 0xb7d8c6, 0, 0, 0, 'z', 20)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.025, 6, 20),
    mat(K),
  )
  ring.position.z = 0.02
  group.add(ring)

  const hands: Array<[number, number]> = [
    [0.18, 1.7],
    [0.12, 0.4],
  ]
  hands.forEach(([length, angle]) => {
    const hand = new THREE.Group()
    hand.rotation.z = -angle
    box(hand, 0.02, length, 0.01, D, 0, length / 2, 0.03)
    group.add(hand)
  })

  const secondHand = new THREE.Group()
  box(secondHand, 0.008, 0.26, 0.008, AM, 0, 0.13, 0.045)
  group.add(secondHand)
  group.userData = { act: 'clock' satisfies PropAct, boost: 0 }

  if (!context.reducedMotion) {
    context.animators.push((time) => {
      const boost = (group.userData.boost as number) || 0
      secondHand.rotation.z = -(
        time < boost ? time * 0.012 : Math.floor(time / 1000) * (Math.PI / 30)
      )
    })
  }

  return group
}

export function createSign(context: SceneContext): THREE.Mesh {
  const { black: D, amber: AM } = context.palette
  const canvas = createCanvas(512, 160)
  const draw = canvas.getContext('2d')!

  draw.fillStyle = `#${D.toString(16).padStart(6, '0')}`
  draw.fillRect(0, 0, 512, 160)
  for (let x = 0; x < 512; x += 32) {
    draw.fillStyle = (x / 32) % 2 ? '#ffb347' : `#${D.toString(16).padStart(6, '0')}`
    draw.fillRect(x, 0, 32, 14)
    draw.fillRect(x, 146, 32, 14)
  }
  draw.fillStyle = `#${AM.toString(16).padStart(6, '0')}`
  draw.textAlign = 'center'
  draw.font = 'bold 44px "Ubuntu Mono", monospace'
  draw.fillText('SERVER ROOM', 256, 78)
  draw.font = '28px "Ubuntu Mono", monospace'
  draw.fillText('AUTHORISED ONLY', 256, 118)

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.56),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }),
  )
  mesh.userData = { act: 'sign' satisfies PropAct }

  return mesh
}

export function placeProp(
  context: SceneContext,
  parent: THREE.Object3D,
  object: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rotationY = 0,
  scale = 1,
): THREE.Object3D {
  if (object.userData.act) {
    if (!(object as THREE.Mesh).isMesh) {
      const bounds = new THREE.Box3().setFromObject(object)
      const size = new THREE.Vector3()
      const center = new THREE.Vector3()
      bounds.getSize(size)
      bounds.getCenter(center)
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(
          Math.max(size.x, 0.15),
          Math.max(size.y, 0.15),
          Math.max(size.z, 0.15),
        ),
        new THREE.MeshBasicMaterial({ visible: false }),
      )
      hit.position.copy(center)
      object.add(hit)
    }
    context.props.push(object)
  }

  object.position.set(x, y, z)
  if (rotationY) object.rotation.y = rotationY
  if (scale) object.scale.setScalar(scale)
  parent.add(object)

  return object
}
