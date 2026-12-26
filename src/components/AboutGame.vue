<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { findLevel, levels, pages } from '../game/atlas'
import { profile } from '../game/progress'
import { panel, sound } from '../game/session'
import type { Level } from '../game/types'
import Icon from './Icon.vue'
import { preview } from './previews'
import RankMask from './RankMask.vue'
import { medal } from './regalia'

const dialog = ref<HTMLDialogElement>()
const example = findLevel('still-water')!
const photograph = preview(example.id)!
const sharp = ref(false)
const solved = (group: readonly Level[]) =>
  group.filter((level) => profile.entries[level.id]?.completed).length
const count = (group: readonly Level[]) =>
  (solved(group) ? solved(group) + ' of ' : '') + group.length + (solved(group) ? ' solved' : ' islands')

const close = () => {
  panel.value = null
}
function open() {
  sound.menu('open')
  close()
}
function outside(e: MouseEvent) {
  const r = dialog.value!.getBoundingClientRect()
  if (e.clientX < r.x || e.clientY < r.y || e.clientX > r.right || e.clientY > r.bottom) close()
}
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>
<template>
  <dialog
    id="about-game"
    ref="dialog"
    aria-labelledby="about-title"
    @cancel.prevent="close"
    @click.self="outside"
  >
    <div class="corner">
      <button class="round" autofocus @click="close" aria-label="Close"><Icon name="close" /></button>
    </div>
    <div class="overview">
      <div class="words">
        <h2 id="about-title">A book of tiny islands</h2>
        <p class="lead">
          The Quiet Atlas holds {{ levels.length }} miniature islands, and every one is a puzzle.
          There are no instructions and no timer. Everything you need is on the island itself.
        </p>
        <ol>
          <li>
            <h3>Look around</h3>
            <p>Drag to turn the island. Scroll or pinch to move closer.</p>
          </li>
          <li>
            <h3>Touch things</h3>
            <p>Tap a lantern, ring a bell, rock the boat.</p>
          </li>
          <li>
            <h3>Earn the medal</h3>
            <p>Work out what the island wants and it’s yours to keep.</p>
          </li>
        </ol>
      </div>
      <svg class="chart" viewBox="70 50 1040 836" aria-hidden="true">
        <image v-if="!sharp" :href="photograph.small" width="1107" height="902" />
        <image :href="photograph.full" width="1107" height="902" @load="sharp = true" />
        <g fill="none" stroke="#8f3022" stroke-linecap="round" stroke-linejoin="round">
          <path d="M226 748Q520 902 868 792" stroke-width="5" stroke-dasharray=".1 15" />
          <path d="m243 776-19-29 34-5M842 777l28 14-17 27" stroke-width="5" />
          <g stroke="#ffe9b5">
            <circle cx="483" cy="583" r="46" stroke-width="5" />
            <circle cx="483" cy="583" r="60" stroke-width="2.5" opacity=".5" />
          </g>
        </g>
        <image :href="medal(example)" x="826" y="58" width="262" height="262" />
        <g class="pins">
          <g transform="translate(540 846)"><circle r="27" /><text y="11">1</text></g>
          <g transform="translate(424 640)"><circle r="27" /><text y="11">2</text></g>
          <g transform="translate(838 292)"><circle r="27" /><text y="11">3</text></g>
        </g>
      </svg>
    </div>
    <section aria-labelledby="start-title">
      <h2 id="start-title">Start anywhere</h2>
      <p>All islands are open from the beginning. The book goes from Easy to Impossible.</p>
      <ul>
        <li v-for="page in pages" :key="page.rank">
          <RouterLink :to="{ name: 'atlas', params: { id: page.levels[0]!.id } }" @click="open">
            <img :src="preview(page.levels[0]!.id)!.small" alt="" decoding="sync" width="480" height="391" />
            <strong><RankMask :rank="page.rank" />{{ page.name }}</strong>
            <span class="tally" :class="{ begun: solved(page.levels) }">{{ count(page.levels) }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>
    <footer>Your progress is saved in this browser. Settings can move it to another device.</footer>
  </dialog>
</template>
<style scoped>
#about-game {
  width: min(1060px, 94vw);
  max-width: 100vw;
  max-height: 94dvh;
  padding: 0;
  overflow: auto;
  text-align: left;
  color: #4a3a28;
}
/* Stays in reach while the page scrolls, without taking any room from it. */
.corner {
  position: sticky;
  z-index: 1;
  top: 14px;
  height: 0;
  display: flex;
  justify-content: flex-end;
  padding-right: 14px;
}
.round {
  width: 42px;
  height: 42px;
}
.overview {
  display: grid;
  grid-template-columns: 46fr 54fr;
  align-items: center;
  padding: 18px 0 0 42px;
}
h2 {
  font-size: 34px;
  line-height: 1.15;
  color: var(--ink);
}
.lead {
  margin-top: 12px;
  font-size: 18px;
  line-height: 1.5;
  text-wrap: pretty;
}
ol,
ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
ol {
  display: grid;
  gap: 12px;
  margin-top: 20px;
  counter-reset: step;
}
ol li {
  position: relative;
  padding-left: 48px;
  counter-increment: step;
}
ol li::before {
  content: counter(step);
  position: absolute;
  left: 0;
  top: 2px;
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 18px;
  color: var(--pale);
  background: var(--ribbon);
}
h3 {
  margin: 0;
  font-size: 20px;
  line-height: 1.25;
  font-weight: 400;
  color: var(--ink);
}
ol p,
section > p {
  font-size: 16px;
  line-height: 1.45;
}
.chart {
  width: min(100%, 492px);
  height: auto;
  justify-self: center;
}
.pins circle {
  fill: var(--ribbon);
  stroke: #f8e9c6;
  stroke-width: 6;
}
.pins text {
  font-size: 34px;
  text-anchor: middle;
  fill: var(--pale);
}
section {
  padding: 4px 42px 0;
}
section h2 {
  font-size: 26px;
}
section > p {
  margin-top: 4px;
}
ul {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
  margin: 2px -12px 0;
}
ul a {
  /* Keep the picture's negative margin inside, or it pulls the whole link up. */
  display: flow-root;
  height: 100%;
  padding: 0 12px 6px;
  border-radius: 10px;
  text-align: center;
  transition: background 0.2s;
}
ul a:hover {
  background: #8a5a281f;
}
ul a > img {
  display: block;
  width: 86%;
  height: auto;
  /* The photographs have clear water above and below each island. */
  margin: -6% auto -1%;
  transition: transform 0.3s;
}
ul a:hover > img {
  transform: translateY(-4px);
}
ul strong {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  font-size: 18px;
}
.tally {
  font-size: 15px;
  color: var(--sepia);
}
.begun {
  color: #1f6a55;
}
footer {
  padding: 4px 42px 16px;
  font-size: 15px;
  color: var(--sepia);
}
@media (max-width: 820px) {
  .overview {
    grid-template-columns: 1fr;
    padding: 26px 24px 0;
  }
  .chart {
    grid-row: 1;
    /* Keeps the medal clear of the close button. */
    width: min(85%, 440px);
    margin-bottom: 10px;
    justify-self: start;
  }
  .pins circle {
    r: 38px;
  }
  .pins text {
    font-size: 48px;
    transform: translateY(5px);
  }
  h2 {
    font-size: 29px;
  }
  section {
    padding: 30px 24px 0;
  }
  ul {
    grid-template-columns: repeat(2, 1fr);
  }
  ul a {
    padding-inline: 2px;
  }
  footer {
    padding-inline: 24px;
  }
}
</style>
