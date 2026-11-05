export type OscillatorType = 'sine' | 'square' | 'sawtooth' | 'triangle'
export type FilterType = 'bandpass' | 'lowpass' | 'highpass'

export interface SoundSink {
  blip: (
    type: OscillatorType,
    f1: number,
    f2: number,
    duration: number,
    volume: number,
    delay?: number,
  ) => void
  noiseBurst: (
    duration: number,
    volume: number,
    frequency: number,
    q: number,
    filterType: FilterType,
    delay?: number,
  ) => void
}

export class AudioEngine implements SoundSink {
  private audioContext?: AudioContext
  private master?: GainNode
  private analyser?: AnalyserNode
  private levelData?: Uint8Array<ArrayBuffer>
  private noiseBuffer?: AudioBuffer
  private muted = false

  get context(): AudioContext | undefined {
    return this.audioContext
  }

  get masterGain(): GainNode | undefined {
    return this.master
  }

  get buffer(): AudioBuffer | undefined {
    return this.noiseBuffer
  }

  get isMuted(): boolean {
    return this.muted
  }

  async unlock(): Promise<void> {
    if (!this.audioContext) {
      const AudioContextConstructor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext

      if (!AudioContextConstructor) return

      const context = new AudioContextConstructor()
      const master = context.createGain()
      master.gain.value = this.muted ? 0 : 0.8
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      master.connect(analyser)
      analyser.connect(context.destination)

      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let index = 0; index < data.length; index++) {
        data[index] = Math.random() * 2 - 1
      }

      this.audioContext = context
      this.master = master
      this.analyser = analyser
      this.levelData = new Uint8Array(analyser.fftSize)
      this.noiseBuffer = buffer
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }
  }

  getLevel(): number {
    if (!this.analyser || !this.levelData || this.muted) return 0

    this.analyser.getByteTimeDomainData(this.levelData)
    let sum = 0
    for (const value of this.levelData) {
      const normalized = (value - 128) / 128
      sum += normalized * normalized
    }
    const rms = Math.sqrt(sum / this.levelData.length)
    return Math.min(1, rms * 8)
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.master && this.audioContext) {
      this.master.gain.setTargetAtTime(
        muted ? 0 : 0.8,
        this.audioContext.currentTime,
        0.02,
      )
    }
  }

  blip(
    type: OscillatorType,
    f1: number,
    f2: number,
    duration: number,
    volume: number,
    delay = 0,
  ): void {
    if (!this.audioContext || !this.master || this.muted) return

    const start = this.audioContext.currentTime + delay
    const oscillator = this.audioContext.createOscillator()
    const gain = this.audioContext.createGain()

    oscillator.type = type
    oscillator.frequency.setValueAtTime(f1, start)
    oscillator.frequency.exponentialRampToValueAtTime(f2, start + duration)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    oscillator.connect(gain).connect(this.master)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.02)
  }

  noiseBurst(
    duration: number,
    volume: number,
    frequency: number,
    q: number,
    filterType: FilterType,
    delay = 0,
  ): void {
    if (!this.audioContext || !this.master || !this.noiseBuffer || this.muted) {
      return
    }

    const start = this.audioContext.currentTime + delay
    const source = this.audioContext.createBufferSource()
    source.buffer = this.noiseBuffer
    const filter = this.audioContext.createBiquadFilter()
    filter.type = filterType
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = this.audioContext.createGain()
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    source.connect(filter).connect(gain).connect(this.master)
    source.start(start, Math.random())
    source.stop(start + duration + 0.02)
  }

  dispose(): void {
    void this.audioContext?.close()
    this.audioContext = undefined
    this.master = undefined
    this.analyser = undefined
    this.levelData = undefined
    this.noiseBuffer = undefined
  }
}
