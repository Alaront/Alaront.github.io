import * as THREE from 'three'

export interface RendererBundle {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  resize: () => void
}

export function createRenderer(canvas: HTMLCanvasElement): RendererBundle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a100e)
  scene.fog = new THREE.Fog(0x0a100e, 12, 28)

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60)
  scene.add(new THREE.AmbientLight(0x3a5a4c, 0.7))

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
  }

  resize()

  return { renderer, scene, camera, resize }
}
