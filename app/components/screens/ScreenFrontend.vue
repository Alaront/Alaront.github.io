<script setup lang="ts">
import { frontendSkills } from '~/content'
</script>

<template>
  <SkillScreen
    screen="fe"
    title-key="sections.frontend"
    command="neofetch --frontend"
    logo="vue"
    logo-label="vue"
    :groups="frontendSkills"
  />
</template>
