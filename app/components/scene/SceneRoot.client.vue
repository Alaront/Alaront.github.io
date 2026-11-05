<script setup lang="ts">
import type { SceneApi } from '~/scene'

const canvas = ref<HTMLCanvasElement | null>(null)
let api: SceneApi | undefined
let disposed = false

onMounted(async () => {
  const { createScene } = await import('~/scene')
  if (disposed || !canvas.value) return

  try {
    api = createScene({ canvas: canvas.value })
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
