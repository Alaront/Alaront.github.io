<script setup lang="ts">
import { backendSkills } from '~/content'
</script>

<template>
  <SkillScreen
    screen="be"
    title-key="sections.backend"
    command="neofetch --backend"
    logo="laravel"
    logo-label="laravel"
    :groups="backendSkills"
  />
</template>
