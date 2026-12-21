<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '../game/types'
import { profile } from '../game/progress'
import { award, difficulty } from '../game/honours'
import { medal } from './regalia'
const props = defineProps<{ level: Level; decorative?: boolean; large?: boolean }>()
const art = computed(() => medal(props.level))
const earned = computed(() => !!profile.entries[props.level.id]?.completed)
</script>
<template>
  <img
    :src="large ? art.full : art.small"
    class="medallion"
    :class="{ earned }"
    :alt="
      decorative
        ? ''
        : award(level).title + ', ' + difficulty(level) + (earned ? ', earned' : ', not earned')
    "
    :draggable="false"
    width="256"
    height="256"
  />
</template>
<style scoped>
.medallion {
  aspect-ratio: 1;
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  user-select: none;
  filter: grayscale(1) sepia(0.24) brightness(0.62) contrast(1.06);
  opacity: 0.72;
  transition:
    filter 0.28s,
    opacity 0.28s;
}
.medallion.earned {
  opacity: 1;
  filter: drop-shadow(0 0.2em 0.18em #050713a6);
}
</style>
