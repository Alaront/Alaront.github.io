import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { batchStaticGeometry } from '../../app/scene/core/batchStatic'

const phong = (color: number) => new THREE.MeshPhongMaterial({ color })
const box = (material: THREE.Material) =>
  new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)

describe('static geometry batching', () => {
  it('merges compatible static meshes and keeps dynamic objects', () => {
    const scene = new THREE.Scene()
    const material = phong(0x112233)

    const a = box(material)
    a.position.set(1, 0, 0)
    const b = box(material)
    b.position.set(2, 0, 0)
    const c = box(material)
    c.position.set(3, 0, 0)

    const dynamic = box(phong(0x445566))
    dynamic.userData.dynamic = true

    const interactive = new THREE.Group()
    interactive.userData.act = 'chair'
    const interactiveChild = box(phong(0x778899))
    interactive.add(interactiveChild)

    scene.add(a, b, c, dynamic, interactive)
    batchStaticGeometry(scene)

    const meshes: THREE.Mesh[] = []
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) meshes.push(object)
    })

    expect(meshes.filter((mesh) => mesh.name.startsWith('static-batch'))).toHaveLength(1)
    expect(meshes).toContain(dynamic)
    expect(meshes).toContain(interactiveChild)
    expect(meshes).toHaveLength(3)
  })

  it('merges compatible basic material batches and transparent batches', () => {
    const scene = new THREE.Scene()
    const basic = new THREE.MeshBasicMaterial({ color: 0x00ff00 })
    const staticA = box(basic)
    const staticB = box(basic)

    const reflectionMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
    })
    const reflectionA = box(reflectionMaterial)
    reflectionA.userData.batchTransparent = true
    const reflectionB = box(reflectionMaterial)
    reflectionB.userData.batchTransparent = true

    const nonBatchableTransparent = box(reflectionMaterial)

    scene.add(staticA, staticB, reflectionA, reflectionB, nonBatchableTransparent)
    batchStaticGeometry(scene)

    const batches: THREE.Mesh[] = []
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.name.startsWith('static-batch')) {
        batches.push(object)
      }
    })

    expect(batches).toHaveLength(2)
    expect(scene.children).toContain(nonBatchableTransparent)
  })
})
