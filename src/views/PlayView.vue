<script setup lang="ts">
import { useReturn } from '../game/useReturn'
import { onMounted, computed, ref, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { findLevel, numberOf } from '../game/atlas'
import { checkpoint, resumeState } from '../game/progress'
import { stage, sound } from '../game/session'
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
function save(next: string, done: boolean) {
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
    <div id="instruments" v-if="ready" class="reader" role="group" aria-label="Around the island">
      <button
        v-for="object in controls"
        :key="object.id"
        :aria-pressed="object.pressed"
        :class="object.pressed !== undefined ? 'switch' : 'instrument'"
        :disabled="solved && object.pressed !== undefined"
        @click="stage?.interact(object.id)"
        @focus="stage?.focus(object.id, true)"
        @blur="stage?.focus(object.id, false)"
      >
        {{ object.label }}
      </button>
    </div>
    <div class="tools left">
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
