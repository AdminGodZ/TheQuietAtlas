<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '../game/types'
import { ranks, grade, award } from '../game/honours'
import RankMask from './RankMask.vue'
const props = defineProps<{ level: Level }>()
const current = computed(() => grade(props.level))
const rank = computed(() => award(props.level).rank)
</script>
<template>
  <span
    class="rank"
    :style="{ '--enamel': current.gem, '--gleam': current.light }"
    :aria-label="'Difficulty ' + rank + ' of ' + ranks.length + ', ' + current.name"
  >
    <RankMask :rank="rank" :key="rank" />
    <span class="degree">{{ current.name }}</span>
    <span class="rank-scale" aria-hidden="true">
      <i v-for="step in ranks.length" :key="step" :class="{ lit: step <= rank }" :style="{ '--step': step }"></i>
    </span>
  </span>
</template>
<style scoped>
/* The face, name and bars share one band, from the baseline up to the height of a capital. */
.rank {
  --band: 0.7em;
  display: inline-flex;
  align-items: baseline;
  gap: 0.7em;
  white-space: nowrap;
}
@supports (height: 1cap) {
  .rank {
    --band: 1cap;
  }
}
.rank .rank-mask {
  --size: 2.8em;
  width: auto;
  height: var(--size);
  aspect-ratio: auto;
  /* Its foot stands on the baseline, so lower it until its middle meets the middle of the band */
  position: relative;
  top: calc((var(--size) - var(--band)) / 2);
  margin-top: calc(var(--band) - var(--size));
}
.rank-scale {
  display: flex;
  align-items: flex-end;
  /* Whole pixels keep all ten bars equally wide */
  gap: 0.2em;
  gap: round(0.2em, 1px);
  height: var(--band);
}
.rank-scale i {
  width: 0.28em;
  width: round(0.28em, 1px);
  height: calc(36% + var(--step) * 6.4%);
  border-radius: 1em;
  background: currentColor;
  opacity: 0.17;
}
.rank-scale .lit {
  /* Deep enough to stand out on paper. The night asks for lighter bars. */
  background: linear-gradient(var(--bar-top, var(--enamel)), var(--bar-foot, color-mix(in srgb, var(--enamel) 74%, #1a0f12)));
  opacity: 1;
}
</style>
