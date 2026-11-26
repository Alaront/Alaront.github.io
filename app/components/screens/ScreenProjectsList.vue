<script setup lang="ts">
import { useProjectSelection } from '~/composables/useProjectSelection'

const { t, locale } = useI18n()
const { projects, selectedIndex, select, next, previous, description } =
  useProjectSelection()
const config = useRuntimeConfig()
const currentLocale = computed(() => (locale.value === 'ru' ? 'ru' : 'en'))
const localized = (value: { en: string; ru: string }) =>
  value[currentLocale.value]
const baseURL = config.app.baseURL.replace(/\/$/, '')
const resolveHref = (href: string) =>
  href.startsWith('/') ? `${baseURL}${href}` : href

const ROW_PITCH = 38
const ROTATION_MS = 5000
const graphHeight = computed(() => projects.length * ROW_PITCH - 4)
const graphCenters = computed(() =>
  projects.map((_, index) => index * ROW_PITCH + 17),
)
const commitSummary = computed(() =>
  t('projects.commits', {
    count: projects.length,
    branches: [...new Set(projects.map((project) => project.branch))].join(', '),
  }),
)

let rotationTimer: ReturnType<typeof setInterval> | undefined
let manualSelection = false

const stopRotation = () => {
  if (!rotationTimer) return
  clearInterval(rotationTimer)
  rotationTimer = undefined
}

const startRotation = () => {
  if (manualSelection || rotationTimer) return
  rotationTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    select((selectedIndex.value + 1) % projects.length)
  }, ROTATION_MS)
}

const onActiveStop = (event: Event) => {
  const stop = (event as CustomEvent<number>).detail
  if (stop === 3) {
    startRotation()
  } else {
    stopRotation()
  }
}

const chooseProject = (index: number) => {
  manualSelection = true
  stopRotation()
  select(index)
}

const chooseNext = () => {
  manualSelection = true
  stopRotation()
  next()
}

const choosePrevious = () => {
  manualSelection = true
  stopRotation()
  previous()
}

onMounted(() => {
  window.addEventListener('scene-active-stop', onActiveStop)
})

onBeforeUnmount(() => {
  stopRotation()
  window.removeEventListener('scene-active-stop', onActiveStop)
})
</script>

<template>
  <section
    id="screen-pl"
    class="screen"
    data-screen="pl"
    aria-labelledby="h-pl"
  >
    <h2 id="h-pl" class="screen-title">{{ t('sections.projects') }}</h2>

    <div class="screen-head">
      <span class="term-prompt">alexander@portfolio:~/projects$</span>
      git log --graph
    </div>
    <p class="dim commits">{{ commitSummary }}</p>

    <div
      class="project-log"
      tabindex="0"
      @keydown.down.prevent="chooseNext"
      @keydown.up.prevent="choosePrevious"
    >
      <svg
        class="git-graph"
        width="64"
        :height="graphHeight"
        :viewBox="`0 0 64 ${graphHeight}`"
        aria-hidden="true"
      >
        <path
          :d="`M16 ${graphCenters[0]}V${graphCenters[graphCenters.length - 1]}`"
          stroke="var(--ph)"
          fill="none"
        />
        <circle
          v-for="(center, index) in graphCenters"
          :key="index"
          cx="16"
          :cy="center"
          r="5"
          :fill="projects[index]!.branch === 'work' ? 'var(--ph)' : 'var(--dim)'"
        />
      </svg>

      <button
        v-for="(project, index) in projects"
        :key="project.hash"
        type="button"
        class="project-row"
        :class="{ selected: index === selectedIndex }"
        :aria-current="index === selectedIndex ? 'true' : undefined"
        @click="chooseProject(index)"
      >
        <span class="hash">{{ project.hash }}</span>
        <span class="project-name">{{ project.name }}</span>
        <span class="dim">{{ project.branch }}</span>
      </button>
    </div>

    <div class="project-briefs">
      <article
        v-for="project in projects"
        :key="project.hash"
        class="project-brief"
      >
        <h3>{{ project.name }}</h3>
        <p class="dim">
          <span class="hash">{{ project.hash }}</span> ·
          {{ t('projects.branch') }} {{ project.branch }} ·
          {{ t('projects.role') }}: {{ localized(project.role) }}
        </p>
        <p>{{ description(project) }}</p>
        <ul class="tags">
          <li v-for="item in project.stack" :key="item">{{ item }}</li>
        </ul>
        <p class="links">
          <a
            v-if="project.demo"
            :href="resolveHref(project.demo)"
            target="_blank"
            rel="noopener"
          >{{ t('projects.demo') }}</a>
          <a
            v-if="project.code"
            :href="resolveHref(project.code)"
            target="_blank"
            rel="noopener"
          >{{ t('projects.code') }}</a>
        </p>
      </article>
    </div>
  </section>
</template>
