<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { award, difficulty, grade, ranks } from '../game/honours'
import { levels, chapters, numberOf, findLevel } from '../game/atlas'
import { completed, profile } from '../game/progress'
import { panel, featured, sound } from '../game/session'
import type { Level } from '../game/types'
import Medallion from './Medallion.vue'
import RankLine from './RankLine.vue'
import RankMask from './RankMask.vue'
import { medal } from './regalia'
import Icon from './Icon.vue'
const dialog = ref<HTMLDialogElement>()
const route = useRoute(),
  router = useRouter()
const selected = computed(() => findLevel(featured.value) ?? levels[0]!)
const medals = computed(() => levels.filter((l) => profile.entries[l.id]?.completed))
const earned = computed(() => !!profile.entries[selected.value.id]?.completed)
const detail = ref(false)
const current = computed(() => numberOf(selected.value))
const picked = computed(() => award(selected.value))
const gem = computed(() => grade(selected.value))
// The medal leans towards the pointer and its polish follows.
const lean = ref<Record<string, string>>({})
function handle(e: PointerEvent) {
  if (profile.still || e.pointerType !== 'mouse') return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (e.clientX - r.x) / r.width - 0.5
  const y = (e.clientY - r.y) / r.height - 0.5
  lean.value = {
    '--yaw': (x * 34).toFixed(1) + 'deg',
    '--pitch': (y * -30).toFixed(1) + 'deg',
    '--sweep': (50 - x * 130 - y * 40).toFixed(1) + '%',
    '--shine': '1',
  }
}
const levelsAt = (rank: number) => {
  const list = levels.filter((item) => award(item).rank === rank).map(numberOf)
  return (list.length > 1 ? 'Levels ' : 'Level ') + list.join(' – ')
}
const chapterCount = (group: readonly Level[]) => medals.value.filter((l) => group.includes(l)).length
const close = () => {
  panel.value = null
}
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
function select(level: Level) {
  if (selected.value !== level) sound.menu('medal')
  featured.value = level.id
}
function inspect(item: Level) {
  select(item)
  // Keep the large medal in view when the trays are stacked on a phone.
  const box = dialog.value!
  const display = box.querySelector('.presentation')!.getBoundingClientRect()
  if (display.top < box.getBoundingClientRect().top) box.scrollTop = 0
}
function step(d: number) {
  select(levels[(current.value - 1 + levels.length + d) % levels.length]!)
}
function navigate(e: KeyboardEvent) {
  const index = current.value - 1
  const positions: Record<string, number> = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    Home: 0,
    End: levels.length - 1,
  }
  if (!Object.hasOwn(positions, e.key)) return
  e.preventDefault()
  const active = (e.target as HTMLElement).closest('.token')
  step(positions[e.key]! - index)
  if (active)
    nextTick(() =>
      dialog.value?.querySelector<HTMLButtonElement>('.token[aria-pressed=true]')?.focus(),
    )
}
function switchTab(ranking: boolean) {
  if (ranking !== detail.value) sound.menu('page')
  detail.value = ranking
}
function atlas() {
  sound.menu('open')
  const destination = { name: 'atlas', params: { id: selected.value.id } }
  close()
  if (route.name === 'atlas') void router.replace(destination)
  else void router.push(destination)
}
function outside(e: MouseEvent) {
  const r = dialog.value!.getBoundingClientRect()
  if (e.clientX < r.x || e.clientY < r.y || e.clientX > r.right || e.clientY > r.bottom) close()
}
</script>
<template>
  <dialog
    id="badge-case"
    ref="dialog"
    aria-labelledby="case-title"
    @cancel.prevent="close"
    @keydown="navigate"
    @click.self="outside"
  >
    <header>
      <h2 id="case-title"><Icon name="badge" /> Badges</h2>
      <span class="total">{{ completed }} of {{ levels.length }} earned</span>
      <button class="round" autofocus @click="close" aria-label="Close badges">
        <Icon name="close" />
      </button>
    </header>
    <div class="cabinet">
      <section class="showpiece" aria-live="polite">
        <div class="display">
          <button class="step" aria-label="Previous badge" @click="step(-1)">
            <Icon name="back" />
          </button>
          <div
            class="presentation"
            :class="{ earned }"
            :style="{
              '--gem': gem.gem,
              '--art': 'url(' + JSON.stringify(medal(selected)) + ')',
              ...lean,
            }"
            @pointermove="handle"
            @pointerleave="lean = {}"
          >
            <div class="medal" :key="selected.id">
              <Medallion :level="selected" />
              <span v-if="earned" class="sheen" aria-hidden="true"></span>
            </div>
          </div>
          <button class="step" aria-label="Next badge" @click="step(1)"><Icon name="right" /></button>
        </div>
        <div class="record">
          <h3>{{ picked.title }}</h3>
          <div class="world">Level {{ current }} · {{ selected.name }}</div>
          <div class="banner"><RankLine :level="selected" /></div>
          <div class="earned-state" :class="{ earned }">
            <template v-if="earned"><Icon name="check" />Badge earned</template>
          </div>
          <button class="find" @click="atlas"><Icon name="book" />View in atlas</button>
        </div>
      </section>
      <section class="trays">
        <nav aria-label="Collection view">
          <button :aria-pressed="!detail" @click="switchTab(false)">Collection</button>
          <button :aria-pressed="detail" @click="switchTab(true)">Difficulty ranks</button>
        </nav>
        <div v-if="!detail" class="counters">
          <section class="tray" v-for="c in chapters" :key="c.numeral">
            <h3>
              <span class="roman">{{ c.numeral }}</span>{{ c.title }}<span class="divider"></span
              ><span class="number">{{ chapterCount(c.levels) }} / {{ c.levels.length }}</span>
            </h3>
            <div class="pins">
              <button
                v-for="item in c.levels"
                :key="item.id"
                class="token"
                :data-level="item.id"
                :aria-pressed="selected === item"
                :aria-label="
                  item.name +
                  ', ' +
                  difficulty(item) +
                  (profile.entries[item.id]?.completed ? ', badge earned' : ', badge not earned')
                "
                @click="inspect(item)"
                :title="award(item).title"
              >
                <Medallion decorative :level="item" />
              </button>
            </div>
          </section>
        </div>
        <ol class="ladder" v-else>
          <li
            v-for="(rank, i) of ranks"
            :key="rank.name"
            :class="{ chosen: picked.rank === i + 1 }"
            :style="{ '--gem': rank.gem, '--facet': rank.light }"
          >
            <RankMask :rank="i + 1" />
            <span class="title"
              ><span class="ordinal">{{ i + 1 }}</span
              ><span class="label">{{ rank.name }}</span
              ><span class="number">{{ levelsAt(i + 1) }}</span></span
            >
          </li>
        </ol>
      </section>
    </div>
  </dialog>
