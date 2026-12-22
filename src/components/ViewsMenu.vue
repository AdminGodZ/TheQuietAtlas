<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { stage, sound } from '../game/session'
import Icon from './Icon.vue'
import type { CameraMove } from '../game/types'

defineProps<{ views: { id: string; label: string }[]; cinematic: boolean; orbit: boolean }>()
const emit = defineEmits<{ tour: [move: CameraMove] }>()
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const open = ref(false)
function select(id?: string) {
  open.value = false
  if (id) stage.value?.interact(id)
  else stage.value?.recenter()
  trigger.value?.focus({ preventScroll: true })
}
function dismiss(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}
function escape(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    event.preventDefault()
    open.value = false
    trigger.value?.focus({ preventScroll: true })
  }
}
function tour(move: CameraMove) {
  open.value = false
  sound.menu('travel')
  emit('tour', move)
}
function toggle() {
  open.value = !open.value
  sound.menu(open.value ? 'press' : 'close')
}
onMounted(() => {
  document.addEventListener('pointerdown', dismiss)
  document.addEventListener('keydown', escape, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', dismiss)
  document.removeEventListener('keydown', escape, true)
})
</script>
<template>
  <aside ref="root" class="views">
    <button
      ref="trigger"
      class="trigger"
      @click="toggle"
      :aria-expanded="open"
      aria-controls="view-list"
      aria-label="Explore viewpoints"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" class="icon">
        <circle cx="12" cy="12" r="9.5" />
        <path d="m7.7 16.3 2.3-6.3 6.3-2.3L14 14Z" />
        <circle cx="12" cy="12" r=".65" />
      </svg>
      Explore
    </button>
    <nav v-show="open" id="view-list" aria-label="Viewpoints">
      <button v-for="view in views" :key="view.id" :data-view="view.id" @click="select(view.id)">
        <Icon name="diamond" />{{ view.label }}
      </button>
      <button class="overview" @click="select()"><Icon name="crosshair" />Overview</button>
      <button v-if="orbit" id="orbit" @click="tour('orbit')">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
          <ellipse cx="12" cy="12" rx="10" ry="5.2" transform="rotate(-28 12 12)" />
          <circle cx="12" cy="12" r="2.15" fill="currentColor" stroke="none" />
          <path d="m16.4 2.9 4.1 1.7-1.9 4.1" />
        </svg>
        Slow orbit
      </button>
      <button v-if="cinematic" id="tour" @click="tour('tour')">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M10 8.4v7.2l5-3.6z" fill="currentColor" />
        </svg>
        Scenic tour
      </button>
    </nav>
  </aside>
</template>
<style scoped>
.views {
  position: absolute;
  bottom: max(var(--edge), env(safe-area-inset-bottom));
  left: max(var(--edge), env(safe-area-inset-left));
  z-index: 3;
  color: var(--pale);
}
button {
  display: flex;
  align-items: center;
  gap: 0.58em;
  padding: 0 1em;
  height: clamp(44px, 5.3vmin, 56px);
  font-size: clamp(15px, 1.84vmin, 20px);
  transition: background 0.25s;
}
.trigger,
nav {
  border: 1px solid #e8c6867a;
  background: #051a25c9;
  backdrop-filter: blur(9px);
}
.trigger {
  border-radius: 30px;
}
nav {
  position: absolute;
  bottom: calc(100% + 0.72em);
  min-width: 173px;
  max-height: calc(100dvh - 150px);
  overflow: auto;
  border-radius: 11px;
  animation: enter 0.24s ease;
}
nav button {
  width: 100%;
  text-align: left;
}
nav .overview {
  border-top: 1px solid #e8c68640;
}
button:is(:hover, :focus-visible),
button[aria-expanded='true'] {
  background: #224854;
}
nav button:focus-visible {
  outline-offset: -3px;
}
.icon {
  color: var(--brass);
}
@media (max-width: 600px), (max-height: 520px) {
  button {
    height: 40px;
    padding-inline: 0.84em;
    font-size: 14px;
  }
}
</style>
