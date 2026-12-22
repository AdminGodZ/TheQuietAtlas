<script setup lang="ts">
import { computed } from 'vue'
import { lastLevel, resumeState } from '../game/progress'
import { panel, showBadges } from '../game/session'
import { observatory } from '../game/atlas'
import AtlasCrest from '../components/AtlasCrest.vue'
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
      <div>
        <AtlasCrest class="crest" />
        <h1 aria-label="The Quiet Atlas">
          <span class="pre">The</span><span class="word">Quiet</span
          ><span class="word atlas">Atlas</span>
        </h1>
        <nav aria-label="Main">
          <Plate
            gilt
            v-if="resume"
            id="continue"
            :to="{ name: 'play', params: { id: lastLevel.id } }"
            icon="right"
            >Continue</Plate
          >
          <Plate gilt v-else id="begin" :to="select" icon="book">Open atlas</Plate>
          <RouterLink v-if="resume" id="begin" :to="select" class="navitem choose"
            ><Icon name="book" />Open atlas</RouterLink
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
    </div>
  </section>
</template>

<style scoped>
#home {
  --midpoint: 23.5%;
  --unit: min(1vw, 1.82dvh);
  background: radial-gradient(ellipse at 69% 36%, #284567, #071425 70%);
}
.shade,
.mast {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.shade {
  background:
    linear-gradient(91deg, #050f22f5, #07182ef0 19%, #091931cf 31%, #09183139 47%, transparent 59%),
    linear-gradient(0deg, #04102583, transparent 18%);
}
.mast {
  width: calc(var(--midpoint) * 2);
  display: grid;
  place-items: center;
  text-align: center;
  font-size: var(--unit);
  animation: enter 0.8s ease-out;
}
.crest {
  width: 14.7em;
  margin: 0 auto 1.42em;
  color: #edc17b;
  filter: drop-shadow(0 1px 8px #ffbd3c4a);
}
h1 {
  font-size: 1em;
  line-height: 1.045;
  filter: drop-shadow(0 4px 12px #020919be);
}
.pre {
  font-size: max(13px, 1.48em);
  margin-bottom: 0.76em;
  color: #ffcf82;
  letter-spacing: 0.39em;
  padding-left: 0.39em;
}
.pre::before,
.pre::after {
  width: min(5.1em, 9vw);
}
.word {
  /* Leave room below the baseline for Cinzel’s Q. */
  padding-bottom: 0.07em;
  margin-bottom: -0.07em;
  font-size: 7.75em;
  display: block;
  text-transform: uppercase;
  color: var(--pale);
  letter-spacing: 0.102em;
  padding-left: 0.102em;
  background: linear-gradient(172deg, #ffe6ad 14%, #fff6d6 43%, #f2ca87 78%, #aa7747);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.word.atlas {
  letter-spacing: 0.075em;
  padding-left: 0.075em;
}
nav {
  margin-top: 2em;
  font-size: clamp(14px, 1.48em, 29px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.84em;
}
.resume nav {
  margin-top: 1.48em;
  gap: 0.42em;
}
nav a,
nav button {
  pointer-events: auto;
}
.options {
  display: flex;
  gap: 0.92em;
  align-items: center;
  justify-content: center;
}
.navitem {
  font-size: 0.91em;
  color: #fff0d1;
  display: flex;
  align-items: center;
  gap: 0.49em;
  min-height: 44px;
  padding: 0.22em;
  transition:
    color 0.2s,
    text-shadow 0.2s;
}
.navitem:hover {
  color: #fff8e8;
  text-shadow: 0 0 9px #ffd178b0;
}
.navitem .icon {
  color: var(--brass);
  width: 1.12em;
  height: 1.12em;
}
.choose {
  font-size: 1em;
}
.spark {
  width: 0.39em;
  height: 0.39em;
  color: var(--brass);
}
@media (min-aspect-ratio: 2/1) {
  #home {
    --midpoint: 26%;
  }
}
@media (max-width: 900px), (max-height: 560px) {
  .options {
    gap: 0.5em;
  }
  .options .navitem {
    gap: 0.33em;
    padding-inline: 0.095em;
    font-size: clamp(13px, 1.88vw, 16px);
  }
}
@media (orientation: portrait) {
  #home {
    --midpoint: 50%;
    --unit: min(1.84vw, 1dvh);
  }
  .shade {
    background: linear-gradient(transparent 34%, #08163082 46%, #07172ff0 60%, #051020);
  }
  .mast {
    top: 46%;
    bottom: max(68px, 8dvh);
  }
  .crest {
    width: 13em;
  }
  .word {
    display: inline;
    font-size: 6.66em;
  }
  .word,
  .word.atlas {
    letter-spacing: 0.042em;
    padding-left: 0;
  }
  .word.atlas {
    margin-left: 0.38em;
  }
  nav {
    font-size: clamp(15px, 2.22em, 24px);
    margin-top: 1.42em;
    gap: 0.5em;
  }
  .options .navitem {
    font-size: clamp(14px, 3.85vw, 20px);
  }
  .resume nav {
    margin-top: 1em;
    gap: 0;
  }
}
@media (max-aspect-ratio: 1/2) and (min-height: 780px) {
  .word {
    display: block;
    font-size: 7.55em;
  }
  .word.atlas {
    margin: 0;
  }
}
@media (orientation: portrait) and (max-height: 750px) {
  .resume .crest {
    display: none;
  }
}
@media (max-height: 560px) and (orientation: landscape) {
  .mast {
    font-size: min(1.1vw, 1.56dvh);
  }
  nav {
    font-size: clamp(13px, 1.7em, 16px);
    margin-top: 1.42em;
    gap: 0.12em;
  }
  .resume nav {
    margin-top: 1em;
    gap: 0;
  }
  .resume .crest {
    display: none;
  }
  .navitem {
    min-height: 37px;
  }
}
@media (orientation: landscape) and (max-width: 540px) {
  .options .icon,
  .spark,
  .crest {
    display: none;
  }
  .plate {
    font-size: 2.45vw;
  }
  .options {
    gap: 1em;
  }
}
@media (orientation: portrait) and (max-height: 610px) {
  nav {
    margin-top: 1em;
    gap: 0.17em;
  }
  .crest {
    display: none;
  }
}
@media (orientation: portrait) and (max-height: 520px) {
  .mast {
    bottom: 4%;
  }
  .navitem {
    min-height: clamp(30px, 9dvh, 42px);
  }
  nav,
  .resume nav {
    margin-top: 0.25em;
  }
  .options .navitem {
    font-size: 14px;
  }
}
@media (forced-colors: active) {
  .word {
    -webkit-text-fill-color: currentColor;
  }
}
</style>