</template>
<style scoped>
#badge-case {
  --frost: #decaa7;
  width: min(1012px, 94vw);
  max-width: 100vw;
  height: min(732px, 92dvh);
  max-height: 96dvh;
  overflow: auto;
  padding: 0;
  color: #ffedc6;
  border: 1px solid #cf9c51;
  border-radius: 15px;
  background: linear-gradient(130deg, #242746, #081b27 50%, #102b3a);
  box-shadow:
    0 25px 64px #030a1299,
    0 0 0 3px #442719,
    0 0 0 5px #9d7342;
  scrollbar-color: #a68054 #0d2531;
}
#badge-case::backdrop {
  background: #011019cd;
  backdrop-filter: blur(7px);
}
header {
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1em;
  height: clamp(58px, 8.9vh, 81px);
  padding: 0 clamp(12px, 2.43vw, 30px);
  border-bottom: 1px solid #bc884791;
  background: linear-gradient(95deg, #192840, #0b202d 71%);
}
header .round {
  width: 39px;
}
#case-title {
  display: flex;
  align-items: center;
  gap: 0.48em;
  font-size: clamp(22px, 3.37vw, 34px);
}
#case-title .icon {
  width: 0.96em;
  height: 0.96em;
  color: var(--brass);
}
.total {
  margin-right: auto;
  color: var(--frost);
  font-size: clamp(13px, 1.5vw, 16px);
}
.cabinet {
  display: grid;
  grid-template-columns: 45fr 55fr;
  min-height: calc(100% - clamp(58px, 8.9vh, 81px));
  position: relative;
  background: linear-gradient(126deg, #10313d, #101d30 66%, #081a27);
}
.cabinet::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: url('../assets/grain.svg');
  mix-blend-mode: soft-light;
  opacity: 0.18;
}
.trays {
  position: relative;
  padding: 12px clamp(12px, 3vw, 34px) 21px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  border-left: 1px solid #cba46574;
  box-shadow: inset 13px 1px 33px #0109154d;
}
.trays nav {
  display: flex;
  align-items: center;
  gap: 1.76em;
  border-bottom: 1px solid #deb57a38;
}
.trays nav button {
  padding: 0.31em 0;
  min-height: 41px;
  font-size: clamp(14px, 1.57vw, 17px);
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  color: #c2c6ce;
}
.trays nav button[aria-pressed='true'] {
  color: #ffde92;
  border-bottom-color: var(--brass);
}
.showpiece {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  flex-direction: column;
  min-width: 0;
  gap: clamp(12px, 3vh, 26px);
  padding: 25px 16px 24px;
  background: radial-gradient(ellipse at 48% 33%, #3b6b757a, #151d3394 55%, #051522bd);
}
.display {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  gap: 2.5%;
  max-width: 477px;
}
.step {
  display: grid;
  place-items: center;
  color: var(--brass);
  min-width: 38px;
  min-height: 44px;
  font-size: 25px;
  border-radius: 50%;
}
.step:hover,
.find:hover,
.trays nav button:hover {
  color: #fff9d6;
}
.presentation {
  width: min(80%, 45vh);
  position: relative;
  isolation: isolate;
  flex-shrink: 1;
  perspective: 900px;
}
.presentation::before {
  content: '';
  position: absolute;
  inset: -22%;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(closest-side, var(--gem), transparent);
  opacity: 0.16;
}
.presentation.earned::before {
  opacity: 0.5;
}
.medal {
  position: relative;
  transform: rotateX(var(--pitch, 0deg)) rotateY(var(--yaw, 0deg));
  transition: transform 0.28s ease-out;
}
.sheen {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(112deg, transparent 38%, #fffbe8b8 49%, #ffffff30 54%, transparent 63%)
    var(--sweep, 120%) 0 / 260% 100% no-repeat;
  mask: var(--art) center / contain no-repeat;
  mix-blend-mode: soft-light;
  opacity: var(--shine, 0);
  transition: opacity 0.28s;
}
.presentation .medallion {
  opacity: 0.86;
  filter: grayscale(1) sepia(0.26) brightness(0.62) contrast(1.06) drop-shadow(0 11px 13px #010b19cc);
}
.presentation.earned .medallion {
  opacity: 1;
  filter: drop-shadow(0 13px 13px #020814bf);
}
.record h3 {
  font: 500 clamp(20px, 2.23vw, 31px)/1.14 var(--title);
  margin: 0;
  text-wrap: balance;
}
.record .world {
  font-size: clamp(14px, 1.74vw, 19px);
  margin-top: 0.63em;
  color: var(--frost);
}
.banner {
  margin: 1.155em 0 0;
  display: flex;
  justify-content: center;
  font-size: clamp(14px, 1.57vw, 17px);
}
.earned-state {
  margin: 0.63em auto 1.4em;
  min-height: 1.4em;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: center;
  color: #cdc6b4;
}
.earned-state.earned {
  color: #a2edd8;
}
.find {
  display: inline-flex;
  align-items: center;
  gap: 0.61em;
  color: #f7d797;
  background: #081b29ad;
  border-radius: 4px;
  border: 1px solid #d3a86094;
  padding: 0.54em 1.2em;
  min-height: 41px;
}
.counters {
  flex: 1;
  display: grid;
  grid-template-rows: repeat(4, minmax(91px, 1fr));
  align-content: space-evenly;
  row-gap: 8px;
}
.tray h3 {
  display: flex;
  align-items: center;
  gap: 0.67em;
  margin: 0;
  color: #ffde9f;
  font-weight: 400;
  font-size: clamp(14px, 1.649vw, 18px);
}
.roman {
  font: 500 0.84em var(--title);
  color: #d29962;
}
.divider {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, #e6b36e75, #ffdaa411);
}
.number {
  font: 500 0.77em var(--title);
  color: #c1bba8;
}
.pins {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 2.26%;
  margin-top: 4px;
  max-height: calc(100% - 25px);
}
.token {
  display: grid;
  place-items: center;
  position: relative;
  isolation: isolate;
  min-width: 0;
  border-radius: 50%;
  width: 100%;
  max-width: 106px;
}
.token::before {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 50%;
  z-index: -1;
}
.token[aria-pressed='true']::before {
  background: #e1b06120;
  box-shadow:
    0 0 0 1.6px #f3c778,
    0 0 22px #d79e4252;
}
.token .medallion {
  width: 100%;
  max-height: clamp(62px, 11.9vh, 112px);
  transition:
    opacity 0.21s,
    transform 0.21s;
}
.token:hover .medallion,
.token[aria-pressed='true'] .medallion {
  transform: translateY(-2px);
  opacity: 1;
}
.ladder {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template: repeat(5, minmax(76px, 1fr)) / repeat(2, minmax(0, 1fr));
  gap: 4px 10px;
  flex: 1;
}
.ladder li {
  display: flex;
  align-items: center;
  gap: 0.5em;
  min-width: 0;
  font-size: clamp(15px, 1.65vw, 19px);
  line-height: 1.16;
  color: var(--pale);
  border-radius: 9px;
  background: radial-gradient(circle at 21% 50%, color-mix(in srgb, var(--gem) 34%, transparent), transparent 46%);
}
.ladder .rank-mask {
  width: min(47%, 12.4vh, 104px);
}
.ladder .title {
  display: grid;
  gap: 0.16em;
  min-width: 0;
  text-align: left;
  justify-items: start;
}
.ladder .number {
  font-family: inherit;
  font-size: 0.78em;
}
.ladder .chosen {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--facet) 62%, transparent);
  color: #fff3d2;
}
.ordinal {
  color: var(--facet);
  font: 500 0.86em var(--title);
}
@media (max-width: 720px), (orientation: portrait) {
  #badge-case {
    max-width: 535px;
    width: 94vw;
    height: auto;
  }
  header {
    height: 54px;
    gap: 9px;
  }
  .cabinet {
    display: flex;
    flex-direction: column;
  }
  .showpiece {
    padding: 13px 8px;
    gap: 9px;
  }
  .presentation {
    width: min(48vw, 23vh);
  }
  .display {
    gap: 3%;
  }
  .ladder {
    grid-template-rows: repeat(5, minmax(72px, auto));
    gap: 4px 6px;
  }
  .ladder .rank-mask {
    width: min(44%, 78px);
  }
  .ladder li {
    font-size: 15px;
    gap: 0.36em;
  }
  .record h3 {
    font-size: clamp(18px, 5.41vw, 26px);
  }
  .world {
    margin-top: 0.31em;
  }
  .banner {
    margin-top: 0.56em;
  }
  .earned-state {
    margin: 0.31em auto 0.59em;
    font-size: 13px;
  }
  .record .find {
    font-size: 14px;
    min-height: 35px;
    padding: 0.36em 1em;
  }
  .trays {
    border-top: 1px solid #b6945a72;
    border-left: 0;
    box-shadow: none;
    padding: 0 14px 14px;
    gap: 8px;
  }
  .trays nav {
    justify-content: center;
  }
  .counters {
    row-gap: 5px;
    grid-template-rows: repeat(4, minmax(63px, 1fr));
  }
  .token {
    max-width: 78px;
  }
  .token .medallion {
    max-height: min(17vw, 8.3dvh);
  }
}
@media (max-height: 465px) and (orientation: landscape) {
  #badge-case {
    height: 91dvh;
    width: 93vw;
    max-width: 100%;
  }
  header {
    height: 44px;
  }
  .cabinet {
    display: grid;
    grid-template-columns: 44fr 56fr;
    min-height: 0;
  }
  .showpiece {
    position: sticky;
    top: 44px;
    align-self: start;
    gap: 4px;
    padding: 8px;
  }
  .record .find {
    font-size: 13px;
    min-height: 31px;
    padding: 0.29em 0.81em;
  }
  .presentation {
    width: clamp(88px, calc(91dvh - 206px), 190px);
  }
  .record h3 {
    font-size: 17px;
  }
  .record .world,
  .banner,
  .earned-state {
    margin-top: 5px;
    font-size: 12px;
  }
  .earned-state {
    margin-bottom: 4px;
  }
  .trays {
    padding: 0 16px 11px;
  }
  .counters {
    grid-template-rows: repeat(4, 81px);
  }
  .token .medallion {
    max-height: 62px;
  }
}
@media (min-width: 721px) and (orientation: landscape) and (max-height: 640px) {
  .cabinet {
    min-height: 480px;
  }
}
@media (max-width: 369px) and (orientation: portrait) {
  #case-title {
    font-size: 19px;
  }
  header {
    gap: 5px;
    padding-inline: 10px;
  }
  .total {
    font-size: 12px;
  }
  .record .world {
    font-size: 13px;
  }
  .presentation {
    width: min(46vw, 23vh);
  }
}
@media (max-height: 510px) and (orientation: landscape) {
  .showpiece {
    background-color: #102635;
  }
}
</style>
