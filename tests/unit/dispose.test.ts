import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { disposeObject } from '../../app/scene/core/dispose'

describe('scene disposal', () => {
  it('disposes geometries, materials and textures', () => {
    const scene = new THREE.Scene()
    const texture = new THREE.Texture()
    const material = new THREE.MeshBasicMaterial({ map: texture })
    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    const disposed = { geometry: false, material: false, texture: false }
    geometry.addEventListener('dispose', () => (disposed.geometry = true))
    material.addEventListener('dispose', () => (disposed.material = true))
    texture.addEventListener('dispose', () => (disposed.texture = true))

    disposeObject(scene)

    expect(disposed).toEqual({ geometry: true, material: true, texture: true })
  })
})
