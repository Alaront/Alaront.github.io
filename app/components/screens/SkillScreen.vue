<script setup lang="ts">
import { projects } from '~/content'
import type { SkillGroup } from '~/content/types'
import { useProjectSelection } from '~/composables/useProjectSelection'
import { scrollToSceneStop } from '~/utils/scene'

const props = defineProps<{
  screen: 'fe' | 'be'
  titleKey: string
  groups: SkillGroup[]
  logo: 'vue' | 'laravel'
  logoLabel: string
  command: string
}>()

const { t } = useI18n()
const { select } = useProjectSelection()
const hovered = ref<string | null>(null)

const usedIn = computed(() => {
  if (!hovered.value) return []
  const needle = hovered.value.toLowerCase()
  return projects
    .filter((project) =>
      project.stack.some((item) => item.toLowerCase() === needle),
    )
    .map((project) => project.name)
})

const selectTechnology = (technology: string) => {
  const needle = technology.toLowerCase()
  const index = projects.findIndex((project) =>
    project.stack.some((item) => item.toLowerCase() === needle),
  )
  if (index === -1) return

  select(index)
  scrollToSceneStop(3)
}
</script>

<template>
  <section
    :id="`screen-${props.screen}`"
    class="screen"
    :data-screen="props.screen"
    :aria-labelledby="`h-${props.screen}`"
  >
    <h2 :id="`h-${props.screen}`" class="screen-title">
      {{ t(props.titleKey) }}
    </h2>

    <div class="screen-head">
      <span class="term-prompt">alexander@portfolio:~$</span>
      {{ props.command }}
    </div>

    <div class="skill-layout">
      <div class="skill-rows">
        <dl class="neo-rows">
        <div v-for="group in props.groups" :key="group.key" class="neo-row">
          <dt>{{ group.label }}</dt>
          <dd class="tech-list">
            <template v-for="(item, index) in group.items" :key="item">
              <span v-if="index > 0" class="tech-separator">·</span>
              <button
                type="button"
                class="tech"
                @mouseenter="hovered = item"
                @mouseleave="hovered = null"
                @focus="hovered = item"
                @blur="hovered = null"
                @click="selectTechnology(item)"
              >
                {{ item }}
              </button>
            </template>
          </dd>
        </div>
        </dl>
        <p class="used-in">
          <template v-if="usedIn.length">
            {{ t('projects.usedIn') }}: {{ usedIn.join(', ') }}
          </template>
        </p>
      </div>

      <div class="skill-logo-wrap">
        <svg
          v-if="props.logo === 'vue'"
          class="skill-logo"
          :class="{ 'is-fast': hovered }"
          viewBox="0 0 100 90"
          aria-hidden="true"
        >
          <polygon points="0,0 20,0 50,52 80,0 100,0 50,90" fill="currentColor" />
          <polygon
            points="20,0 40,0 50,17 60,0 80,0 50,52"
            fill="var(--dim)"
          />
        </svg>
        <svg
          v-else
          class="skill-logo laravel-logo"
          :class="{ 'is-fast': hovered }"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <polygon points="50,6 90,28 50,50 10,28" fill="currentColor" />
          <polygon points="10,28 50,50 50,94 10,72" fill="var(--dim)" />
          <polygon
            points="50,50 90,28 90,72 50,94"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
          />
        </svg>
        <span class="dim">{{ props.logoLabel }}</span>
      </div>
    </div>
  </section>
</template>
