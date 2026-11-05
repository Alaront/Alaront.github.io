<script setup lang="ts">
const props = defineProps<{
  volume: number
  muted: boolean
}>()

const emit = defineEmits<{
  'update:volume': [value: number]
}>()

const { t } = useI18n()
const percent = computed(() => Math.round(props.volume * 100))

const onInput = (event: Event) => {
  const input = event.target as HTMLInputElement
  emit('update:volume', Number(input.value) / 100)
}
</script>

<template>
  <label class="volume-control" :class="{ muted }">
    <span class="volume-label" aria-hidden="true">VOL</span>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      :value="percent"
      :aria-label="t('volume')"
      @input="onInput"
    >
    <span class="volume-value">{{ percent }}%</span>
  </label>
</template>
