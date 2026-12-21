<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '../game/types'
import { ranks, grade, award } from '../game/honours'
const props = defineProps<{ level: Level }>()
const current = computed(() => grade(props.level))
const rank = computed(() => award(props.level).rank)
</script>
<template>
  <span
    class="rank"
    :style="{ '--enamel': current.gem, '--gleam': current.light, '--stone': current.shade }"
    :aria-label="'Difficulty ' + rank + ' of ' + ranks.length + ', ' + current.name"
  >
    <span class="degree">{{ current.name }}</span>
    <svg class="rank-scale" viewBox="0 0 157 18" aria-hidden="true">
      <g v-for="(_, i) in ranks" :key="i" :transform="'translate(' + (8 + i * 15.67) + ' 9)'">
        <path
          d="M0-8 6.4 0 0 8-6.4 0Z"
          :stroke="i < rank ? 'var(--edge-metal, #ffe2a6)' : 'currentColor'"
          :opacity="i < rank ? 1 : 0.34"
          stroke-width="1.1"
          :fill="i < rank ? 'var(--stone)' : 'none'"
        />
        <path v-if="i < rank" d="M0-6 4.5 0 0 6-4.5 0Z" fill="var(--enamel)" />
        <path v-if="i < rank" d="M0-6V0H-4.5ZM0 0L4.5 0 0 6Z" fill="var(--gleam)" />
      </g>
    </svg>
  </span>
</template>
<style scoped>
.rank {
  display: inline-flex;
  align-items: center;
  gap: 0.7em;
  white-space: nowrap;
  font-weight: 500;
}
.rank-scale {
  display: block;
  width: 7.61em;
  height: auto;
  color: inherit;
}
</style>
