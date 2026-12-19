<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { sound } from '../game/session'
import Icon from './Icon.vue'
defineProps<{ to: RouteLocationRaw; icon: string }>()
function chime() {
  sound.note(293.66)
  sound.note(440, 0.14)
}
</script>
<template>
  <RouterLink class="plate" :to="to" @click="chime">
    <svg class="rim" aria-hidden="true" viewBox="0 0 300 66"><use href="#frame" /></svg>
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
.plate:is(:hover, :focus-visible) {
  transform: translateY(-2px);
  filter: brightness(1.17) drop-shadow(0 4px 13px #ebba694d);
}
.plate:active {
  transform: scale(0.98);
}
</style>
