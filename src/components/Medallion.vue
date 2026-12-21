<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '../game/types'
import { profile } from '../game/progress'
import { award, difficulty } from '../game/honours'
const props = defineProps<{ level: Level; decorative?: boolean }>()
const images = import.meta.glob<string>('../assets/badges/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
const earned = computed(() => !!profile.entries[props.level.id]?.completed)
</script>
<template>
  <img
    :src="images['../assets/badges/' + level.id + '.svg']"
    class="medallion"
    :class="{ earned }"
    :alt="
      decorative
        ? ''
        : award(level).title + ', ' + difficulty(level) + (earned ? ', earned' : ', not earned')
    "
    :draggable="false"
    width="260"
    height="268"
  />
</template>
<style scoped>
.medallion {
  aspect-ratio: 260/268;
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  user-select: none;
  filter: grayscale(1) sepia(0.28) contrast(0.89);
  opacity: 0.64;
  transition:
    filter 0.28s,
    opacity 0.28s;
}
.medallion.earned {
  opacity: 1;
  filter: drop-shadow(0 0.17em 0.11em #0b081c58);
}
</style>
