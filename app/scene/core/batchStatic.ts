import * as THREE from 'three'
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils'

interface Batch {
  material: THREE.Material
  meshes: THREE.Mesh[]
}

const materialKey = (
  material: THREE.Material & {
    color?: THREE.Color
    emissive?: THREE.Color
    specular?: THREE.Color
    shininess?: number
    flatShading?: boolean
  },
  attributes: string,
): string =>
  [
    material.type,
    material.color?.getHexString() ?? '',
    material.emissive?.getHexString() ?? '',
    material.specular?.getHexString() ?? '',
    material.shininess ?? '',
    material.flatShading ? 1 : 0,
    material.opacity,
    material.transparent ? 1 : 0,
    material.side,
    material.depthTest ? 1 : 0,
    material.depthWrite ? 1 : 0,
    material.vertexColors ? 1 : 0,
    material.fog ? 1 : 0,
    attributes,
  ].join('|')

const isBatchable = (mesh: THREE.Mesh): boolean => {
  if (mesh instanceof THREE.InstancedMesh) return false
  if (mesh instanceof THREE.SkinnedMesh) return false
  if (mesh.userData.dynamic) return false

  for (let current: THREE.Object3D | null = mesh; current; current = current.parent) {
    if (current.userData.act || current.userData.dynamic) return false
  }

  const material = mesh.material
  if (Array.isArray(material)) return false
  if (!material || !['MeshPhongMaterial', 'MeshBasicMaterial'].includes(material.type)) {
    return false
  }

  const map = (material as THREE.Material & { map?: THREE.Texture | null }).map
  if (map) return false
  if (material.transparent) return mesh.userData.batchTransparent === true
  return material.opacity === 1
}


const normalizedGeometry = (mesh: THREE.Mesh): THREE.BufferGeometry => {
  const source = mesh.geometry.index
    ? mesh.geometry.toNonIndexed()
    : mesh.geometry.clone()

  for (const name of Object.keys(source.attributes)) {
    if (!['position', 'normal', 'uv'].includes(name)) {
      source.deleteAttribute(name)
    }
  }

  source.applyMatrix4(mesh.matrixWorld)
  return source
}

export function batchStaticGeometry(scene: THREE.Scene): void {
  scene.updateMatrixWorld(true)
  const batches = new Map<string, Batch>()

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !isBatchable(object)) return

    const material = object.material as THREE.Material
    const geometry = normalizedGeometry(object)
    const attributes = Object.keys(geometry.attributes).sort().join(',')
    const key = materialKey(material, attributes)
    const batch = batches.get(key)

    if (batch) {
      batch.meshes.push(object)
    } else {
      batches.set(key, { material, meshes: [object] })
    }

    geometry.dispose()
  })

  let batchIndex = 0
  for (const { material, meshes } of batches.values()) {
    if (meshes.length < 2) continue

    const geometries = meshes.map((mesh) => normalizedGeometry(mesh))
    const geometry = BufferGeometryUtils.mergeBufferGeometries(geometries, false)
    geometries.forEach((item) => item.dispose())

    if (!geometry) continue

    geometry.computeBoundingSphere()
    const merged = new THREE.Mesh(geometry, material)
    merged.name = `static-batch-${batchIndex++}`
    scene.add(merged)

    for (const mesh of meshes) {
      mesh.parent?.remove(mesh)
    }
  }
}
