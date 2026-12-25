<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { profile } from '../game/progress'
import { audible, panel, setSound, sound } from '../game/session'
import { levels } from '../game/atlas'
import Icon from './Icon.vue'
import ProgressFiles from './ProgressFiles.vue'

const dialog = ref<HTMLDialogElement>()
const licenses = ref('')
async function readLicenses() {
  if (licenses.value) return
  const files = await Promise.all([
    import('../../node_modules/three/LICENSE?raw'),
    import('../../node_modules/@dimforge/rapier3d/LICENSE?raw'),
    import('../../node_modules/meshoptimizer/LICENSE.md?raw'),
    import('../../node_modules/vue/LICENSE?raw'),
    import('../../node_modules/vue-router/LICENSE?raw'),
    import('@fontsource/marcellus/LICENSE?raw'),
  ])
  licenses.value = files.map((f) => f.default).join('\n')
}
function toggle() {
  if (panel.value) dialog.value?.showModal()
  else dialog.value?.close()
}
onMounted(toggle)
watch(panel, toggle, { flush: 'post' })
function closeOutside(e: MouseEvent) {
  const box = dialog.value!.getBoundingClientRect()
  if (
    e.clientX < box.left ||
    e.clientX > box.right ||
    e.clientY < box.top ||
    e.clientY > box.bottom
  )
    panel.value = null
}
function previewVolume() {
  if (!audible.value && profile.volume > 0) void setSound(true)
  else sound.menu('preview')
}
watch(
  () => profile.volume,
  (v) => sound.volume(v / 100),
)
</script>
<template>
  <dialog
    ref="dialog"
    id="panel"
    aria-labelledby="panel-name"
    @close="panel = null"
    @click.self="closeOutside"
  >
    <button class="round" id="dismiss" aria-label="Close" @click="panel = null" autofocus>
      <Icon name="close" />
    </button>
    <svg class="crest" aria-hidden="true" viewBox="0 0 180 100"><use href="#crest" /></svg>
    <h2 id="panel-name">{{ panel === 'settings' ? 'Settings' : 'Credits' }}</h2>
    <div v-if="panel === 'settings'" id="preferences">
      <label
        >Sound
        <input
          type="checkbox"
          id="audio"
          role="switch"
          :checked="audible"
          @change="setSound(!audible)"
      /></label>
      <label
        >Volume
        <input
          type="range"
          id="volume"
          min="0"
          max="100"
          :style="{ '--level': profile.volume / 100 }"
          v-model.number="profile.volume"
          @change="previewVolume"
      /></label>
      <label
        >Reduce motion
        <input
          type="checkbox"
          id="still"
          role="switch"
          @change="sound.menu('press')"
          v-model="profile.still"
      /></label>
      <label
        >Save power when idle
        <input
          type="checkbox"
          id="rest"
          role="switch"
          @change="sound.menu('press')"
          v-model="profile.rest"
      /></label>
      <ProgressFiles v-if="$route.name === 'title'" />
    </div>
    <div v-else id="acknowledgments">
      <p>
        Islands<strong v-for="entry in levels" :key="entry.id">{{ entry.name }}</strong>
      </p>
      <p>3D scenes<strong>Three.js · Blender · meshoptimizer</strong></p>
      <p>Physics<strong>Rapier</strong></p>
      <p>
        Marsh Lake field recording<strong
          ><a
            href="https://freesound.org/people/SoundsLikeYukon/sounds/758708/"
            rel="noopener noreferrer"
            target="_blank"
            >SoundsLikeYukon · CC0</a
          ></strong
        >
      </p>
      <p>
        Orchestral recordings<strong
          ><a href="https://github.com/sgossner/VSCO-2-CE" rel="noopener noreferrer" target="_blank"
            >VS Chamber Orchestra · Community Edition</a
          ></strong
        >
      </p>
      <p>
        Object and page sounds<strong
          ><a href="https://kenney.nl/assets/rpg-audio" rel="noopener noreferrer" target="_blank"
            >Kenney · RPG Audio and Impact Sounds</a
          ></strong
        >
      </p>
      <p>
        Field recordings<strong
          ><a
            href="https://github.com/rafaelmardojai/blanket/blob/master/SOUNDS_LICENSING.md"
            rel="noopener noreferrer"
            target="_blank"
            >kvgarlic, Falcet, ezwa, gluckose, Lisa Redfern and Félix Blume</a
          ></strong
        >
      </p>
      <p>Typeface<strong>Marcellus</strong></p>
      <details @toggle="readLicenses">
        <summary>Licenses</summary>
        <pre id="licenses">{{ licenses }}</pre>
      </details>
    </div>
  </dialog>
</template>
<style scoped>
#panel:has(#preferences) {
  outline-offset: -12px;
}
#panel::before {
  content: '';
  position: absolute;
  left: 34px;
  top: 0;
  width: 34px;
  height: 88px;
  background: var(--cloth);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
}
@media (max-width: 400px) {
  #panel::before {
    left: 26px;
    width: 26px;
    height: 68px;
  }
}
</style>
