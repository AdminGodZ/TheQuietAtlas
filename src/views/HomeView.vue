<script setup lang="ts">
import { computed } from 'vue'
import { lastLevel, resumeState } from '../game/progress'
import { panel, showBadges } from '../game/session'
import { observatory } from '../game/atlas'
import CompassFrame from '../components/CompassFrame.vue'
import Icon from '../components/Icon.vue'
import Plate from '../components/Plate.vue'
import WorldViewport from '../components/WorldViewport.vue'

const resume = computed(() => !!resumeState(lastLevel.value))
const select = { name: 'atlas' }
</script>

<template>
  <section id="home" class="screen" aria-label="Main menu" :class="{ resume }">
    <WorldViewport :world="observatory" view="title" />
    <div class="shade"></div>
    <CompassFrame />
    <div class="mast">
      <svg class="crest" aria-hidden="true" viewBox="0 0 180 100"><use href="#crest" /></svg>
      <h1 aria-label="The Quiet Atlas">
        <span class="pre">The</span><span class="word">Quiet</span>
        <span class="word atlas">Atlas</span>
      </h1>
      <nav aria-label="Main">
        <Plate
          v-if="resume"
          id="continue"
          :to="{ name: 'play', params: { id: lastLevel.id } }"
          icon="right"
          >Continue</Plate
        >
        <Plate v-else id="begin" :to="select" icon="book">Select level</Plate>
        <RouterLink v-if="resume" id="begin" :to="select" class="navitem choose"
          ><Icon name="book" />Select level</RouterLink
        >
        <div class="options">
          <button class="navitem" id="badges" @click="showBadges(lastLevel.id)">
            <Icon name="badge" />Badges
          </button>
          <svg viewBox="0 0 20 20" class="spark" aria-hidden="true"><use href="#star" /></svg>
          <button class="navitem" id="settings" @click="panel = 'settings'">
            <Icon name="dial" />Settings
          </button>
          <svg viewBox="0 0 20 20" class="spark" aria-hidden="true"><use href="#star" /></svg>
          <button class="navitem" id="credits" @click="panel = 'credits'">
            <Icon name="edit" />Credits
          </button>
        </div>
      </nav>
    </div>
  </section>
</template>

<style scoped>
.shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(92deg, #041922f5, #071f29d4 23%, #031a255e 42%, transparent 60%),
    linear-gradient(0deg, #02121b93, transparent 22%);
}
.mast {
  position: absolute;
  left: 22.6%;
  top: 48.8%;
  transform: translate(-50%, -50%);
  width: 39em;
  font-size: min(1vw, 1.77dvh);
  text-align: center;
  pointer-events: none;
  animation: enter 1s ease-out;
}
.crest {
  width: 12em;
  margin: 0 auto 0.6em;
  color: var(--brass);
  filter: drop-shadow(0 1px 9px #ffbb4559);
}
h1 {
  font-size: 1em;
  line-height: 1;
  filter: drop-shadow(0 4px 15px #020f16bf);
}
.pre {
  font-size: max(13px, 1.48em);
  margin: 0 0 0.72em;
}
.word {
  font-size: 7.55em;
  display: block;
  letter-spacing: 0.089em;
  padding-left: 0.089em;
  color: var(--pale);
  text-transform: uppercase;
  background: linear-gradient(166deg, #f3e2ae 20%, #fff7da 45%, #d1ac72 85%);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.word.atlas {
  letter-spacing: 0.063em;
  padding-left: 0.063em;
}
nav {
  margin-top: 3.15em;
  font-size: clamp(16px, 1.51em, 29px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.84em;
}
.resume nav {
  margin-top: 2.25em;
  gap: 0.48em;
}
nav a,
nav button {
  pointer-events: auto;
}
.options {
  display: flex;
  gap: 0.82em;
  align-items: center;
  justify-content: center;
}
.navitem {
  font-size: 0.87em;
  color: #f4e4c2;
  letter-spacing: 0.025em;
  display: flex;
  align-items: center;
  gap: 0.48em;
  min-height: 44px;
  padding: 0.25em;
  transition:
    color 0.2s,
    text-shadow 0.2s;
}
.navitem:hover {
  color: #fff4cf;
  text-shadow: 0 0 12px #f0c06eb0;
}
.navitem .icon {
  color: var(--brass);
  width: 1.03em;
  height: 1.03em;
}
.choose {
  font-size: 1em;
}
.spark {
  width: 0.42em;
  height: 0.42em;
  color: var(--brass);
}
@media (min-aspect-ratio: 2/1) {
  .mast {
    left: 25%;
  }
}
@media (max-aspect-ratio: 5/4) {
  .mast {
    font-size: 1.07vw;
  }
}
@media (max-aspect-ratio: 4/5) {
  .shade {
    background: linear-gradient(transparent 30%, #08222c6b 41%, #051c26ed 58%, #04141e);
  }
  .mast {
    font-size: min(1.81vw, 1.03dvh);
    top: auto;
    bottom: max(11dvh, 75px);
    width: 97vw;
    left: 50%;
    transform: translateX(-50%);
  }
  .crest {
    width: 10em;
  }
  .word {
    display: inline;
    font-size: 7.05em;
    letter-spacing: 0.045em;
  }
  .word.atlas {
    letter-spacing: 0.045em;
    margin-left: 0.2em;
  }
  nav {
    font-size: clamp(15px, 2.17em, 23px);
    margin-top: 2.1em;
    gap: 0.5em;
  }
  .resume nav {
    margin-top: 1.4em;
    gap: 0;
  }
  .resume .crest {
    display: none;
  }
}
@media (max-aspect-ratio: 1/2) and (min-height: 780px) {
  .mast {
    font-size: min(2vw, 1dvh);
    bottom: 10dvh;
  }
  .word {
    display: block;
    font-size: 7.8em;
  }
  .word.atlas {
    margin: 0;
  }
}
@media (max-height: 560px) and (orientation: landscape) {
  .mast {
    font-size: min(1.15vw, 1.63dvh);
  }
  nav {
    font-size: clamp(13px, 1.7em, 16px);
    margin-top: 1.95em;
    gap: 0.1em;
  }
  .resume nav {
    margin-top: 1em;
    gap: 0;
  }
  .resume .crest {
    display: none;
  }
  .navitem {
    font-size: 14px;
    min-height: 37px;
  }
  .pre {
    font-size: 1.64em;
  }
}
@media (max-width: 780px), (max-height: 560px) {
  .options {
    gap: 0.47em;
  }
  .options .navitem {
    gap: 0.25em;
    padding-inline: 0.095em;
    font-size: clamp(13px, 3.7vw, 16px);
  }
}
</style>
