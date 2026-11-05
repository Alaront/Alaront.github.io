<script setup lang="ts">
import {
  about,
  backendSkills,
  contacts,
  frontendSkills,
  projects,
} from '~/content'
import type { LocalizedString, Project } from '~/content/types'
import { bootLog } from '~/content/bootLog'

const config = useRuntimeConfig()
const { locale, t } = useI18n()
const switchLocalePath = useSwitchLocalePath()

const bootVisible = ref(true)
const sceneReady = ref(false)
const bootRequested = ref(false)
const bootLogEl = ref<HTMLElement | null>(null)
const visibleBootLines = ref(6)
const bootDone = ref(false)
const bootPinnedToBottom = ref(true)
let bootTimer: ReturnType<typeof setInterval> | undefined

const pseudoRandom = (index: number) => {
  const value = Math.sin((index + 1) * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

const bootEntries = bootLog.map((line, index) => {
  const match = line.match(/^\[\s*0\.000000\](.*)$/)
  const level = line.startsWith('[FAILED]')
    ? 'error'
    : line.startsWith('[  WARN')
      ? 'warning'
      : undefined

  if (!match) {
    return { stamp: null, text: line, level }
  }

  const timestamp = 0.137 + index * 0.071 + pseudoRandom(index) * 0.037
  return {
    stamp: timestamp.toFixed(6),
    text: match[1],
    level,
  }
})

const bootLines = computed(() =>
  bootEntries.slice(0, visibleBootLines.value),
)

const scrollBootLog = async () => {
  await nextTick()
  if (bootLogEl.value && bootPinnedToBottom.value) {
    bootLogEl.value.scrollTop = bootLogEl.value.scrollHeight
  }
}

const onBootLogScroll = () => {
  if (!bootLogEl.value) return

  bootPinnedToBottom.value =
    bootLogEl.value.scrollHeight -
      bootLogEl.value.scrollTop -
      bootLogEl.value.clientHeight <=
    24
}

const startBootLog = () => {
  if (bootTimer || bootDone.value) return

  bootTimer = setInterval(() => {
    visibleBootLines.value = Math.min(
      visibleBootLines.value + 1,
      bootLog.length,
    )
    void scrollBootLog()

    if (visibleBootLines.value >= bootLog.length) {
      clearInterval(bootTimer)
      bootTimer = undefined
      bootDone.value = true
      void scrollBootLog()
    }
  }, 55)
}

const sceneIsOn = () =>
  document.documentElement.classList.contains('scene-on')

const dismissBoot = () => {
  if (!bootDone.value) return

  if (!sceneReady.value && !sceneIsOn()) {
    bootRequested.value = true
    return
  }

  bootVisible.value = false
}

const onSceneReady = () => {
  sceneReady.value = true
  if (bootRequested.value) bootVisible.value = false
}

const onSceneFailed = () => {
  bootVisible.value = false
}

const onKeydown = (event: KeyboardEvent) => {
  if (!bootVisible.value || !bootDone.value || event.key !== 'Enter') return
  event.preventDefault()
  dismissBoot()
}

watch(
  bootVisible,
  (visible) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('boot-lock', visible)
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('scene-ready', onSceneReady)
  window.addEventListener('scene-failed', onSceneFailed)
  window.addEventListener('keydown', onKeydown)

  if (sceneIsOn()) onSceneReady()
  startBootLog()
  void scrollBootLog()
})

onBeforeUnmount(() => {
  if (bootTimer) clearInterval(bootTimer)
  window.removeEventListener('scene-ready', onSceneReady)
  window.removeEventListener('scene-failed', onSceneFailed)
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.classList.remove('boot-lock')
})

const currentLocale = computed<'en' | 'ru'>(() =>
  locale.value === 'ru' ? 'ru' : 'en',
)

const localized = (value: LocalizedString) => value[currentLocale.value]

const siteUrl = computed(() => config.public.siteUrl.replace(/\/+$/, ''))
const baseURL = config.app.baseURL.endsWith('/')
  ? config.app.baseURL
  : `${config.app.baseURL}/`
const publicPath = (path: string) => `${baseURL}${path.replace(/^\//, '')}`
const resolveHref = (href: string) =>
  href.startsWith('/') ? `${baseURL.replace(/\/$/, '')}${href}` : href

const localeUrl = (code: 'en' | 'ru') =>
  `${siteUrl.value}${code === 'ru' ? '/ru' : ''}/`
const canonical = computed(() => localeUrl(currentLocale.value))
const ogImage = computed(() => `${siteUrl.value}/og-image.png`)

const selectedProject = projects[0] as Project
const knowsAbout = [
  ...new Set(
    [...frontendSkills, ...backendSkills].flatMap((group) => group.items),
  ),
]

const projectDescription = (project: Project) =>
  project.description[currentLocale.value] === 'OWNER-TODO'
    ? t('projects.descriptionTodo')
    : project.description[currentLocale.value]

useSeoMeta({
  title: t('meta.title'),
  description: t('meta.description'),
  ogTitle: t('meta.title'),
  ogDescription: t('meta.description'),
  ogType: 'website',
  ogUrl: canonical.value,
  ogImage: ogImage.value,
  ogLocale: currentLocale.value === 'ru' ? 'ru_RU' : 'en_US',
  ogLocaleAlternate: currentLocale.value === 'ru' ? ['en_US'] : ['ru_RU'],
  twitterCard: 'summary_large_image',
  twitterTitle: t('meta.title'),
  twitterDescription: t('meta.description'),
  twitterImage: ogImage.value,
})

useHead({
  htmlAttrs: {
    lang: currentLocale.value,
  },
  noscript: [
    { innerHTML: '<style>#boot{display:none!important}</style>' },
  ],
  link: [
    { rel: 'canonical', href: canonical.value },
    { rel: 'alternate', hreflang: 'en', href: localeUrl('en') },
    { rel: 'alternate', hreflang: 'ru', href: localeUrl('ru') },
    { rel: 'alternate', hreflang: 'x-default', href: localeUrl('en') },
    { rel: 'icon', type: 'image/svg+xml', href: publicPath('favicon.svg') },
  ],
  meta: [
    { name: 'theme-color', content: '#0c1311' },
    { name: 'color-scheme', content: 'dark' },
    ...(config.public.env === 'staging'
      ? [{ name: 'robots', content: 'noindex,nofollow' }]
      : []),
    ...(config.public.yandexVerification
      ? [
          {
            name: 'yandex-verification',
            content: config.public.yandexVerification,
          },
        ]
      : []),
    ...(config.public.googleVerification
      ? [
          {
            name: 'google-site-verification',
            content: config.public.googleVerification,
          },
        ]
      : []),
  ],
})

useSchemaOrg([
  definePerson({
    name: t('meta.personName'),
    alternateName: 'Alaront',
    jobTitle: t('meta.jobTitle'),
    url: siteUrl.value,
    sameAs: [contacts.github, contacts.habr],
    knowsAbout,
    knowsLanguage: ['en', 'ru'],
  }),
  defineWebSite({
    name: 'Alaront Portfolio',
    url: `${siteUrl.value}/`,
    inLanguage: currentLocale.value,
  }),
])
</script>

<template>
  <div>
    <SceneRoot />

    <div
      v-if="bootVisible"
      id="boot"
      role="button"
      tabindex="0"
      @keydown.enter.prevent="dismissBoot"
    >
      <div class="boot-body">
        <div
          ref="bootLogEl"
          class="boot-log"
          tabindex="0"
          aria-hidden="true"
          @scroll="onBootLogScroll"
        >
          <pre><span v-for="(line, index) in bootLines" :key="index" class="boot-line" :class="line.level"><span v-if="line.stamp" class="boot-time">[    <span class="boot-stamp">{{ line.stamp }}</span>]</span>{{ line.text }}</span></pre>
        </div>
        <BootArt />
      </div>
      <p v-if="bootDone" class="boot-ready" aria-live="polite">
        {{ t('boot.ready') }}
      </p>
    </div>

    <a class="skip-link" href="#content">{{ t('nav.skip') }}</a>

    <header id="top">
      <nav :aria-label="t('nav.language')">
        <a
          :href="switchLocalePath('en')"
          hreflang="en"
          lang="en"
          :aria-current="currentLocale === 'en' ? 'true' : undefined"
        >EN</a>
        <span aria-hidden="true">|</span>
        <a
          :href="switchLocalePath('ru')"
          hreflang="ru"
          lang="ru"
          :aria-current="currentLocale === 'ru' ? 'true' : undefined"
        >RU</a>
      </nav>
    </header>

    <main id="content">
      <h1 class="sr-only">{{ t('meta.h1') }}</h1>

      <section
        id="screen-ab"
        class="screen"
        data-screen="ab"
        aria-labelledby="h-ab"
      >
        <h2 id="h-ab">{{ t('sections.about') }}</h2>
        <dl class="about-list">
          <dt>{{ t('about.role') }}</dt>
          <dd>{{ localized(about.role) }}</dd>
          <dt>{{ t('about.does') }}</dt>
          <dd>{{ localized(about.does) }}</dd>
          <dt>{{ t('about.experience') }}</dt>
          <dd>{{ localized(about.experience) }}</dd>
          <dt>{{ t('about.stack') }}</dt>
          <dd>{{ localized(about.stack) }}</dd>
          <dt>{{ t('about.likes') }}</dt>
          <dd>{{ localized(about.likes) }}</dd>
        </dl>
      </section>

      <section
        id="screen-fe"
        class="screen"
        data-screen="fe"
        aria-labelledby="h-fe"
      >
        <h2 id="h-fe">{{ t('sections.frontend') }}</h2>
        <div v-for="group in frontendSkills" :key="group.key" class="skill-group">
          <h3>{{ group.label }}</h3>
          <ul>
            <li v-for="item in group.items" :key="item">{{ item }}</li>
          </ul>
        </div>
      </section>

      <section
        id="screen-be"
        class="screen"
        data-screen="be"
        aria-labelledby="h-be"
      >
        <h2 id="h-be">{{ t('sections.backend') }}</h2>
        <div v-for="group in backendSkills" :key="group.key" class="skill-group">
          <h3>{{ group.label }}</h3>
          <ul>
            <li v-for="item in group.items" :key="item">{{ item }}</li>
          </ul>
        </div>
      </section>

      <section
        id="screen-pl"
        class="screen"
        data-screen="pl"
        aria-labelledby="h-pl"
      >
        <h2 id="h-pl">{{ t('sections.projects') }}</h2>
        <p class="dim">{{ t('projects.commits') }}</p>
        <ul class="project-list">
          <li v-for="project in projects" :key="project.hash">
            <article>
              <h3>{{ project.name }}</h3>
              <p class="dim">
                <span class="hash">{{ project.hash }}</span> ·
                {{ t('projects.branch') }} {{ project.branch }} ·
                {{ t('projects.role') }}: {{ localized(project.role) }}
              </p>
              <p>{{ projectDescription(project) }}</p>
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
          </li>
        </ul>
      </section>

      <section
        id="screen-pd"
        class="screen"
        data-screen="pd"
        aria-labelledby="h-pd"
      >
        <h2 id="h-pd">{{ t('sections.projectDetail') }}</h2>
        <article>
          <h3>{{ selectedProject.name }}</h3>
          <p class="dim">
            <span class="hash">{{ selectedProject.hash }}</span> ·
            {{ t('projects.branch') }} {{ selectedProject.branch }} ·
            {{ t('projects.role') }}: {{ localized(selectedProject.role) }}
          </p>
          <p>{{ projectDescription(selectedProject) }}</p>
          <p class="dim">{{ t('projects.screenshotsTodo') }}</p>
          <ul class="tags">
            <li v-for="item in selectedProject.stack" :key="item">{{ item }}</li>
          </ul>
          <p class="links">
            <a
              v-if="selectedProject.demo"
              :href="resolveHref(selectedProject.demo)"
              target="_blank"
              rel="noopener"
            >{{ t('projects.demo') }}</a>
            <a
              v-if="selectedProject.code"
              :href="resolveHref(selectedProject.code)"
              target="_blank"
              rel="noopener"
            >{{ t('projects.code') }}</a>
          </p>
        </article>
      </section>

      <section
        id="screen-tm"
        class="screen"
        data-screen="tm"
        aria-labelledby="h-tm"
      >
        <h2 id="h-tm">{{ t('sections.terminal') }}</h2>
        <pre class="terminal-preview">$ help
{{ t('terminal.welcome') }}
{{ t('terminal.hint') }}</pre>
      </section>

      <section
        id="screen-ct"
        class="screen"
        data-screen="ct"
        aria-labelledby="h-ct"
      >
        <h2 id="h-ct">{{ t('sections.contacts') }}</h2>
        <ul class="contact-list">
          <li>
            <a :href="`mailto:${contacts.email}`">
              {{ t('contacts.write') }} — {{ contacts.email }}
            </a>
          </li>
          <li>
            <a :href="contacts.github" target="_blank" rel="noopener">
              {{ t('contacts.github') }} ↗
            </a>
          </li>
          <li>
            <a :href="contacts.habr" target="_blank" rel="noopener">
              {{ t('contacts.habr') }} ↗
            </a>
          </li>
        </ul>
      </section>
    </main>
  </div>
</template>
