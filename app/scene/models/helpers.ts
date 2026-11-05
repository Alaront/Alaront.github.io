import * as THREE from 'three'

export type Point3 = [number, number, number]

export function mat(
  color: number,
  options: THREE.MeshPhongMaterialParameters = {},
): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    flatShading: true,
    shininess: 8,
    specular: 0x111111,
    ...options,
  })
}

export function box(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  color: number,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat(color),
  )
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

export function cylinder(
  parent: THREE.Object3D,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  color: number,
  x: number,
  y: number,
  z: number,
  axis: 'z' | null = null,
  segments = 10,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat(color),
  )
  mesh.position.set(x, y, z)
  if (axis === 'z') mesh.rotation.x = Math.PI / 2
  parent.add(mesh)
  return mesh
}

export function tube(
  parent: THREE.Object3D,
  points: Point3[],
  radius: number,
  color: number,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  )
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, radius, 6),
    mat(color, { flatShading: false }),
  )
  parent.add(mesh)
  return mesh
}

export function led(
  parent: THREE.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  size = 0.03,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size, size, 0.015),
    new THREE.MeshBasicMaterial({ color }),
  )
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

export function plane(
  parent: THREE.Object3D,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  rotationX: number,
  rotationY: number,
  color: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    mat(color),
  )
  mesh.position.set(x, y, z)
  mesh.rotation.set(rotationX, rotationY, 0)
  parent.add(mesh)
  return mesh
}
