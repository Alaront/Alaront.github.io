import * as THREE from 'three'
import type { PropAct, SceneContext } from '../context'
import type { Recipes } from '../audio/recipes'

type PropAction = (object: THREE.Object3D) => void

export function findPropObject(
  object: THREE.Object3D | undefined,
): THREE.Object3D | undefined {
  let current = object
  while (current) {
    if (current.userData.act) return current
    current = current.parent ?? undefined
  }
  return undefined
}

export function findPropAct(
  object: THREE.Object3D | undefined,
): PropAct | undefined {
  return findPropObject(object)?.userData.act as PropAct | undefined
}

export function createPropActions(
  context: SceneContext,
  recipes: Recipes,
): Record<PropAct, PropAction> {
  const { phosphor, amber } = context.palette

  const tower: PropAction = (object) => {
    recipes.tower()
    const led = object.userData.led as THREE.Mesh | undefined
    if (!led) return
    if (context.reducedMotion) {
      ;(led.material as THREE.MeshBasicMaterial).color.setHex(phosphor)
      return
    }
    const material = led.material as THREE.MeshBasicMaterial
    const start = performance.now()

    context.effects.push((time) => {
      if (time - start > 1300) {
        material.color.setHex(phosphor)
        return false
      }
      material.color.setHex(Math.random() < 0.5 ? phosphor : 0x103a22)
      return true
    })
  }

  const chair: PropAction = (object) => {
    recipes.chair()
    if (context.reducedMotion) return
    const start = performance.now()
    const initial = object.rotation.y

    context.effects.push((time) => {
      const progress = Math.min(1, (time - start) / 1100)
      object.rotation.y =
        initial + (1 - Math.pow(1 - progress, 2)) * Math.PI * 2
      return progress < 1
    })
  }

  const kbd: PropAction = (object) => {
    recipes.kbd()
    const keys = object.userData.keys as THREE.InstancedMesh | undefined
    if (!keys || context.reducedMotion) return

    const matrix = new THREE.Matrix4()
    const presses: Array<[number, number]> = []
    for (let index = 0; index < 14; index++) {
      presses.push([(Math.random() * 56) | 0, index * 75])
    }
    const start = performance.now()

    context.effects.push((time) => {
      const elapsed = time - start
      presses.forEach(([key, delay]) => {
        const pressed = elapsed > delay && elapsed < delay + 90
        matrix.setPosition(
          -0.49 + (key % 14) * 0.075,
          0.065 - (pressed ? 0.018 : 0),
          -0.14 + ((key / 14) | 0) * 0.075,
        )
        keys.setMatrixAt(key, matrix)
      })
      keys.instanceMatrix.needsUpdate = true
      return elapsed < 14 * 75 + 120
    })
  }

  const mouse: PropAction = (object) => {
    recipes.mouse()
    if (context.reducedMotion) return
    const start = performance.now()

    context.effects.push((time) => {
      const elapsed = time - start
      object.scale.y =
        elapsed < 80 || (elapsed > 120 && elapsed < 200) ? 0.75 : 1
      return elapsed < 260
    })
  }

  const mug: PropAction = (object) => {
    recipes.mug()
    if (context.reducedMotion) return
    const start = performance.now()

    context.effects.push((time) => {
      const elapsed = time - start
      object.rotation.z =
        Math.sin(elapsed * 0.03) * 0.12 * Math.exp(-elapsed / 350)
      return elapsed < 1200
    })
  }

  const lamp: PropAction = (object) => {
    const bulb = object.userData.bulb as THREE.Mesh | undefined
    const light = object.userData.light as THREE.PointLight | undefined
    if (!bulb || !light) return

    const wasOn = light.intensity > 0
    light.intensity = wasOn ? 0 : 0.5
    ;(bulb.material as THREE.MeshBasicMaterial).color.setHex(
      wasOn ? 0x3a2a12 : amber,
    )
    if (wasOn) recipes.lampOff()
    else recipes.lampOn()
  }

  const tapes: PropAction = (object) => {
    recipes.tapes()
    if (context.reducedMotion) return
    const start = performance.now()
    object.children.forEach((child) => {
      if (child.userData.x0 === undefined) child.userData.x0 = child.position.x
    })

    context.effects.push((time) => {
      const elapsed = time - start
      const amount = Math.max(0, 1 - elapsed / 500)
      object.children.forEach((child) => {
        child.position.x =
          (child.userData.x0 as number) + (Math.random() - 0.5) * 0.03 * amount
      })
      return elapsed < 520
    })
  }

  const ext: PropAction = (object) => {
    recipes.ext()
    if (context.reducedMotion) return
    const particles: THREE.Mesh[] = []
    for (let index = 0; index < 10; index++) {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 6, 6),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.6,
        }),
      )
      object.add(particle)
      particles.push(particle)
    }
    const start = performance.now() + 200

    context.effects.push((time) => {
      const progress = (time - start) / 1100
      if (progress < 0) return true

      particles.forEach((particle, index) => {
        particle.position.set(
          0.06 + (0.4 + 0.05 * index) * progress,
          0.52 + (-0.05 + 0.03 * (index % 3)) * progress - 0.2 * progress ** 2,
          (index % 5 - 2) * 0.03 * progress,
        )
        particle.scale.setScalar(1 + progress * 3)
        ;(particle.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          (1 - progress) * 0.6,
        )
      })

      if (progress >= 1) {
        particles.forEach((particle) => {
          object.remove(particle)
          particle.geometry.dispose()
          ;(particle.material as THREE.Material).dispose()
        })
        return false
      }
      return true
    })
  }

  const clock: PropAction = (object) => {
    recipes.clock()
    if (!context.reducedMotion) object.userData.boost = performance.now() + 1500
  }

  const sign: PropAction = (object) => {
    recipes.sign()
    if (context.reducedMotion) return
    const material = (object as THREE.Mesh).material as THREE.MeshBasicMaterial
    const start = performance.now()

    context.effects.push((time) => {
      const elapsed = time - start
      const value = elapsed < 900 && Math.random() < 0.4 ? 0.35 : 1
      material.color.setRGB(value, value, value)
      if (elapsed >= 900) {
        material.color.setRGB(1, 1, 1)
        return false
      }
      return true
    })
  }

  return { tower, chair, kbd, mouse, mug, lamp, tapes, ext, clock, sign }
}
