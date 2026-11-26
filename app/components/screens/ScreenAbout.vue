<script setup lang="ts">
import { about } from '~/content'
import { scrollToSceneStop } from '~/utils/scene'

const { t, locale } = useI18n()
const replayKey = ref(0)
const currentLocale = computed(() => (locale.value === 'ru' ? 'ru' : 'en'))
const localized = (value: { en: string; ru: string }) =>
  value[currentLocale.value]

const palette = [
  '#0c1311',
  '#16221d',
  '#06100b',
  '#6bff9e',
  '#3fa66a',
  '#d9f7e6',
  '#ffb347',
]

const ascii = String.raw`       /\
      /  \
     / /\ \
    / /__\ \
   / ______ \
  / /      \ \
 /_/        \_\ `
</script>

<template>
  <section
    id="screen-ab"
    class="screen"
    data-screen="ab"
    aria-labelledby="h-ab"
  >
    <h2 id="h-ab" class="screen-title">{{ t('sections.about') }}</h2>

    <div class="screen-head">
      <span class="term-prompt">alexander@portfolio:~$</span> neofetch
      <button
        type="button"
        class="icon-btn"
        :aria-label="t('about.replay')"
        :title="t('about.replay')"
        @click="replayKey++"
      >
        ↻
      </button>
    </div>

    <div class="about-layout">
      <pre class="ascii-a">{{ ascii }}</pre>
      <div class="about-meta">
        <div class="who">
          <b class="term-prompt">alexander</b>@<b class="term-prompt">alaront</b>
        </div>
        <div class="who-rule">----------------</div>
        <dl :key="replayKey" class="neo-rows">
          <div class="neo-row">
            <dt>{{ t('about.role') }}</dt>
            <dd>{{ localized(about.role) }}</dd>
          </div>
          <div class="neo-row">
            <dt>{{ t('about.does') }}</dt>
            <dd>{{ localized(about.does) }}</dd>
          </div>
          <div class="neo-row">
            <dt>{{ t('about.experience') }}</dt>
            <dd>{{ localized(about.experience) }}</dd>
          </div>
          <div class="neo-row">
            <dt>{{ t('about.stack') }}</dt>
            <dd>{{ localized(about.stack) }}</dd>
          </div>
          <div class="neo-row">
            <dt>{{ t('about.likes') }}</dt>
            <dd>{{ localized(about.likes) }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <div class="palette" aria-hidden="true">
      <span
        v-for="color in palette"
        :key="color"
        class="swatch"
        :style="{ background: color }"
      />
    </div>

    <div class="screen-actions">
      <button type="button" class="ui-btn" @click="scrollToSceneStop(1)">
        {{ t('about.frontendButton') }}
      </button>
      <button type="button" class="ui-btn" @click="scrollToSceneStop(3)">
        {{ t('about.projectsButton') }}
      </button>
    </div>
  </section>
</template>
