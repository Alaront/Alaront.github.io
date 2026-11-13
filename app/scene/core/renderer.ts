import * as THREE from 'three'

export type Quality = 'high' | 'low'

export interface QualityInput {
  hardwareConcurrency?: number
  width?: number
  devicePixelRatio?: number
}

export function detectQuality({
  hardwareConcurrency,
  width,
  devicePixelRatio,
}: QualityInput = {}): Quality {
  const cores =
    hardwareConcurrency ??
    (typeof navigator === 'undefined' ? 8 : navigator.hardwareConcurrency || 8)
  const viewportWidth =
    width ?? (typeof window === 'undefined' ? 1280 : window.innerWidth)
  const dpr =
    devicePixelRatio ??
    (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

  return cores <= 4 || (viewportWidth <= 768 && dpr > 1.5) ? 'low' : 'high'
}

export interface RendererBundle {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  resize: () => void
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  quality: Quality = 'high',
): RendererBundle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality === 'high',
  })
  const maxPixelRatio = quality === 'low' ? 1.25 : 2
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, maxPixelRatio),
  )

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
