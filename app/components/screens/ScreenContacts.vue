<script setup lang="ts">
import { contacts } from '~/content'

const { t } = useI18n()
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const fallbackCopy = () => {
  const input = document.createElement('textarea')
  input.value = contacts.email
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.appendChild(input)
  input.select()
  document.execCommand('copy')
  input.remove()
}

const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(contacts.email)
  } catch {
    fallbackCopy()
  }

  copied.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    copied.value = false
  }, 1500)
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <section
    id="screen-ct"
    class="screen"
    data-screen="ct"
    aria-labelledby="h-ct"
  >
    <h2 id="h-ct" class="screen-title">{{ t('sections.contacts') }}</h2>

    <div class="screen-head">
      <span class="term-prompt">alexander@portfolio:~$</span> ssh contact
    </div>
    <p class="dim connected">{{ t('contacts.connected') }}</p>

    <div class="contact-actions">
      <a class="contact-btn primary" :href="`mailto:${contacts.email}`">
        <span>{{ t('contacts.write') }}</span>
        <span>{{ contacts.email }}</span>
      </a>

      <button type="button" class="contact-btn" @click="copyEmail">
        <span>{{ t('contacts.copy') }}</span>
        <span class="dim">
          {{ copied ? t('contacts.copied') : t('contacts.clickToCopy') }}
        </span>
      </button>

      <a
        class="contact-btn"
        :href="contacts.github"
        target="_blank"
        rel="noopener"
      >
        <span>{{ t('contacts.github') }}</span>
        <span class="dim">github.com/Alaront ↗</span>
      </a>

      <a
        class="contact-btn"
        :href="contacts.habr"
        target="_blank"
        rel="noopener"
      >
        <span>{{ t('contacts.habr') }}</span>
        <span class="dim">career.habr.com/alaront ↗</span>
      </a>
    </div>
  </section>
</template>
