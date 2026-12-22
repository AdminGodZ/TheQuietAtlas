<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { sound } from '../game/session'
import Icon from './Icon.vue'
defineProps<{ to: RouteLocationRaw; icon: string; gilt?: boolean }>()
function chime() {
  sound.note(293.66)
  sound.note(440, 0.14)
}
</script>
<template>
  <RouterLink class="plate" :class="{ gilt }" :to="to" @click="chime">
    <svg class="rim" aria-hidden="true" viewBox="0 0 300 66">
      <g v-if="gilt">
        <path d="M2 33 16 6H284L298 33 284 60H16Z" stroke="#f1c278" fill="#0a1a31" />
        <path d="M6 33 19 9H281L294 33 281 57H19Z" fill="url(#gold)" />
        <path
          d="M10 33 21 12H279L290 33 279 54H21Z"
          stroke="currentColor"
          stroke-width=".6"
          fill="none"
          opacity=".67"
        />
        <path d="M13 33l9-5 9 5-9 5Zm274 0-9-5-9 5 9 5Z" fill="currentColor" />
        <path d="M1 33h43m212 0h43" stroke="currentColor" stroke-width=".7" />
        <use href="#star" x="40" y="28" width="10" height="10" />
        <use href="#star" x="250" y="28" width="10" height="10" />
      </g>
      <use v-else href="#frame" />
    </svg>
    <span><Icon :name="icon" /><slot /></span>
  </RouterLink>
</template>
<style scoped>
.plate {
  color: var(--brass);
  display: grid;
  place-items: center;
  filter: drop-shadow(0 5px 9px #0004);
  transition:
    filter 0.3s,
    transform 0.3s;
  text-decoration: none;
  font-size: 1em;
  width: 16em;
  max-width: 100%;
  border-radius: 14px;
  min-height: 44px;
}
.rim,
.plate span {
  grid-area: 1/1;
}
.rim {
  width: 100%;
  height: auto;
}
.plate span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7em;
  font: 500 1em/1 var(--title);
  letter-spacing: 0.075em;
  color: #fff3d1;
}
.plate .icon {
  width: 1.23em;
  height: 1.23em;
  color: #f4d598;
  stroke-width: 1.47;
}
.plate.gilt,
.gilt span,
.gilt .icon {
  color: #142039;
}
.gilt span {
  text-shadow: 0 1px #fff0c46b;
}
.gilt .icon {
  stroke-width: 1.72;
}
.plate:is(:hover, :focus-visible) {
  transform: translateY(-2px);
  filter: brightness(1.17) drop-shadow(0 4px 13px #ebba694d);
}
.plate:active {
  transform: scale(0.98);
}
</style>
