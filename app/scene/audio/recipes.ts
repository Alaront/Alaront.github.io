import type { SoundSink } from './engine'

export type Recipes = ReturnType<typeof createRecipes>

export function createRecipes(
  sink: SoundSink,
  random: () => number = Math.random,
) {
  const recipes = {
    uiClick: () => sink.blip('square', 180, 60, 0.07, 0.12),
    uiKey: () => sink.blip('square', 900, 500, 0.02, 0.03),
    uiDing: () => sink.blip('sine', 1300, 1250, 0.35, 0.06),
    monitorOn: () => {
      sink.blip('square', 160, 50, 0.08, 0.14)
      sink.blip('sine', 200, 1900, 0.5, 0.04)
    },
    monitorOff: () => {
      sink.blip('square', 160, 50, 0.08, 0.14)
      sink.blip('sine', 900, 50, 0.35, 0.07)
    },
    knock: (n: number) => {
      const ratio = 0.92 + random() * 0.16
      sink.blip('sine', 170 * ratio, 70 * ratio, 0.11, 0.22)
      sink.blip('sine', 430 * ratio, 380 * ratio, 0.05, 0.06)
      sink.noiseBurst(0.05, 0.18, 900, 0.7, 'lowpass')
      if (n >= 3) {
        sink.blip('sine', 110, 45, 0.2, 0.25, 0.02)
        sink.noiseBurst(0.08, 0.1, 2500, 1, 'highpass', 0.03)
      }
    },
    retroHdd: () => {
      ;[0, 0.18, 0.31, 0.55, 0.7].forEach((delay) => {
        sink.blip('square', 110 + random() * 50, 60, 0.02, 0.05, delay)
      })
    },
    retroChime: () => {
      const arpeggio: Array<[number, number]> = [
        [587.33, 0],
        [440, 0.16],
        [739.99, 0.32],
        [880, 0.48],
      ]
      arpeggio.forEach(([frequency, delay]) => {
        sink.blip('sine', frequency, frequency, 0.5, 0.07, delay)
        sink.blip(
          'triangle',
          frequency * 2,
          frequency * 2,
          0.3,
          0.015,
          delay,
        )
      })
      ;[293.66, 369.99, 440, 587.33].forEach((frequency) => {
        sink.blip('sine', frequency, frequency, 1.3, 0.05, 0.7)
      })
    },
    tower: () => {
      sink.blip('square', 1000, 1000, 0.14, 0.08)
      sink.noiseBurst(1.2, 0.05, 300, 0.7, 'lowpass', 0.2)
      sink.blip('sawtooth', 60, 180, 1.1, 0.03, 0.2)
      ;[0.5, 0.62, 0.8, 0.95, 1.1].forEach((delay) => {
        sink.blip(
          'square',
          120 + random() * 60,
          60,
          0.025,
          0.07,
          delay,
        )
      })
    },
    chair: () => {
      sink.blip('sawtooth', 320, 520, 0.35, 0.035)
      sink.blip('sawtooth', 500, 300, 0.3, 0.03, 0.3)
      sink.noiseBurst(0.9, 0.05, 900, 2, 'bandpass', 0.05)
      ;[0, 0.15, 0.3, 0.45, 0.6].forEach((delay) => {
        sink.noiseBurst(0.05, 0.07, 2500, 1, 'highpass', delay)
      })
    },
    kbd: () => {
      const keys: Array<[number, number]> = []
      for (let index = 0; index < 14; index++) {
        keys.push([(random() * 56) | 0, index * 75])
      }
      keys.forEach(([, delay]) => {
        sink.blip(
          'square',
          600 + random() * 400,
          300,
          0.03,
          0.05,
          delay / 1000,
        )
        sink.noiseBurst(0.03, 0.06, 3500, 1, 'highpass', delay / 1000)
      })
    },
    mouse: () => {
      sink.blip('square', 900, 300, 0.02, 0.08)
      sink.blip('square', 700, 250, 0.02, 0.08, 0.12)
      ;[0.3, 0.36, 0.42, 0.48].forEach((delay) => {
        sink.blip('square', 1800, 1500, 0.012, 0.04, delay)
      })
    },
    mug: () => {
      sink.blip('sine', 430, 380, 0.2, 0.16)
      sink.blip('sine', 900, 820, 0.1, 0.05)
      sink.noiseBurst(0.12, 0.12, 300, 0.8, 'lowpass')
      sink.noiseBurst(0.7, 0.05, 650, 2, 'bandpass', 0.1)
      ;[0.05, 0.12, 0.2, 0.3, 0.42].forEach((delay, index) => {
        sink.blip(
          'sine',
          500 + random() * 300,
          900 + random() * 500,
          0.03,
          0.035,
          delay + 0.05,
        )
        sink.noiseBurst(
          0.14,
          0.05,
          450 + index * 60,
          3,
          'bandpass',
          delay,
        )
      })
      sink.blip('sine', 410, 370, 0.15, 0.07, 0.22)
    },
    lampOff: () => {
      sink.blip('square', 200, 80, 0.04, 0.12)
      sink.blip('square', 2600, 1800, 0.015, 0.05, 0.03)
    },
    lampOn: () => {
      sink.blip('square', 200, 80, 0.04, 0.12)
      sink.blip('square', 2600, 1800, 0.015, 0.05, 0.03)
      sink.blip('sine', 3000, 2900, 0.25, 0.03, 0.06)
    },
    tapes: () => {
      ;[0, 0.07, 0.13, 0.2, 0.31, 0.38].forEach((delay) => {
        sink.noiseBurst(
          0.05,
          0.1,
          2000 + random() * 1500,
          2,
          'bandpass',
          delay,
        )
        sink.blip(
          'square',
          500 + random() * 300,
          200,
          0.03,
          0.05,
          delay,
        )
      })
    },
    ext: () => {
      sink.blip('sine', 200, 190, 1.2, 0.1)
      sink.blip('sine', 510, 500, 0.9, 0.05)
      sink.blip('sine', 730, 720, 0.6, 0.03)
      sink.noiseBurst(1.4, 0.12, 5000, 0.8, 'highpass', 0.2)
    },
    clock: () => {
      ;[0, 0.25, 0.5, 0.75, 1, 1.25].forEach((delay, index) => {
        sink.blip(
          'square',
          index % 2 ? 1100 : 1500,
          index % 2 ? 700 : 1000,
          0.025,
          0.07,
          delay,
        )
      })
      sink.blip('sine', 880, 880, 0.8, 0.04, 1.5)
    },
    sign: () => {
      sink.blip('sawtooth', 120, 115, 0.9, 0.035)
      ;[0, 0.08, 0.15, 0.3, 0.33, 0.5, 0.6].forEach((delay) => {
        sink.noiseBurst(0.04, 0.08, 3000, 1, 'highpass', delay)
      })
    },
  }

  return recipes
}
