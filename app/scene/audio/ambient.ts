import type { AudioEngine } from './engine'

const HISS_VOLUME = 0.05 / 6

export class AmbientAudio {
  private readonly oscillators: OscillatorNode[] = []
  private hissGain?: GainNode
  private started = false

  constructor(private readonly engine: AudioEngine) {}

  get isStarted(): boolean {
    return this.started
  }

  start(): void {
    const context = this.engine.context
    const master = this.engine.masterGain
    const buffer = this.engine.buffer
    if (this.started || !context || !master || !buffer) return

    const hums: Array<[number, number]> = [
      [55, 0.03],
      [110.5, 0.012],
    ]
    hums.forEach(([frequency, volume]) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = frequency
      gain.gain.value = volume
      oscillator.connect(gain).connect(master)
      oscillator.start()
      this.oscillators.push(oscillator)
    })

    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const highpass = context.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 2500
    const hissGain = context.createGain()
    hissGain.gain.value = 0
    source.connect(highpass).connect(hissGain).connect(master)
    source.start()
    this.hissGain = hissGain
    this.started = true
  }

  update(distance: number): void {
    const context = this.engine.context
    if (!this.started || !context || !this.hissGain) return

    const volume =
      distance < 7 ? HISS_VOLUME * Math.max(0, 1 - distance / 7) : 0
    this.hissGain.gain.setTargetAtTime(volume, context.currentTime, 0.1)
  }

  dispose(): void {
    this.oscillators.forEach((oscillator) => oscillator.stop())
    this.oscillators.length = 0
    this.hissGain = undefined
    this.started = false
  }
}
