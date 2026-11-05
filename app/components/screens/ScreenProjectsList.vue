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
    <p class="dim commits">{{ t('projects.commits') }}</p>

    <div
      class="project-log"
      tabindex="0"
      @keydown.down.prevent="next"
      @keydown.up.prevent="previous"
    >
      <svg
        class="git-graph"
        width="64"
        height="312"
        viewBox="0 0 64 312"
        aria-hidden="true"
      >
        <path d="M16 23V283" stroke="var(--ph)" fill="none" />
        <path
          d="M40 75V231M16 49L40 75M40 231L16 257"
          stroke="var(--dim)"
          fill="none"
        />
        <g fill="var(--ph)">
          <circle cx="16" cy="23" r="5" />
          <circle cx="16" cy="127" r="5" />
          <circle cx="16" cy="179" r="5" />
          <circle cx="16" cy="283" r="5" />
        </g>
        <g fill="var(--dim)">
          <circle cx="40" cy="75" r="5" />
          <circle cx="40" cy="231" r="5" />
        </g>
      </svg>

      <button
        v-for="(project, index) in projects"
        :key="project.hash"
        type="button"
        class="project-row"
        :class="{ selected: index === selectedIndex }"
        :aria-current="index === selectedIndex ? 'true' : undefined"
        @click="select(index)"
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
