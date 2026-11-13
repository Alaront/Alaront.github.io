import * as THREE from 'three'
import type {
  MonitorKind,
  SceneContext,
  ScreenKey,
} from '../context'
import { createCrt } from './crt'
import { box, mat, plane, tube } from './helpers'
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
  placeProp,
} from './props'
import { createRack } from './rack'

type WallSlot = ScreenKey | 'noise' | null

export function createRoom(context: SceneContext): THREE.Group {
  const group = new THREE.Group()
  const { plastic: B, dark: K, black: D, amberDim: AMD } = context.palette
  const roomWidth = 4.6
  const backZ = -6.8
  const height = 3.6

  const tileGeometry = new THREE.BoxGeometry(0.58, 0.05, 0.58)
  ;[0, 1].forEach((parity) => {
    const tiles = new THREE.InstancedMesh(
      tileGeometry,
      mat(parity ? 0x17221e : 0x1c2a25),
      113,
    )
    const matrix = new THREE.Matrix4()
    let count = 0
    for (let i = 0; i < 15; i++) {
      for (let j = 0; j < 15; j++) {
        if ((i + j) % 2 === parity && !(i === 11 && j === 9)) {
          matrix.setPosition((i - 7) * 0.6, -0.025, -2.4 + (j - 7) * 0.6)
          tiles.setMatrixAt(count++, matrix)
        }
      }
    }
    tiles.count = count
    group.add(tiles)
  })

  plane(group, 9.4, 9.2, 0, -0.3, -2.2, -Math.PI / 2, 0, D)
  tube(
    group,
    [
      [2.4, -0.22, -0.6],
      [2.4, -0.22, -1.4],
      [2.1, -0.22, -2.3],
    ],
    0.05,
    0x1d3a30,
  )
  tube(
    group,
    [
      [2.5, -0.22, -0.5],
      [2.55, -0.22, -1.6],
      [2.2, -0.22, -2.5],
    ],
    0.04,
    0x6b4a1a,
  )

  const wall = (
    width: number,
    wallHeight: number,
    x: number,
    y: number,
    z: number,
    rotationY: number,
    color: number,
  ) => plane(group, width, wallHeight, x, y, z, 0, rotationY, color)

  wall(9.4, height, 0, height / 2, backZ, 0, 0x2a3a34)
  wall(9.4, 1.1, 0, 0.55, backZ + 0.01, 0, 0x1c2824)
  wall(9.2, height, -roomWidth, height / 2, -2.2, Math.PI / 2, 0x2a3a34)
  wall(9.2, 1.1, -roomWidth + 0.01, 0.55, -2.2, Math.PI / 2, 0x1c2824)
  wall(9.2, height, roomWidth, height / 2, -2.2, -Math.PI / 2, 0x2a3a34)
  wall(9.2, 1.1, roomWidth - 0.01, 0.55, -2.2, -Math.PI / 2, 0x1c2824)

  plane(group, 9.4, 9.2, 0, height, -2.2, Math.PI / 2, 0, 0x0b110f)

  const ceilingTile = new THREE.PlaneGeometry(0.58, 0.58)
  ceilingTile.rotateX(Math.PI / 2)
  const ceiling = new THREE.InstancedMesh(
    ceilingTile,
    mat(0x2c3a34),
    225,
  )
  const ceilingMatrix = new THREE.Matrix4()
  let ceilingCount = 0
  for (let i = 0; i < 15; i++) {
    for (let j = 0; j < 15; j++) {
      ceilingMatrix.setPosition(
        (i - 7) * 0.6,
        height - 0.01,
        -2.2 + (j - 7) * 0.6,
      )
      ceiling.setMatrixAt(ceilingCount++, ceilingMatrix)
    }
  }
  group.add(ceiling)

  let flicker: {
    tube: THREE.Mesh
    light: THREE.PointLight
    next: number
  } | null = null

  ;[-4.6, -2.2, 0.2].forEach((z, index) => {
    box(group, 1.4, 0.06, 0.4, K, 0, height - 0.04, z)
    const lightTube = box(
      group,
      1.2,
      0.03,
      0.28,
      0xd9f7e6,
      0,
      height - 0.07,
      z,
    )
    lightTube.material = new THREE.MeshBasicMaterial({ color: 0xd9f7e6 })
    if (index === 1) lightTube.userData.dynamic = true
    const light = new THREE.PointLight(0xcfe9dc, 0.55, 8)
    light.position.set(0, height - 0.4, z)
    if (context.quality !== 'low' || index === 1) group.add(light)
    if (index === 1) flicker = { tube: lightTube, light, next: 0 }
  })

  context.animators.push((time) => {
    if (!flicker) return
    if (context.reducedMotion) {
      ;(flicker.tube.material as THREE.MeshBasicMaterial).color.setHex(0xd9f7e6)
      flicker.light.intensity = 0.55
      return
    }
    if (Math.random() < 0.02) flicker.next = time + 80 + Math.random() * 160
    const on = time > flicker.next
    ;(flicker.tube.material as THREE.MeshBasicMaterial).color.setHex(
      on ? 0xd9f7e6 : 0x40524a,
    )
    flicker.light.intensity = on ? 0.55 : 0.12
  })

  box(group, 0.45, 0.08, 9, K, -2.3, height - 0.35, -2.2)
  const trayColors: [number, number, number] = [0x1d3a30, 0x6b4a1a, D]
  ;[-0.15, 0, 0.15].forEach((x, index) => {
    box(
      group,
      0.04,
      0.04,
      9,
      trayColors[index]!,
      -2.3 + x,
      height - 0.28,
      -2.2,
    )
  })

  box(group, 8.4, 0.08, 2.4, B, 0, 0.78, -5.5)
  box(group, 8.2, 0.55, 0.05, K, 0, 0.465, -6.6)
  box(group, 8.4, 0.06, 1.4, B, 0, 1.92, -6)
  ;[-4.1, 4.1].forEach((x) => {
    box(group, 0.08, 0.74, 2.3, K, x, 0.37, -5.5)
  })
  const deskLegs: Array<[number, number]> = [
    [-4.1, -5.35],
    [4.1, -5.35],
    [-4.1, -6.6],
    [4.1, -6.6],
  ]
  deskLegs.forEach(([x, z]) => {
    box(group, 0.06, 1.1, 0.06, K, x, 1.35, z)
  })

  const top: WallSlot[] = [null, 'fe', 'noise', 'pl', 'pd', 'ct']
  const bottom: WallSlot[] = ['ab', null, 'be', 'tm', 'noise', null]

  ;[
    [top, 1.95],
    [bottom, 0.82],
  ].forEach(([row, baseY]) => {
    ;(row as WallSlot[]).forEach((slot, index) => {
      const kind: MonitorKind =
        slot === 'noise' ? 'noise' : slot ? 'content' : 'off'
      const monitor = createCrt(context, {
        kind,
        key: slot && slot !== 'noise' ? slot : undefined,
      })
      placeProp(
        context,
        group,
        monitor.group,
        (index - 2.5) * 1.3,
        (baseY as number) + 0.568,
        -5.5,
        0,
        0.58,
      )
    })
  })

  placeProp(context, group, createKeyboard(context), -0.4, 0.82, -4.7)
  placeProp(context, group, createMouse(context), 0.5, 0.82, -4.65)
  placeProp(context, group, createMug(context), 1.3, 0.82, -4.8)
  placeProp(context, group, createLamp(context), -4.12, 0.82, -5)
  placeProp(context, group, createTapes(context), 2.9, 0.82, -4.75)
  placeProp(context, group, createChair(context), -0.2, 0, -3.5, Math.PI + 0.3)
  placeProp(context, group, createTower(context), 4.35, 0, -4.2, 0, 0.7)
  placeProp(context, group, createExtinguisher(context), -4.3, 0, 0.9)
  placeProp(
    context,
    group,
    createClock(context),
    roomWidth - 0.03,
    2.6,
    -3,
    -Math.PI / 2,
  )
  placeProp(context, group, createSign(context), 0, 3.25, backZ + 0.02)

  ;[-1, 1].forEach((side) => {
    ;[-1.4, -2.6].forEach((z) => {
      placeProp(
        context,
        group,
        createRack(context),
        side * 4.05,
        0,
        z,
        side < 0 ? Math.PI / 2 : -Math.PI / 2,
      )
    })

    for (let index = 0; index < 20; index++) {
      box(
        group,
        0.16,
        0.012,
        0.17,
        index % 2 ? AMD : K,
        side * 3.1,
        0.006,
        -0.5 - index * 0.17,
      )
    }

    tube(
      group,
      [
        [side * 3.5, 0.03, -2],
        [side * 2.2, 0.03, -3.8],
        [side * 1.2, 0.03, -5],
      ],
      0.04,
      D,
    )
    tube(
      group,
      [
        [side * 3.5, 0.03, -1.3],
        [side * 2.6, 0.03, -3.3],
        [side * 1.8, 0.03, -5],
      ],
      0.03,
      0x1d3a30,
    )
  })

  ;[-1.5, 1.5].forEach((x) => {
    const light = new THREE.PointLight(0x6bffa0, 0.2, 6)
    light.position.set(x, 1.8, -4.6)
    group.add(light)
    context.greenLights.push(light)
  })

  return group
}
