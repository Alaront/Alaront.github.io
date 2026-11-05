export function useAudioSettings() {
  const muted = useState<boolean>('audio-muted', () => false)
  const initialized = useState<boolean>('audio-initialized', () => false)

  const ensure = () => {
    if (!import.meta.client || initialized.value) return
    initialized.value = true

    try {
      const stored = localStorage.getItem('alaront-audio-muted')
      if (stored !== null) muted.value = stored === 'true'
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

  const toggle = () => setMuted(!muted.value)

  return { muted, ensure, setMuted, toggle }
}
