<script setup lang="ts">
import {
  scrollToOverview,
  scrollToSceneStop,
} from '~/utils/scene'

defineProps<{ active: number }>()

const { t } = useI18n()

const items = computed(() => [
  { stop: -1, label: t('nav.overview') },
  { stop: 0, label: t('sections.about') },
  { stop: 1, label: t('sections.frontend') },
  { stop: 2, label: t('sections.backend') },
  { stop: 3, label: t('sections.projects') },
  { stop: 4, label: t('sections.terminal') },
  { stop: 5, label: t('sections.contacts') },
])

const go = (stop: number) => {
  if (stop === -1) {
    scrollToOverview()
  } else {
    scrollToSceneStop(stop)
  }
}
</script>

<template>
  <nav class="scene-nav" aria-label="Scenes">
    <button
      v-for="item in items"
      :key="item.stop"
      type="button"
      :class="{ active: active === item.stop }"
      :aria-label="item.label"
      :aria-current="active === item.stop ? 'true' : undefined"
      @click="go(item.stop)"
    >
      <span class="scene-nav-label" aria-hidden="true">{{ item.label }}</span>
      <span class="scene-nav-dot" aria-hidden="true" />
    </button>
  </nav>
</template>
