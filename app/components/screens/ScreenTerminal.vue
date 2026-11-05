<script setup lang="ts">
import { terminalUser } from '~/content'

const { t } = useI18n()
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

    <pre class="terminal-preview">$ help
{{ t('terminal.welcome') }}
{{ t('terminal.hint') }}</pre>

    <div class="terminal-chips" aria-hidden="true">
      <span v-for="command in ['help', 'ls', 'whoami', 'projects', 'coffee', 'theme']" :key="command">
        {{ command }}
      </span>
    </div>
  </section>
</template>
