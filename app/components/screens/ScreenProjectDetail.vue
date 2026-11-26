<script setup lang="ts">
import { useProjectSelection } from '~/composables/useProjectSelection'

const { t, locale } = useI18n()
const { selected, description } = useProjectSelection()
const config = useRuntimeConfig()

const currentLocale = computed(() => (locale.value === 'ru' ? 'ru' : 'en'))
const localized = (value: { en: string; ru: string }) =>
  value[currentLocale.value]
const baseURL = config.app.baseURL.replace(/\/$/, '')
const resolveHref = (href: string) =>
  href.startsWith('/') ? `${baseURL}${href}` : href
</script>

<template>
  <section
    id="screen-pd"
    class="screen"
    data-screen="pd"
    aria-labelledby="h-pd"
  >
    <h2 id="h-pd" class="screen-title">{{ t('sections.projectDetail') }}</h2>

    <div class="screen-head">
      <span class="term-prompt">$</span> git show {{ selected.hash }}
    </div>

    <h3 class="project-detail-name">{{ selected.name }}</h3>
    <p class="dim project-detail-meta">
      {{ t('projects.branch') }} {{ selected.branch }} ·
      {{ t('projects.role') }}: {{ localized(selected.role) }}
    </p>
    <p class="project-description">{{ description(selected) }}</p>

    <img
      v-if="selected.images[0]"
      class="project-shot"
      :src="resolveHref(selected.images[0])"
      :alt="t('projects.screenshotAlt', { name: selected.name })"
      loading="lazy"
    >
    <div v-else class="screenshot-frame" aria-hidden="true">
      <span class="dim">{{ t('projects.screenshot', { n: 1 }) }}</span>
    </div>

    <ul class="tags">
      <li v-for="item in selected.stack" :key="item">{{ item }}</li>
    </ul>

    <div class="detail-links">
      <a
        v-if="selected.demo"
        class="ui-btn"
        :href="resolveHref(selected.demo)"
        target="_blank"
        rel="noopener"
      >{{ t('projects.demo') }}</a>
      <a
        v-if="selected.code"
        class="ui-btn"
        :href="resolveHref(selected.code)"
        target="_blank"
        rel="noopener"
      >{{ t('projects.code') }}</a>
    </div>
  </section>
</template>
