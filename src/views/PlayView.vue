<script setup lang="ts">
import type { CameraMove } from '../game/types'
import { useReturn } from '../game/useReturn'
import { onMounted, computed, ref, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { findLevel, numberOf } from '../game/atlas'
import { checkpoint, resumeState, profile } from '../game/progress'
import { stage, sound, touring } from '../game/session'
import ViewsMenu from '../components/ViewsMenu.vue'
import Icon from '../components/Icon.vue'
import WorldViewport from '../components/WorldViewport.vue'

const level = findLevel(useRoute().params.id)!
const initial = resumeState(level)
const state = ref(initial)
const solved = ref(false)
const controls = computed(() => level.controls(state.value))
const ready = ref(false)
const goBack = useReturn()
function toBook() {
  goBack('atlas', level.id)
}
const homeButton = ref<HTMLButtonElement>(),
  winButton = ref<HTMLButtonElement>()
onMounted(() => homeButton.value?.focus({ preventScroll: true }))
const stop = ref<HTMLButtonElement>()
const moveName = ref<CameraMove>('tour')
function tour(move: CameraMove) {
  if (!stage.value || profile.still) return
  moveName.value = move
  touring.value = stage.value.startTour(() => {
    touring.value = false
    if (!solved.value) nextTick(() => homeButton.value?.focus({ preventScroll: true }))
  }, move)
  if (touring.value) nextTick(() => stop.value?.focus({ preventScroll: true }))
}
function save(next: string, done: boolean) {
  if (done) stage.value?.stopTour()
  state.value = next
  solved.value = done
  checkpoint(level, next, done)
  if (done) nextTick(() => winButton.value?.focus({ preventScroll: true }))
}
function restart() {
  stage.value?.reset()
  save('', false)
  sound.note(220)
  homeButton.value?.focus({ preventScroll: true })
}
</script>
<template>
  <section id="gameplay" :aria-label="level.name" :class="{ solved }" class="screen">
    <WorldViewport
      :world="level"
      view="play"
      :initial="initial"
      @checkpoint="save"
      @ready="ready = true"
    />
    <button
      v-if="touring"
      id="leave-tour"
      ref="stop"
      :aria-label="moveName === 'orbit' ? 'End slow orbit' : 'End scenic tour'"
      @click="stage?.stopTour()"
      @wheel.prevent="stage?.stopTour()"
    >
      <span>Tap to return</span>
    </button>
    <div
      id="instruments"
      v-if="ready && !touring"
      class="reader"
      role="group"
      aria-label="Around the island"
    >
      <button
        v-for="object in controls"
        :key="object.id"
        :aria-pressed="object.pressed"
        :aria-description="object.description"
        :class="object.pressed !== undefined ? 'switch' : 'instrument'"
        :disabled="solved && object.pressed !== undefined"
        @click="stage?.interact(object.id)"
        @focus="stage?.focus(object.id, true)"
        @blur="stage?.focus(object.id, false)"
      >
        {{ object.label }}
      </button>
    </div>
    <div v-if="!touring" class="tools left">
      <button
        class="round"
        ref="homeButton"
        id="home-button"
        title="Level select (Esc)"
        aria-label="Level select"
        @click="toBook"
      >
        <Icon name="book" />
      </button>

      <button
        v-if="ready"
        class="round"
        id="reset"
        title="Restart puzzle"
        aria-label="Restart puzzle"
        @click="restart"
      >
        <Icon name="restart" />
      </button>
      <button
        v-if="ready"
        class="round"
        id="recenter"
        title="Center camera (Space)"
        aria-label="Center camera"
        @click="stage?.recenter()"
      >
        <Icon name="crosshair" />
      </button>
    </div>
    <ViewsMenu
      v-if="ready && level.views && !solved && !touring"
      :views="level.views"
      :cinematic="!profile.still && !!stage?.cinematic"
      :orbit="!profile.still && !!stage?.hasOrbit"
      @tour="tour"
    />
    <div v-if="solved" id="discovery" role="status">
      <div class="pre">Level {{ numberOf(level) }} complete</div>
      <h2>{{ level.name }}</h2>

      <button class="secondary" id="return" ref="winButton" @click="toBook">
        Return to atlas <Icon name="right" />
      </button>
    </div>
  </section>
</template>

<style scoped>
#leave-tour {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: zoom-out;
  background: none;
  outline: 0;
  touch-action: none;
}
#leave-tour span {
  position: absolute;
  bottom: 8dvh;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.48em 0.98em;
  background: #031820bb;
  color: var(--pale);
  border: 1px solid #f6d18b61;
  border-radius: 25px;
  font-size: clamp(14px, 1.8vmin, 19px);
  animation: cinema 2.9s ease both;
}
@keyframes cinema {
  0%,
  100% {
    opacity: 0;
  }
  16%,
  75% {
    opacity: 1;
  }
}
.reader {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
#discovery {
  position: absolute;
  inset: auto 0 0;
  text-align: center;
  pointer-events: none;
  padding: 7vh 0 max(24px, 4dvh);
  background: linear-gradient(transparent, #03151ff5 64%);
  animation: enter 0.9s 0.9s ease both;
}
#discovery .pre {
  font-size: 16px;
  margin: 0 auto 3px;
}
#discovery .secondary {
  font-size: 17px;
  margin: 6px auto 0;
  width: fit-content;
  pointer-events: auto;
}
@media (max-width: 850px) {
  #discovery {
    padding-bottom: max(74px, 9dvh);
  }
}
@media (max-height: 540px) {
  #discovery {
    padding-bottom: 8px;
  }
  #discovery .pre {
    display: none;
  }
  #discovery .secondary {
    margin-top: 0;
    padding: 5px;
  }
}
#instruments:focus-within {
  clip-path: none;
  overflow: visible;
  top: 12%;
  left: 50%;
  width: 0;
  z-index: 2;
}
#instruments button {
  position: absolute;
  clip-path: inset(50%);
  width: 1px;
  height: 1px;
  overflow: hidden;
}
#instruments button:focus-visible {
  left: 0;
  transform: translateX(-50%);
  background: #091d26e6;
  color: var(--pale);
  padding: 0.45rem 0.8rem;
  white-space: nowrap;
  clip-path: none;
  width: max-content;
  height: auto;
}
</style>
