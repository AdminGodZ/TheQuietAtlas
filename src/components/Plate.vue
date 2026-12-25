<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { sound } from '../game/session'
defineProps<{ to: RouteLocationRaw }>()
</script>
<template>
  <RouterLink class="plate" :to="to" @click="sound.menu('open')">
    <span><slot /></span>
  </RouterLink>
</template>
