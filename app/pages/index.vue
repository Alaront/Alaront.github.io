<script setup lang="ts">
import { backendSkills, contacts, frontendSkills } from '~/content'
import { bootLog } from '~/content/bootLog'
import {
  SCENE_STOP_FRACTIONS,
  scrollToSceneFraction,
} from '~/utils/scene'

const config = useRuntimeConfig()
const { locale, t } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const {
  muted,
  volume,
  ensure: ensureAudio,
  setVolume,
  toggle: toggleAudio,
} = useAudioSettings()

const bootVisible = ref(true)
const sceneReady = ref(false)
const sceneFailed = ref(false)
const bootRequested = ref(false)
const bootLogEl = ref<HTMLElement | null>(null)
const visibleBootLines = ref(6)
const bootDone = ref(false)
const bootPinnedToBottom = ref(true)
const activeStop = ref(-1)
const hintVisible = ref(false)

if (import.meta.client && 'scrollRestoration' in history) {
  history.scrollRestoration = 'manual'
}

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

const finishBoot = () => {
  document.documentElement.classList.remove('boot-lock')
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  window.dispatchEvent(new Event('scene-reset-view'))
  bootVisible.value = false
}

const dismissBoot = () => {
  if (!sceneReady.value && !sceneIsOn()) {
    bootRequested.value = true
    return
  }

  finishBoot()
}

const onSceneReady = () => {
  sceneReady.value = true
  if (bootRequested.value) finishBoot()
}

const onSceneFailed = () => {
  sceneFailed.value = true
  document.documentElement.classList.remove('scene-on')
  finishBoot()
}

const isEditableTarget = (target: EventTarget | null) => {
  const element = target as HTMLElement | null
  return Boolean(
    element &&
      (element.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)),
  )
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (/^F\d+$/.test(event.key)) return

  if (bootVisible.value) {
    event.preventDefault()
    dismissBoot()
    return
  }

  if (isEditableTarget(event.target)) return

  const tag = (event.target as HTMLElement | null)?.tagName
  const forward =
    event.key === 'ArrowDown' ||
    event.key === 'ArrowRight' ||
    (event.key === ' ' && tag !== 'BUTTON' && tag !== 'A')
  const backward = event.key === 'ArrowUp' || event.key === 'ArrowLeft'

  if (!forward && !backward) return
  event.preventDefault()

  const maxScroll =
    document.documentElement.scrollHeight - window.innerHeight
  const current = maxScroll > 0 ? window.scrollY / maxScroll : 0
  const next = forward
    ? (SCENE_STOP_FRACTIONS.find((value) => value > current + 0.02) ?? 1)
    : ([...SCENE_STOP_FRACTIONS]
        .reverse()
        .find((value) => value < current - 0.02) ?? 0)

  scrollToSceneFraction(next)
}

const onActiveStopEvent = (event: Event) => {
  activeStop.value = (event as CustomEvent<number>).detail
}

const onHintEvent = (event: Event) => {
  hintVisible.value = Boolean((event as CustomEvent<boolean>).detail)
}

const stopKeys = ['about', 'frontend', 'backend', 'projects', 'terminal', 'contacts'] as const
const activeSectionLabel = computed(() => {
  const key = stopKeys[activeStop.value]
  return key ? t(`sections.${key}`) : t('nav.overview')
})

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
  window.scrollTo(0, 0)
  ensureAudio()
  window.addEventListener('scene-ready', onSceneReady)
  window.addEventListener('scene-failed', onSceneFailed)
  window.addEventListener('scene-active-stop', onActiveStopEvent)
  window.addEventListener('scene-hint', onHintEvent)
  window.addEventListener('keydown', onKeydown)

  if (sceneIsOn()) onSceneReady()
  startBootLog()
  void scrollBootLog()
})

onBeforeUnmount(() => {
  if (bootTimer) clearInterval(bootTimer)
  window.removeEventListener('scene-ready', onSceneReady)
  window.removeEventListener('scene-failed', onSceneFailed)
  window.removeEventListener('scene-active-stop', onActiveStopEvent)
  window.removeEventListener('scene-hint', onHintEvent)
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.classList.remove('boot-lock')
})

const currentLocale = computed<'en' | 'ru'>(() =>
  locale.value === 'ru' ? 'ru' : 'en',
)

const siteUrl = computed(() => config.public.siteUrl.replace(/\/+$/, ''))
const baseURL = config.app.baseURL.endsWith('/')
  ? config.app.baseURL
  : `${config.app.baseURL}/`
const publicPath = (path: string) => `${baseURL}${path.replace(/^\//, '')}`

const localeUrl = (code: 'en' | 'ru') =>
  `${siteUrl.value}${code === 'ru' ? '/ru' : ''}/`
const canonical = computed(() => localeUrl(currentLocale.value))
const ogImage = computed(() => `${siteUrl.value}/og-image.png`)

const knowsAbout = [
  ...new Set(
    [...frontendSkills, ...backendSkills].flatMap((group) => group.items),
  ),
]

useSeoMeta({
  title: t('meta.title'),
  description: t('meta.description'),
  author: `${t('meta.personName')} (Alaront)`,
  ogTitle: t('meta.title'),
  ogDescription: t('meta.description'),
  ogSiteName: 'Alaront Portfolio',
  ogType: 'website',
  ogUrl: canonical.value,
  ogImage: ogImage.value,
  ogImageAlt: t('meta.h1'),
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogLocale: currentLocale.value === 'ru' ? 'ru_RU' : 'en_US',
  ogLocaleAlternate: currentLocale.value === 'ru' ? ['en_US'] : ['ru_RU'],
  twitterCard: 'summary_large_image',
  twitterTitle: t('meta.title'),
  twitterDescription: t('meta.description'),
  twitterImage: ogImage.value,
  twitterImageAlt: t('meta.h1'),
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
    { rel: 'me', href: contacts.github },
    { rel: 'me', href: contacts.habr },
  ],
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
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
    description: t('meta.description'),
    jobTitle: t('meta.jobTitle'),
    image: ogImage.value,
    url: siteUrl.value,
    sameAs: [contacts.github, contacts.habr],
    knowsAbout,
    knowsLanguage: ['en', 'ru'],
  }),
  defineWebSite({
    name: 'Alaront — Frontend Developer Portfolio',
    description: t('meta.description'),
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
      @click="dismissBoot"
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
    <p v-if="sceneFailed" class="scene-status" role="status">
      {{ t('scene.unavailable') }}
    </p>
    <p class="sr-only" aria-live="polite">{{ activeSectionLabel }}</p>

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
      <button
        type="button"
        class="sound-btn"
        aria-label="Sound on/off"
        :aria-pressed="!muted"
        @click="toggleAudio"
      >
        SND
      </button>
      <VolumeSlider
        :volume="volume"
        :muted="muted"
        @update:volume="setVolume"
      />
    </header>

    <SceneNav :active="activeStop" />
    <p v-if="activeStop === -1" class="scroll-hint">{{ t('scroll') }}</p>
    <HintBar v-if="hintVisible" :text="t('monitor.offHint')" />

    <main id="content">
      <h1 class="sr-only">{{ t('meta.h1') }}</h1>
      <ScreenAbout />
      <ScreenFrontend />
      <ScreenBackend />
      <ScreenProjectsList />
      <ScreenProjectDetail />
      <ScreenTerminal />
      <ScreenContacts />
    </main>

    <div class="scroll-spacer" aria-hidden="true" />
  </div>
</template>
