import type * as THREE from 'three'
import type { ScreenTexture } from './screens/texture'

export type ScreenKey = 'ab' | 'fe' | 'be' | 'pl' | 'pd' | 'tm' | 'ct'
export type MonitorState =
  | 'off'
  | 'boot'
  | 'on'
  | 'noise'
  | 'closing'
  | 'dark'
  | 'retroBoot'
  | 'retro'
export type MonitorKind = 'content' | 'noise' | 'off'
export type PropAct =
  | 'tower'
  | 'chair'
  | 'kbd'
  | 'mouse'
  | 'mug'
  | 'lamp'
  | 'tapes'
  | 'ext'
  | 'clock'
  | 'sign'

export interface Monitor {
  kind: MonitorKind
  key?: ScreenKey
  state: MonitorState
  group: THREE.Group
  glass: THREE.Mesh
  led: THREE.Mesh
  button: THREE.Mesh
  hit: THREE.Mesh
  texture: ScreenTexture
  t0: number
  pressedAt: number
  autoPowered: boolean
  frameKey: number
  kn?: number
  knT?: number
  next?: 'retro' | 'normal' | null
  base?: THREE.Vector3
  c0?: THREE.Vector3
}

export interface Stop {
  screens: ScreenKey[]
  index: number
}

export interface ScenePalette {
  plastic: number
  dark: number
  black: number
  phosphor: number
  amber: number
  amberDim: number
}

export interface SceneContext {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  palette: ScenePalette
  monitors: Monitor[]
  monitorByKey: Partial<Record<ScreenKey, Monitor>>
  hits: THREE.Object3D[]
  props: THREE.Object3D[]
  animators: Array<(time: number) => void>
  effects: Array<(time: number) => boolean | undefined>
  greenLights: THREE.PointLight[]
  phosphor: string
  quality?: 'high' | 'low'
  reducedMotion?: boolean
}

export interface SceneAudioApi {
  unlock: () => Promise<void>
  setMuted: (muted: boolean) => void
  setVolume: (volume: number) => void
  playUiClick: () => void
  playUiKey: () => void
  playDing: () => void
}

export interface SceneApi {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  context: SceneContext
  audio: SceneAudioApi
  setPhosphor: (color: string) => void
  glitch: () => void
  brick: () => void
  freeze: () => void
  rebootMonitors: () => void
  resetView: () => void
  dispose: () => void
}
