<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type { View, World } from '../game/types'
import { stage, sound, panel } from '../game/session'
import { profile } from '../game/progress'

const props = defineProps<{ world: World; view: View; initial?: string }>()
const emit = defineEmits<{ checkpoint: [value: string, solved: boolean]; ready: [] }>()
const host = ref<HTMLDivElement>()
const loaded = ref(false)
const error = ref('')
const retry = ref(0)
let mounted = false

function sync() {
  if (mounted) stage.value?.animate(!document.hidden && !panel.value, profile.still)
}
watch([panel, () => profile.still], sync)
document.addEventListener('visibilitychange', sync)

function detach() {
  if (mounted) stage.value?.detach()
  mounted = false
}
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', sync)
  detach()
})

watch(
  [host, () => props.world.id, retry],
  async ([element], _, onCleanup) => {
    if (!element) return
    let disposed = false
    onCleanup(() => {
      disposed = true
      detach()
    })
    loaded.value = false
    error.value = ''
    try {
      const [{ makeStage }, build] = await Promise.all([import('../world/scene'), props.world.load()])
      if (disposed) return
      const live = (stage.value ??= makeStage(sound))
      live.attach(element, build, props.view, props.initial ?? '', (value, done) =>
        emit('checkpoint', value, done),
      )
      mounted = true
      sync()
      requestAnimationFrame(() => {
        if (disposed) return
        loaded.value = true
        emit('ready')
      })
    } catch (e) {
      if (disposed) return
      console.error(e)
      error.value =
        e instanceof Error && e.message.includes('WebGL')
          ? e.message
          : 'Could not load the island. Check your connection and try again.'
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="viewport" :class="[view, { loaded }]" :aria-busy="!loaded && !error">
    <div ref="host" class="mount"></div>
    <div class="waiting" v-if="!loaded && !error" role="status" aria-label="Loading island">
      <svg viewBox="0 0 180 100"><use href="#crest" /></svg>
    </div>
    <div v-if="error" class="unavailable" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="retry++">Try again</button>
    </div>
  </div>
</template>

<style scoped>
.viewport,
.mount {
  position: absolute;
  inset: 0;
  min-width: 0;
  min-height: 0;
}
.mount {
  opacity: 0;
  transition: opacity 0.65s ease;
}
.loaded .mount {
  opacity: 1;
}
.mount :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  outline: none;
  cursor: grab;
}
.waiting,
.unavailable {
  position: absolute;
  inset: 0;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1em;
  text-align: center;
  color: var(--pale);
}
.title :is(.waiting, .unavailable) {
  left: 42%;
}
.waiting svg {
  width: 92px;
  color: var(--brass);
  animation: blink 1.5s ease-in-out infinite;
}
.unavailable p {
  max-width: 27ch;
}
.unavailable button {
  border-bottom: 1px solid currentColor;
}
.atlas :is(.waiting, .unavailable) {
  color: #473219;
}
@keyframes blink {
  50% {
    opacity: 0.35;
  }
}
@media (max-aspect-ratio: 4/5) {
  .title :is(.waiting, .unavailable) {
    left: 0;
    bottom: 50%;
  }
}
</style>
