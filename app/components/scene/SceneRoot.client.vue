<script setup lang="ts">
import type { SceneApi, ScreenKey } from '~/scene'
import { useAudioSettings } from '~/composables/useAudioSettings'

const canvas = ref<HTMLCanvasElement | null>(null)
const { muted, volume, ensure: ensureAudio } = useAudioSettings()
let api: SceneApi | undefined
let disposed = false
let removeAudioListeners = () => undefined
const onContextLost = (event: Event) => {
  event.preventDefault()
  api?.dispose()
  api = undefined
  document.documentElement.classList.remove('scene-on')
  window.dispatchEvent(new Event('scene-failed'))
}

watch(muted, (value) => {
  api?.audio.setMuted(value)
})

watch(volume, (value) => {
  api?.audio.setVolume(value)
})

onMounted(async () => {
  ensureAudio()
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 120)),
  )
  const { createScene } = await import('~/scene')
  if (disposed || !canvas.value) return

  const overlays: Partial<Record<ScreenKey, HTMLElement>> = {}
  canvas.value.addEventListener('webglcontextlost', onContextLost)
  document
    .querySelectorAll<HTMLElement>('.screen[data-screen]')
    .forEach((element) => {
      const key = element.dataset.screen as ScreenKey | undefined
      if (key) overlays[key] = element
    })

  try {
    api = createScene({
      canvas: canvas.value,
      overlays,
      onActiveStopChange: (index) => {
        window.dispatchEvent(
          new CustomEvent('scene-active-stop', { detail: index }),
        )
      },
      onHintChange: (visible) => {
        window.dispatchEvent(new CustomEvent('scene-hint', { detail: visible }))
      },
    })
    api.audio.setMuted(muted.value)
    api.audio.setVolume(volume.value)
    performance.mark('scene-ready')
    document.documentElement.classList.add('scene-on')
    window.dispatchEvent(new Event('scene-ready'))

    const unlockAudio = () => {
      void api?.audio.unlock()
      removeAudioListeners()
    }

    const onResetView = () => {
      api?.resetView()
    }

    const onTheme = (event: Event) => {
      api?.setPhosphor((event as CustomEvent<string>).detail)
      document.documentElement.style.setProperty(
        '--ph',
        (event as CustomEvent<string>).detail,
      )
    }

    const onGlitch = () => {
      api?.glitch()
    }

    const onBrick = () => {
      api?.brick()
    }

    const onFreeze = () => {
      api?.freeze()
    }

    const onReboot = () => {
      api?.rebootMonitors()
    }

    const onAudioKey = () => {
      api?.audio.playUiKey()
    }

    const onAudioDing = () => {
      api?.audio.playDing()
    }

    const onAudioClick = () => {
      api?.audio.playUiClick()
    }

    const onUiClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target?.closest(
          '.ui-btn, .project-row, .scene-nav button, .contact-btn, .tech, .icon-btn',
        )
      ) {
        api?.audio.playUiClick()
      }
    }

    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    window.addEventListener('scene-reset-view', onResetView)
    window.addEventListener('scene-theme', onTheme)
    window.addEventListener('scene-glitch', onGlitch)
    window.addEventListener('scene-brick', onBrick)
    window.addEventListener('scene-freeze', onFreeze)
    window.addEventListener('scene-reboot', onReboot)
    window.addEventListener('scene-audio-key', onAudioKey)
    window.addEventListener('scene-audio-ding', onAudioDing)
    window.addEventListener('scene-audio-click', onAudioClick)
    document.addEventListener('click', onUiClick)
    removeAudioListeners = () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      window.removeEventListener('scene-reset-view', onResetView)
      window.removeEventListener('scene-theme', onTheme)
      window.removeEventListener('scene-glitch', onGlitch)
      window.removeEventListener('scene-brick', onBrick)
      window.removeEventListener('scene-freeze', onFreeze)
      window.removeEventListener('scene-reboot', onReboot)
      window.removeEventListener('scene-audio-key', onAudioKey)
      window.removeEventListener('scene-audio-ding', onAudioDing)
      window.removeEventListener('scene-audio-click', onAudioClick)
      document.removeEventListener('click', onUiClick)
    }
  } catch (error) {
    console.warn('3D scene unavailable', error)
    window.dispatchEvent(new Event('scene-failed'))
  }
})

onBeforeUnmount(() => {
  disposed = true
  removeAudioListeners()
  canvas.value?.removeEventListener('webglcontextlost', onContextLost)
  api?.dispose()
  document.documentElement.classList.remove('scene-on')
})
</script>

<template>
  <canvas id="c" ref="canvas" aria-hidden="true" />
</template>
