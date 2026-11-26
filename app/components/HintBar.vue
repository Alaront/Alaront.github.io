<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <p class="hint-bar" role="status" aria-live="polite">{{ text }}</p>
</template>
