<script setup lang="ts">
const props = defineProps<{
  level: number
  muted: boolean
}>()

const thresholds = [0.05, 0.12, 0.22, 0.35, 0.55]
const activeCount = computed(() => {
  if (props.muted) return 0
  return thresholds.filter((threshold) => props.level >= threshold).length
})
const percent = computed(() =>
  Math.round((props.muted ? 0 : props.level) * 100),
)
</script>

<template>
  <div
    class="volume-meter"
    role="meter"
    aria-label="Volume level"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
  >
    <span
      v-for="(threshold, index) in thresholds"
      :key="threshold"
      class="volume-bar"
      :class="{ active: index < activeCount }"
      :style="{ height: `${6 + index * 3}px` }"
    />
  </div>
</template>
