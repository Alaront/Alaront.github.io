<script setup lang="ts">
import type { SceneApi, ScreenKey } from '~/scene'

const canvas = ref<HTMLCanvasElement | null>(null)
let api: SceneApi | undefined
let disposed = false

onMounted(async () => {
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
    document.documentElement.classList.add('scene-on')
    window.dispatchEvent(new Event('scene-ready'))
  } catch (error) {
    console.warn('3D scene unavailable', error)
    window.dispatchEvent(new Event('scene-failed'))
  }
})

onBeforeUnmount(() => {
  disposed = true
  api?.dispose()
  document.documentElement.classList.remove('scene-on')
})
</script>

<template>
  <canvas id="c" ref="canvas" aria-hidden="true" />
</template>
