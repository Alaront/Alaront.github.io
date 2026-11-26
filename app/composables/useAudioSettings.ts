export function useAudioSettings() {
  const muted = useState<boolean>('audio-muted', () => false)
  const volume = useState<number>('audio-volume', () => 1)
  const initialized = useState<boolean>('audio-initialized', () => false)

  const ensure = () => {
    if (!import.meta.client || initialized.value) return
    initialized.value = true

    try {
      const stored = localStorage.getItem('alaront-audio-muted')
      if (stored !== null) muted.value = stored === 'true'

      const storedVolume = localStorage.getItem('alaront-audio-volume')
      if (storedVolume !== null) {
        const parsed = Number(storedVolume)
        if (Number.isFinite(parsed)) volume.value = Math.max(0, Math.min(1, parsed))
      }
    } catch {
      // localStorage can be unavailable in private contexts
    }
  }

  const setMuted = (value: boolean) => {
    muted.value = value
    if (!import.meta.client) return

    try {
      localStorage.setItem('alaront-audio-muted', String(value))
    } catch {
      // ignore unavailable storage
    }
  }

  const setVolume = (value: number) => {
    volume.value = Math.max(0, Math.min(1, value))
    if (!import.meta.client) return

    try {
      localStorage.setItem('alaront-audio-volume', String(volume.value))
    } catch {
      // ignore unavailable storage
    }
  }

  const toggle = () => setMuted(!muted.value)

  return { muted, volume, ensure, setMuted, setVolume, toggle }
}
