<script setup lang="ts">
import type { CameraMove } from '../game/types'
import { useReturn } from '../game/useReturn'
import { onMounted, computed, ref, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { findLevel, numberOf } from '../game/atlas'
import { checkpoint, resumeState, profile } from '../game/progress'
import { award, grade } from '../game/honours'
import Medallion from '../components/Medallion.vue'
import RankLine from '../components/RankLine.vue'
import { stage, sound, touring, showBadges } from '../game/session'
import ViewsMenu from '../components/ViewsMenu.vue'
import Icon from '../components/Icon.vue'
import WorldViewport from '../components/WorldViewport.vue'

const level = findLevel(useRoute().params.id)!
const initial = resumeState(level)
const collected = ref(!!profile.entries[level.id]?.completed)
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
  collected.value = !!profile.entries[level.id]?.completed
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
    <section
      v-if="solved"
      id="discovery"
      role="status"
      aria-live="polite"
      :style="{ '--gem': grade(level).gem }"
    >
      <div class="pre">Level {{ numberOf(level) }} complete</div>
      <div class="sash">
        <button class="award" @click="showBadges(level.id)" aria-label="Inspect earned badge">
          <Medallion large :level="level" />
        </button>
        <div class="inscription">
          <h2>{{ level.name }}</h2>
          <p class="award-name">
            {{ collected ? 'Badge earned' : 'New badge' }} · {{ award(level).title }}
          </p>
          <RankLine :level="level" />
        </div>
      </div>
      <div class="actions">
        <button class="secondary" @click="showBadges(level.id)" id="view-badges">
          <Icon name="badge" /> Badges
        </button>
        <button class="secondary" id="return" ref="winButton" @click="toBook">
          Return to atlas <Icon name="right" />
        </button>
      </div>
    </section>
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
  padding: 9vh 12px max(23px, 3dvh);
  background: linear-gradient(transparent, #051924ec 47%, #03121ef7 91%);
  animation: enter 0.717s 0.34s ease both;
}
#discovery .pre {
  white-space: nowrap;
  font-size: clamp(13px, 1.27vw, 17px);
  margin-bottom: 3px;
}
#discovery button {
  pointer-events: auto;
}
.sash,
.actions {
  display: flex;
  align-items: center;
  justify-content: center;
}
.sash {
  gap: clamp(16px, 2.45vw, 36px);
  margin: 0 auto;
}
.award {
  position: relative;
  isolation: isolate;
  width: clamp(124px, 27dvh, 290px);
  flex: none;
  animation: pin 0.916s 0.317s cubic-bezier(0.2, 0.97, 0.41, 1.217) both;
}
.award::before {
  pointer-events: none;
  content: '';
  position: absolute;
  inset: -36%;
  background: radial-gradient(closest-side, var(--gem), transparent);
  opacity: 0.55;
  z-index: -1;
}
.award:hover {
  filter: brightness(1.14);
}
.inscription {
  text-align: left;
}
.inscription h2 {
  line-height: 1.13;
  font-size: clamp(25px, 3.047vw, 44px);
  color: var(--pale);
}
.inscription .rank {
  margin-top: 0.55em;
  font-size: clamp(14px, 1.429vw, 19px);
  color: #f8ddb1;
}
.award-name {
  color: #fff1d7;
  font-size: clamp(14px, 1.416vw, 20px);
  margin: 0.38em auto 0.291em;
}
.actions {
  gap: clamp(17px, 2.317vw, 32px);
  margin-top: 5px;
}
.actions .secondary {
  font-size: clamp(15px, 1.376vw, 19px);
  width: fit-content;
}
.actions .secondary:hover {
  color: #f7c876;
}
.actions .secondary .icon {
  color: var(--brass);
}
@keyframes pin {
  from {
    opacity: 0;
    transform: translateY(17px) rotate(-17deg) scale(0.49);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (max-width: 1000px) {
  #discovery {
    padding-bottom: max(71px, 8dvh);
  }
}
@media (max-width: 625px) and (orientation: portrait) {
  .sash {
    flex-direction: column;
    gap: 6px;
  }
  .award {
    width: clamp(104px, 23dvh, 205px);
  }
  .inscription {
    text-align: center;
  }
  .inscription h2 {
    font-size: clamp(21px, 6.55vw, 33px);
  }
  .inscription .rank {
    font-size: 14px;
  }
  #discovery {
    padding-top: 13dvh;
    padding-bottom: max(68px, calc(env(safe-area-inset-bottom) + 50px));
  }
}
@media (max-height: 540px) and (orientation: landscape) {
  #discovery {
    padding: 13vh 5px 8px;
  }
  #discovery .pre {
    font-size: 11px;
    margin-bottom: 4px;
  }
  .inscription h2 {
    font-size: clamp(20px, 4.27vw, 26px);
  }
  .award-name {
    margin: 0.231em auto;
    font-size: 13px;
  }
  .inscription .rank {
    font-size: 12px;
  }
  .award {
    width: clamp(82px, 28vh, 138px);
  }
  .sash {
    gap: 12px;
  }
  .actions {
    margin-top: 7px;
    margin-right: 10vw;
    gap: 17px;
  }
  .actions .secondary {
    font-size: 14px;
    min-height: 39px;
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
#discovery .pre::before,
#discovery .pre::after {
  min-width: 0;
  max-width: 11vw;
}
#discovery .actions {
  margin-top: 11px;
}
@media (max-width: 355px) {
  #discovery .pre {
    font-size: 12px;
    letter-spacing: 0.176em;
  }
}
@media (max-height: 540px) and (orientation: landscape) {
  #discovery .actions {
    margin-top: 8px;
  }
}
</style>
