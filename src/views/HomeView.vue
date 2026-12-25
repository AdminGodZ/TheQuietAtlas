<script setup lang="ts">
import { computed } from 'vue'
import { completed, lastLevel, resumeState } from '../game/progress'
import { panel, showBadges } from '../game/session'
import { levels, observatory } from '../game/atlas'
import Constellation from '../components/Constellation.vue'
import Icon from '../components/Icon.vue'
import Plate from '../components/Plate.vue'
import TitleLogo from '../components/TitleLogo.vue'
import WorldViewport from '../components/WorldViewport.vue'
import { startIsland } from '../components/islandFiles'
import { settled } from '../components/settled'

const resume = computed(() => !!resumeState(lastLevel.value))
const tally = computed(() =>
  completed.value ? `${completed.value} of ${levels.length} islands solved.` : '',
)
const select = { name: 'atlas' }
// Both ways into the game lead to the same island. Give it a head start.
const reaching = settled(() => startIsland(lastLevel.value.id))
</script>

<template>
  <section id="home" class="screen" aria-label="Main menu" :class="{ resume }">
    <WorldViewport :world="observatory" view="title" />
    <div class="shade"></div>
    <Constellation />
    <div class="mast">
      <div>
        <h1 aria-label="The Quiet Atlas"><TitleLogo /></h1>
        <p class="blurb" v-if="resume">You left off on {{ lastLevel.name }}. {{ tally }}</p>
        <p class="blurb" v-else-if="tally">{{ tally }}</p>
        <p class="blurb" v-else>
          {{ levels.length }} miniature islands, and every one is a puzzle. Look closely, touch
          things and work out what each island wants.
        </p>
        <nav aria-label="Main">
          <Plate
            v-if="resume"
            id="continue"
            :to="{ name: 'play', params: { id: lastLevel.id } }"
            v-on="reaching"
            >Continue</Plate
          >
          <Plate v-else id="begin" :to="select" v-on="reaching">Open atlas</Plate>
          <RouterLink v-if="resume" id="begin" :to="select" class="quiet" v-on="reaching"
            ><Icon name="book" />Open atlas</RouterLink
          >
          <div class="options">
            <button class="navitem" id="about" @click="panel = 'about'">
              <Icon name="info" />About
            </button>
            <button class="navitem" id="badges" @click="showBadges(lastLevel.id)">
              <Icon name="badge" />Badges
            </button>
            <button class="navitem" id="settings" @click="panel = 'settings'">
              <Icon name="dial" />Settings
            </button>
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
.blurb {
  max-width: 27em;
  margin: 1.1em auto 0;
  padding-inline: 0.5em;
  font-size: clamp(15px, 1.4em, 26px);
  line-height: 1.45;
  text-wrap: balance;
  text-shadow: 0 1px 8px #050f22;
}
nav {
  margin-top: 1.5em;
  font-size: clamp(14px, 1.48em, 29px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25em;
}
.resume nav {
  gap: 0.8em;
}
nav a,
nav button {
  pointer-events: auto;
}
.quiet {
  width: 14em;
  max-width: 100%;
  min-height: max(44px, 2.7em);
  /* Clears the pages under the button above. */
  margin-top: 4px;
}
.options {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: 22em;
  max-width: 100%;
}
.navitem {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.42em;
  min-height: 64px;
  padding: 0.5em 0.2em;
  border-radius: 12px;
  font-size: 0.86em;
  line-height: 1.1;
  transition: background 0.2s;
}
.navitem:hover {
  background: #ffffff14;
}
.navitem .icon {
  width: 1.5em;
  height: 1.5em;
  color: var(--brass);
  transition: transform 0.25s;
}
.navitem:hover .icon {
  transform: translateY(-2px);
}
@media (min-aspect-ratio: 2/1) {
  #home {
    --midpoint: 26%;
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
    bottom: max(3%, env(safe-area-inset-bottom));
  }
  h1 {
    width: 46em;
  }
  .blurb {
    font-size: clamp(15px, 1.9em, 24px);
  }
  nav {
    font-size: clamp(15px, min(2.22em, 1.95dvh), 22px);
    gap: 0.9em;
  }
  .resume nav {
    gap: 0.7em;
  }
  .options {
    width: min(94vw, max(22em, 340px));
  }
  .navitem {
    font-size: max(15px, 0.86em);
  }
}
/* Too little height for icons above their labels. */
@media (max-height: 560px) and (orientation: landscape), (max-height: 520px) and (orientation: portrait) {
  nav,
  .resume nav {
    gap: 0.6em;
  }
  .options {
    display: flex;
    justify-content: center;
    gap: 0.4em;
    width: auto;
  }
  .navitem {
    flex-direction: row;
    min-height: 40px;
    padding-inline: 0.5em;
    font-size: 15px;
  }
  .navitem .icon {
    display: none;
  }
}
@media (max-height: 560px) and (orientation: landscape) {
  .mast {
    font-size: min(1.1vw, 1.56dvh);
  }
  nav {
    font-size: clamp(13px, 1.7em, 16px);
    margin-top: 1.1em;
  }
}
@media (orientation: portrait) and (max-height: 760px) {
  .mast {
    top: 38%;
  }
  .blurb {
    margin-top: 0.6em;
    font-size: 14px;
    line-height: 1.35;
  }
  h1 {
    width: 40em;
  }
  nav {
    margin-top: 1em;
  }
}
@media (orientation: portrait) and (max-height: 610px) {
  .resume .blurb {
    display: none;
  }
  h1 {
    width: 37em;
  }
}
@media (orientation: portrait) and (max-height: 520px) {
  nav {
    margin-top: 0.5em;
  }
}
</style>
