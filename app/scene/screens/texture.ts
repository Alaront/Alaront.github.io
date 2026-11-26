import * as THREE from 'three'
import type {
  MonitorKind,
  MonitorState,
  ScreenKey,
} from '../context'
import { BOOT_DURATION, CLOSING_DURATION } from './constants'
import { createCanvas } from './canvas'
import { drawRetro, drawRetroBoot } from './retro'

const SCREEN_LINES: Record<ScreenKey, string[]> = {
  ab: [
    '$ neofetch',
    'alexander@alaront',
    'Role  Front-end',
    'Exp   5+ years',
    'Stack Vue React TS',
  ],
  fe: [
    '$ neofetch --frontend',
    'Core  HTML CSS',
    'Lang  JS TS',
    'Build webpack vite',
    'Vue React Pinia',
  ],
  be: [
    '$ neofetch --backend',
    'Runtime PHP Node',
    'Fw  Laravel Express',
    'DB  SQL',
    'ORM Sequelize',
  ],
  pl: [
    '$ git log --graph',
    '* a3f9c21 Silkway',
    '* 7b20e4d PERN',
    '* c58d1fa tglabs',
    '* 19e6b03 TG App',
  ],
  pd: [
    '$ git show a3f9c21',
    'Silkway 2022',
    'Role: Front-end',
    '[screenshots]',
    'Demo',
  ],
  tm: ['alexander@portfolio', '$ help', '$ coffee', '$ _'],
  ct: ['$ ssh contact', 'Connected.', '[ Write ]', '[ GitHub ]', '[ Habr ]'],
}

const noiseCanvas = createCanvas(64, 48)
const noiseContext = noiseCanvas.getContext('2d')!
const noiseData = noiseContext.createImageData(64, 48)

export class ScreenTexture {
  readonly canvas: HTMLCanvasElement
  readonly texture: THREE.CanvasTexture
  readonly kind: MonitorKind
  readonly key?: ScreenKey
  state: MonitorState
  phosphor = '#6bff9e'
  dirty = true
  snapshot?: HTMLCanvasElement
  t0 = 0
  private readonly context: CanvasRenderingContext2D

  constructor(kind: MonitorKind, key?: ScreenKey) {
    this.kind = kind
    this.key = key
    this.canvas = createCanvas(512, 384)
    this.context = this.canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.state = kind === 'noise' ? 'noise' : 'off'
    this.draw(this.state, 0)
  }

  markDirty(): void {
    this.dirty = true
  }

  capture(): void {
    const snapshot = createCanvas(512, 384)
    snapshot.getContext('2d')!.drawImage(this.canvas, 0, 0)
    this.snapshot = snapshot
  }

  async loadFont(): Promise<void> {
    if (typeof document !== 'undefined' && document.fonts) {
      await document.fonts.load('bold 16px "Ubuntu Mono"')
      this.dirty = true
    }
  }

  draw(state: MonitorState, time: number): void {
    this.state = state
    const context = this.context
    context.setTransform(2, 0, 0, 2, 0, 0)

    if (state === 'dark') {
      context.fillStyle = '#030706'
      context.fillRect(0, 0, 256, 192)
    } else if (state === 'retroBoot') {
      drawRetroBoot(context, time, this.t0)
    } else if (state === 'retro') {
      drawRetro(context)
    } else if (state === 'noise') {
      for (let i = 0; i < noiseData.data.length; i += 4) {
        const value = (Math.random() * 230) | 0
        noiseData.data[i] = value
        noiseData.data[i + 1] = value
        noiseData.data[i + 2] = value
        noiseData.data[i + 3] = 255
      }
      noiseContext.putImageData(noiseData, 0, 0)
      context.imageSmoothingEnabled = false
      context.drawImage(noiseCanvas, 0, 0, 256, 192)
    } else if (state === 'off') {
      context.fillStyle = '#000000'
      context.fillRect(0, 0, 256, 192)
    } else if (state === 'closing') {
      const progress = Math.min(1, (time - this.t0) / CLOSING_DURATION)
      context.fillStyle = '#030706'
      context.fillRect(0, 0, 256, 192)

      if (progress < 0.6) {
        const height = Math.max(3, 192 * (1 - progress / 0.6))
        if (this.snapshot) {
          context.drawImage(this.snapshot, 0, (192 - height) / 2, 256, height)
        }
        context.fillStyle = `rgba(200,255,224,${0.25 + progress})`
        context.fillRect(0, 94.5, 256, 3)
      } else {
        const width = 256 * (1 - (progress - 0.6) / 0.4)
        context.fillStyle = '#c8ffe0'
        context.fillRect(128 - width / 2, 94.5, width, 3)
      }
    } else {
      this.drawContent(context)

      if (state === 'boot') {
        const progress = Math.min(1, (time - this.t0) / BOOT_DURATION)
        context.fillStyle = `rgba(200,255,224,${0.5 * (1 - progress)})`
        context.fillRect(0, 0, 256, 192)
        context.fillStyle = 'rgba(107,255,158,.35)'
        for (let i = 0; i < (1 - progress) * 6; i++) {
          context.fillRect(
            0,
            Math.random() * 192,
            256,
            3 + Math.random() * 10,
          )
        }
      }
    }

    this.dirty = false
    this.texture.needsUpdate = true
  }

  private drawContent(context: CanvasRenderingContext2D): void {
    context.fillStyle = '#06100b'
    context.fillRect(0, 0, 256, 192)
    context.font = 'bold 16px "Ubuntu Mono", monospace'
    context.fillStyle = this.phosphor

    const lines = this.key ? SCREEN_LINES[this.key] : []
    lines.forEach((line, index) => {
      context.fillText(line, 14, 30 + index * 24)
    })

    context.fillStyle = 'rgba(0,0,0,.25)'
    for (let y = 0; y < 192; y += 3) context.fillRect(0, y, 256, 1)
  }
}
