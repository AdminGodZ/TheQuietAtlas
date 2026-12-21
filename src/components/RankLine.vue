<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '../game/types'
import { ranks, grade, award } from '../game/honours'
import RankMask from './RankMask.vue'
const props = defineProps<{ level: Level }>()
const current = computed(() => grade(props.level))
const rank = computed(() => award(props.level).rank)
// Ten claws, each longer than the last.
const claws = ranks.map((_, i) => {
  const h = 9 + i * 1.35
  const at = (y: number) => (22 - y).toFixed(2)
  return {
    x: 6 + i * 9.6,
    edge: `M1.6 ${at(h)}C3.4 ${at(h * 0.62)} 4 ${at(h * 0.3)} 2.4 22H-3.2C-3.6 ${at(h * 0.34)}-2 ${at(h * 0.64)} 1.6 ${at(h)}Z`,
    face: `M1 ${at(h - 2.9)}C2.4 ${at(h * 0.55)} 2.8 ${at(h * 0.3)} 1.5 21H-2.2C-2.5 ${at(h * 0.34)}-1.3 ${at(h * 0.58)} 1 ${at(h - 2.9)}Z`,
    shine: `M1 ${at(h - 2.9)}C-0.1 ${at(h * 0.5)}-0.6 ${at(h * 0.3)}-0.7 21H-2.2C-2.5 ${at(h * 0.34)}-1.3 ${at(h * 0.58)} 1 ${at(h - 2.9)}Z`,
  }
})
</script>
<template>
  <span
    class="rank"
    :style="{ '--enamel': current.gem, '--gleam': current.light, '--stone': current.shade }"
    :aria-label="'Difficulty ' + rank + ' of ' + ranks.length + ', ' + current.name"
  >
    <RankMask :rank="rank" :key="rank" />
    <span class="degree">{{ current.name }}</span>
    <svg class="rank-scale" viewBox="0 0 98 23" aria-hidden="true">
      <g v-for="(claw, i) in claws" :key="i" :transform="'translate(' + claw.x + ' 0.5)'">
        <path
          :d="claw.edge"
          :fill="i < rank ? 'var(--edge-metal, #ffe2a6)' : 'currentColor'"
          :opacity="i < rank ? 1 : 0.2"
        />
        <path v-if="i < rank" :d="claw.face" fill="var(--enamel)" />
        <path v-if="i < rank" :d="claw.shine" fill="var(--gleam)" opacity="0.62" />
      </g>
    </svg>
  </span>
</template>
<style scoped>
.rank {
  display: inline-flex;
  align-items: center;
  gap: 0.6em;
  white-space: nowrap;
  font-weight: 500;
}
.rank .rank-mask {
  width: 2.8em;
  margin: -0.75em 0;
}
.rank-scale {
  display: block;
  width: 5.6em;
  height: auto;
  color: inherit;
  overflow: visible;
}
</style>
