<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { panel, audible, setSound, stage, sound, touring } from './game/session'
import { profile } from './game/progress'
import AboutGame from './components/AboutGame.vue'
import BadgeCase from './components/BadgeCase.vue'
import MenuPanel from './components/MenuPanel.vue'
import Symbols from './components/Symbols.vue'
import Icon from './components/Icon.vue'

import { useReturn } from './game/useReturn'
const route = useRoute()
const goBack = useReturn()
const full = ref(false),
  supported = ref(!!document.fullscreenEnabled)
const fullLabel = computed(() => (full.value ? 'Exit full screen' : 'Full screen'))
const audioLabel = computed(() => (audible.value ? 'Mute sound' : 'Enable sound'))
function syncFullscreen() {
  full.value = !!document.fullscreenElement
}
async function fullscreen() {
  sound.menu('press')
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    supported.value = false
  }
}
function key(e: KeyboardEvent) {
  if (
    e.defaultPrevented ||
    panel.value ||
    document.fullscreenElement ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return
  if (touring.value) {
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      stage.value?.stopTour()
    }
    return
  }
  if (e.key === 'Escape') {
    if (route.name === 'play' && stage.value?.zoomed) {
      stage.value.recenter()
      return
    }
    if (route.name === 'play') goBack('atlas', String(route.params.id))
    else if (route.name === 'atlas') goBack('title')
  }
  if (route.name === 'title' && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
    const buttons = [...document.querySelectorAll<HTMLElement>('#home nav a, #home nav button')]
    const current = buttons.findIndex((b) => b === document.activeElement)
    buttons[
      current < 0 ? 0 : (current + buttons.length + (e.key === 'ArrowUp' ? -1 : 1)) % buttons.length
    ]?.focus()
    e.preventDefault()
  }
}
onMounted(() => {
  document.addEventListener('keydown', key)
  document.addEventListener('fullscreenchange', syncFullscreen)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', key)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  stage.value?.dispose()
  stage.value = undefined
  sound.dispose()
})
</script>
<template>
  <main id="game" :class="[{ still: profile.still }, String(route.name)]">
    <Symbols />
    <RouterView v-slot="{ Component }"
      ><component :is="Component" :key="route.name === 'play' ? route.fullPath : route.name"
    /></RouterView>
    <div v-if="!touring" class="tools right">
      <button
        v-if="route.name !== 'title'"
        class="round"
        aria-label="Settings"
        title="Settings"
        @click="panel = 'settings'"
      >
        <Icon name="dial" />
      </button>
      <button
        class="round"
        id="sound"
        :aria-label="audioLabel"
        :title="audioLabel"
        @click="setSound(!audible)"
      >
        <Icon :name="audible ? 'audible' : 'muted'" />
      </button>
      <button
        v-if="supported"
        class="round"
        id="fullscreen"
        :aria-label="fullLabel"
        :title="fullLabel"
        @click="fullscreen"
      >
        <Icon :name="full ? 'shrink' : 'expand'" />
      </button>
    </div>
    <BadgeCase v-if="panel === 'badges'" />
    <AboutGame v-else-if="panel === 'about'" />
    <MenuPanel v-else />
  </main>
</template>
