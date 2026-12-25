<script setup lang="ts">
import { computed } from 'vue'
import { lastLevel, resumeState } from '../game/progress'
import { panel, showBadges } from '../game/session'
import { observatory } from '../game/atlas'
import CompassFrame from '../components/CompassFrame.vue'
import Icon from '../components/Icon.vue'
import Plate from '../components/Plate.vue'
import TitleLogo from '../components/TitleLogo.vue'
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
        <h1 aria-label="The Quiet Atlas"><TitleLogo /></h1>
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
h1 {
  width: 37em;
  max-width: 94%;
  margin: 0 auto;
  font-size: 1em;
  filter: drop-shadow(0 4px 12px #020919be);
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
  h1 {
    width: 46em;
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
  .navitem {
    min-height: 37px;
  }
}
@media (orientation: landscape) and (max-width: 540px) {
  .options .icon,
  .spark {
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
  .mast {
    top: 40%;
  }
  h1 {
    width: 37em;
  }
  nav {
    margin-top: 1em;
    gap: 0.17em;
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
</style>
