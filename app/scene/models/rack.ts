import * as THREE from 'three'
import type { SceneContext } from '../context'
import { box, cylinder, led, tube } from './helpers'

export function createRack(context: SceneContext): THREE.Group {
  const { plastic: B, dark: K, black: D, phosphor: PH, amber: AM, amberDim: AMD } =
    context.palette
  const group = new THREE.Group()
  const width = 1.1
  const height = 2.7
  const depth = 0.95
  const frontZ = depth / 2 + 0.01
  const jacks: Array<[number, number]> = []

  const legs: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]
  legs.forEach(([x, z]) => {
    box(group, 0.07, height, 0.07, K, (x * width) / 2, height / 2, (z * depth) / 2)
  })

  box(group, width + 0.1, 0.06, depth + 0.1, B, 0, height + 0.03, 0)
  box(group, width + 0.1, 0.06, depth + 0.1, B, 0, 0.03, 0)
  box(group, width, height, 0.02, D, 0, height / 2, -depth / 2)
  box(group, 0.02, height, depth, K, -width / 2, height / 2, 0)
  box(group, 0.02, height, depth, K, width / 2, height / 2, 0)

  let y = 0.12
  const unit = (units: number, draw?: (centerY: number) => void) => {
    const unitHeight = units * 0.15
    box(group, width - 0.1, unitHeight - 0.015, 0.05, B, 0, y + unitHeight / 2, frontZ - 0.03)
    draw?.(y + unitHeight / 2)
    y += unitHeight
  }

  const disks = (centerY: number) => {
    for (let i = 0; i < 8; i++) {
      const x = -0.4 + i * 0.115
      box(group, 0.09, 0.2, 0.012, D, x, centerY, frontZ)
      led(group, i === 5 ? AM : PH, x, centerY - 0.08, frontZ + 0.008, 0.025)
    }
  }

  const switches = (centerY: number) => {
    for (let i = 0; i < 12; i++) {
      const x = -0.42 + i * 0.075
      box(group, 0.05, 0.05, 0.012, D, x, centerY, frontZ)
      led(group, i % 5 ? PH : AM, x, centerY + 0.045, frontZ, 0.015)
    }
  }

  unit(3, (centerY) => {
    box(group, 0.32, 0.09, 0.012, 0x050a08, -0.2, centerY, frontZ)
    led(group, AM, -0.2, centerY, frontZ + 0.01, 0.05)
    for (let i = 0; i < 4; i++) {
      led(group, PH, 0.15 + i * 0.08, centerY + 0.05, frontZ, 0.03)
    }
  })
  unit(2, disks)
  unit(1, switches)

  unit(1, (centerY) => {
    for (let i = 0; i < 16; i++) {
      const x = -0.44 + i * 0.055
      box(group, 0.04, 0.04, 0.012, D, x, centerY, frontZ)
      if (i % 3 === 0) jacks.push([x, centerY])
    }
  })

  unit(2, (centerY) => {
    ;[-0.25, 0.25].forEach((x) => {
      const reel = cylinder(group, 0.14, 0.14, 0.02, K, x, centerY, frontZ, 'z')
      reel.userData.dynamic = true
      box(reel, 0.22, 0.02, 0.02, AMD, 0, 0.02, 0)
      if (!context.reducedMotion) {
        context.animators.push((time) => {
          reel.rotation.y = time * 0.003
        })
      }
    })
    box(group, 0.3, 0.012, 0.012, D, 0, centerY - 0.09, frontZ)
  })

  unit(1, (centerY) => {
    for (let i = 0; i < 5; i++) {
      box(group, 0.7, 0.008, 0.012, D, 0, centerY - 0.045 + i * 0.02, frontZ)
    }
  })

  unit(2, disks)
  unit(1, switches)

  jacks.forEach(([x, centerY], index) => {
    tube(
      group,
      [
        [x, centerY, frontZ + 0.02],
        [x + (index % 2 ? 0.03 : -0.03), centerY - 0.2, frontZ + 0.08],
        [x * 1.3, 0.4, frontZ + 0.15],
        [x * 1.6, 0.04, frontZ + 0.55],
      ],
      0.012,
      index % 2 ? 0x1d3a30 : 0x6b4a1a,
    )
  })

  tube(
    group,
    [
      [width / 2 + 0.06, 2.0, -0.2],
      [width / 2 + 0.1, 1.0, -0.2],
      [width / 2 + 0.1, 0.1, 0.2],
      [width / 2 + 0.4, 0.03, 0.8],
    ],
    0.05,
    D,
  )

  box(group, 0.3, 0.1, 0.01, AMD, 0, height - 0.12, frontZ)

  return group
}
