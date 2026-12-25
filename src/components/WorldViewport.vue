<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { View, World } from '../game/types'
import { stage, standing, sound, panel } from '../game/session'
import { profile } from '../game/progress'
import { startIsland } from './islandFiles'
import { fetchPictures, frugal, tallBook, type Preview } from './previews'
import { settled } from './settled'

const props = defineProps<{ world: World; view: View; initial?: string; preview?: Preview }>()
const emit = defineEmits<{ checkpoint: [value: string, solved: boolean]; ready: []; pictured: [] }>()
const host = ref<HTMLDivElement>()
const loaded = ref(false)
const asleep = ref(false)
const error = ref('')
const retry = ref(0)
// Once the site has been updated, the code this page would load next is gone from
// the host. Some browsers also remember a failed import. A fresh page solves both.
let outdated = false
const missing = () => {
  outdated = true
}
window.addEventListener('vite:preloadError', missing)
onBeforeUnmount(() => window.removeEventListener('vite:preloadError', missing))
function again() {
  if (outdated && navigator.onLine) location.reload()
  else retry.value++
}
let mounted = false

function sync() {
  if (mounted) stage.value?.animate(!document.hidden && !panel.value, profile.still, profile.rest)
}
watch([panel, () => profile.still, () => profile.rest], sync)
document.addEventListener('visibilitychange', sync)

function detach() {
  if (mounted) stage.value?.detach()
  mounted = false
}
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', sync)
  detach()
})

// The photograph looks just like the island, which takes megabytes to fetch and
// a graphics card to draw. Leave it be until somebody turns to it or stays on
// the page, so that leafing through the book costs next to nothing.
const pause = 1000
let wake = () => {}
const near = settled(() => wake())
defineExpose({ wake: () => wake() })

// The island whose photograph is on the page.
const pictured = ref('')
const small = computed(() => {
  if (!props.preview || frugal()) return
  const { wide, tall } = props.preview.small
  return { '--wide': `url("${wide}")`, '--tall': `url("${tall}")` }
})
function show() {
  pictured.value = props.world.id
  emit('pictured')
  void fetchPictures()
}

watch(
  [host, () => props.world.id, retry],
  async ([element, , attempt], [, , before], onCleanup) => {
    if (!element) return
    sound.place(props.view === 'atlas' ? 'atlas' : props.world.id)
    let disposed = false,
      timer = 0
    onCleanup(() => {
      disposed = true
      window.clearTimeout(timer)
      wake = () => {}
      detach()
    })
    // Somebody who asks for another try is waiting for it.
    const again = attempt !== before
    loaded.value = false
    error.value = ''
    asleep.value = !!props.preview && !again && !(stage.value && standing.id === props.world.id)
    try {
      if (asleep.value) {
        await new Promise<void>((resume) => {
          wake = resume
          if (!frugal()) timer = window.setTimeout(resume, pause)
        })
        asleep.value = false
        if (disposed) return
      }
      if (props.view !== 'title') startIsland(props.world.id)
      const [{ makeStage }, build] = await Promise.all([import('../world/scene'), props.world.load()])
      if (disposed) return
      const live = (stage.value ??= makeStage(sound))
      if (standing.id !== props.world.id) standing.id = ''
      await live.prepare(build)
      if (disposed) return
      standing.id = props.world.id
      live.attach(element, build, props.view, props.initial ?? '', (value, done) =>
        emit('checkpoint', value, done),
      )
      mounted = true
      sync()
      requestAnimationFrame(() => {
        if (disposed) return
        loaded.value = true
        emit('ready')
        void fetchPictures()
      })
    } catch (e) {
      if (disposed) return
      void fetchPictures()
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
  <div
    class="viewport"
    :class="[view, { loaded }]"
    :aria-busy="!loaded && !error && !asleep"
    @pointerdown="wake()"
    v-on="near"
  >
    <picture
      v-if="preview && !error"
      :key="world.id"
      class="photograph"
      :class="{ coming: pictured !== world.id }"
      :style="small"
    >
      <source :media="tallBook" :srcset="preview.tall" />
      <img :src="preview.wide" alt="" decoding="sync" :draggable="false" @load="show" />
    </picture>
    <div ref="host" class="mount"></div>
    <div class="waiting" v-if="!preview && !loaded && !error" role="status" aria-label="Loading island">
      <svg viewBox="0 0 180 100"><use href="#crest" /></svg>
    </div>
    <div v-if="error" class="unavailable" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="again">Try again</button>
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
.photograph img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  user-select: none;
  cursor: grab;
}
/* A small copy stands in for a photograph that is still on its way. */
.coming img {
  background: var(--wide) center / contain no-repeat;
}
@media (max-aspect-ratio: 1/1) {
  .coming img {
    background-image: var(--tall);
  }
}
/* Fade the live island in over its photograph, then take the photograph away. */
.photograph ~ .mount {
  transition: none;
}
.loaded .photograph ~ .mount {
  transition: opacity 0.3s ease;
}
.loaded .photograph {
  visibility: hidden;
  transition: visibility 0s 0.3s;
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
@media (orientation: portrait) {
  .title :is(.waiting, .unavailable) {
    left: 0;
    bottom: 50%;
  }
}
@media (orientation: portrait) and (max-height: 520px) {
  .title .unavailable {
    padding-inline: 10px 24%;
    font-size: 14px;
  }
}
</style>
