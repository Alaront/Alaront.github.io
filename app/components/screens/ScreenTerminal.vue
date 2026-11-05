<script setup lang="ts">
import {
  runTerminalCommand,
  terminalUser,
  type TerminalContext,
  type TerminalEffect,
  type TerminalTheme,
  wrapTerminalLine,
} from '~/content/terminal'
import { useAudioSettings } from '~/composables/useAudioSettings'
import { scrollToSceneStop } from '~/utils/scene'

const { t, locale, setLocale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const { muted, setMuted } = useAudioSettings()

const theme = ref<TerminalTheme>('green')
const output = ref<string[]>([t('terminal.welcome')])
const input = ref('')
const history = ref<string[]>([])
const historyIndex = ref(0)
const commands = ['help', 'ls', 'whoami', 'projects', 'coffee', 'theme']

let matrixTimer: ReturnType<typeof setInterval> | undefined

const outputText = computed(() =>
  output.value.flatMap(wrapTerminalLine).slice(-12).join('\n'),
)

const screenStops = {
  ab: 0,
  fe: 1,
  be: 2,
  pl: 3,
  ct: 5,
} as const

const play = (event: string) => {
  window.dispatchEvent(new CustomEvent(event))
}

const applyTheme = (value: TerminalTheme) => {
  theme.value = value
  const color = value === 'green' ? '#6bff9e' : '#ffb347'
  document.documentElement.style.setProperty('--ph', color)
  window.dispatchEvent(new CustomEvent('scene-theme', { detail: color }))
}

const switchLanguage = async (value: 'en' | 'ru') => {
  if ((locale.value === 'ru' ? 'ru' : 'en') === value) return

  const path = switchLocalePath(value)
  if (path && typeof window !== 'undefined') {
    window.history.replaceState(null, '', path)
  }
  await setLocale(value)
}

const startMatrix = () => {
  if (matrixTimer) clearInterval(matrixTimer)
  let count = 0
  matrixTimer = setInterval(() => {
    const line = Array.from({ length: 30 }, () =>
      Math.random() < 0.5 ? '0' : '1',
    ).join(' ')
    output.value.push(line)
    if (++count > 5 && matrixTimer) {
      clearInterval(matrixTimer)
      matrixTimer = undefined
      output.value.push(t('terminal.matrixWake'))
    }
  }, 150)
}

const applyEffect = (effect: TerminalEffect) => {
  switch (effect.type) {
    case 'goto':
      scrollToSceneStop(screenStops[effect.screen])
      break
    case 'theme':
      if (effect.value !== 'toggle') applyTheme(effect.value)
      break
    case 'sound':
      if (effect.value === 'on') setMuted(false)
      if (effect.value === 'off') setMuted(true)
      break
    case 'lang':
      void switchLanguage(effect.value)
      break
    case 'glitch':
      window.dispatchEvent(new CustomEvent('scene-glitch'))
      break
    case 'matrix':
      startMatrix()
      break
    case 'ding':
      play('scene-audio-ding')
      break
    case 'clear':
      output.value = []
      break
  }
}

const runValue = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return

  history.value.push(trimmed)
  historyIndex.value = history.value.length
  output.value.push(`$ ${trimmed}`)

  const context: TerminalContext = {
    t: (key, params) => t(key, params ?? {}),
    muted: muted.value,
    theme: theme.value,
    history: [...history.value],
    now: new Date(),
    random: Math.random,
  }
  const result = runTerminalCommand(trimmed, context)
  output.value.push(...result.lines)
  result.effects?.forEach(applyEffect)
}

const onKeydown = (event: KeyboardEvent) => {
  event.stopPropagation()

  if (event.key === 'Enter') {
    event.preventDefault()
    runValue(input.value)
    input.value = ''
    play('scene-audio-click')
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (historyIndex.value > 0) {
      historyIndex.value--
      input.value = history.value[historyIndex.value] ?? ''
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    historyIndex.value = Math.min(
      history.value.length,
      historyIndex.value + 1,
    )
    input.value = history.value[historyIndex.value] ?? ''
    return
  }

  if (event.key.toLowerCase() === 'l' && event.ctrlKey) {
    event.preventDefault()
    output.value = []
    return
  }

  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
    play('scene-audio-key')
  }
}

const runChip = (command: string) => {
  runValue(command)
  play('scene-audio-click')
}

onBeforeUnmount(() => {
  if (matrixTimer) clearInterval(matrixTimer)
})
</script>

<template>
  <section
    id="screen-tm"
    class="screen"
    data-screen="tm"
    aria-labelledby="h-tm"
  >
    <h2 id="h-tm" class="screen-title">{{ t('sections.terminal') }}</h2>

    <div class="screen-head">
      <span class="term-prompt">{{ terminalUser }}@portfolio:~$</span> _
      <span class="dim">(type help)</span>
    </div>

    <pre class="terminal-output" role="log" aria-live="polite">{{ outputText }}</pre>

    <div class="terminal-input-row">
      <span class="term-prompt">$</span>
      <input
        v-model="input"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :aria-label="t('terminal.inputLabel')"
        @keydown="onKeydown"
      >
    </div>

    <div class="terminal-chips">
      <button
        v-for="command in commands"
        :key="command"
        type="button"
        @click="runChip(command)"
      >
        {{ command }}
      </button>
    </div>
  </section>
</template>
