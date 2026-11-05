<script setup lang="ts">
import type { SceneApi, ScreenKey } from '~/scene'
import { useAudioSettings } from '~/composables/useAudioSettings'

const canvas = ref<HTMLCanvasElement | null>(null)
const { muted, volume, ensure: ensureAudio } = useAudioSettings()
let api: SceneApi | undefined
let disposed = false
let removeAudioListeners = () => undefined

watch(muted, (value) => {
  api?.audio.setMuted(value)
})

watch(volume, (value) => {
  api?.audio.setVolume(value)
})

onMounted(async () => {
  ensureAudio()
  const { createScene } = await import('~/scene')
  if (disposed || !canvas.value) return

  const overlays: Partial<Record<ScreenKey, HTMLElement>> = {}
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
    document.documentElement.classList.add('scene-on')
    window.dispatchEvent(new Event('scene-ready'))

    const unlockAudio = () => {
      void api?.audio.unlock()
      removeAudioListeners()
    }

    const onResetView = () => {
      api?.resetView()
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
    document.addEventListener('click', onUiClick)
    removeAudioListeners = () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      window.removeEventListener('scene-reset-view', onResetView)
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
  api?.dispose()
  document.documentElement.classList.remove('scene-on')
})
</script>

<template>
  <canvas id="c" ref="canvas" aria-hidden="true" />
</template>
