<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { award, difficulty, ranks } from '../game/honours'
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
  return (list.length > 1 ? 'Levels ' : 'Level ') + list.join(', ')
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
          <button class="quiet find" @click="atlas"><Icon name="book" />View in atlas</button>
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
            :style="{ '--gem': rank.gem }"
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
  width: min(1012px, 94vw);
  max-width: 100vw;
  --tall: min(860px, 92dvh);
  height: var(--tall);
  max-height: 96dvh;
  overflow: auto;
  padding: 0;
  outline: none;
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
  border-bottom: 1px solid #a97b3e66;
  background: #fbeecb;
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
  color: var(--ribbon);
}
.total {
  margin-right: auto;
  color: var(--sepia);
  font-size: clamp(13px, 1.5vw, 16px);
}
.cabinet {
  display: grid;
  grid-template-columns: 45fr 55fr;
  min-height: calc(100% - clamp(58px, 8.9vh, 81px));
  position: relative;
  background: radial-gradient(ellipse at 25% 20%, #fff6db, #f4e1b8 65%, #e3c897);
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
  border-left: 1px solid #a97b3e55;
}
.trays nav {
  display: flex;
  align-items: center;
  gap: 1.76em;
  border-bottom: 1px solid #a97b3e55;
}
.trays nav button {
  padding: 0.31em 0;
  min-height: 41px;
  font-size: clamp(14px, 1.57vw, 17px);
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  color: var(--sepia);
}
.trays nav button[aria-pressed='true'] {
  color: var(--ink);
  border-bottom-color: var(--ribbon);
}
.showpiece {
  position: sticky;
  top: clamp(58px, 8.9vh, 81px);
  align-self: start;
  height: calc(var(--tall) - clamp(58px, 8.9vh, 81px));
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  flex-direction: column;
  min-width: 0;
  gap: clamp(12px, 3vh, 26px);
  padding: 25px 16px 24px;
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
  color: var(--ribbon);
  min-width: 38px;
  min-height: 44px;
  font-size: 25px;
  border-radius: 50%;
}
.step:hover {
  background: #8a5a2826;
}
.trays nav button:hover {
  color: var(--ribbon);
}
.presentation {
  width: min(80%, 45vh);
  position: relative;
  flex-shrink: 1;
  perspective: 900px;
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
.presentation .medallion:not(.earned) {
  opacity: 0.74;
}
.presentation .medallion.earned {
  filter: drop-shadow(0 9px 9px #5a2a1255);
}
.record h3 {
  font-size: clamp(20px, 2.23vw, 31px);
  font-weight: 400;
  line-height: 1.14;
  margin: 0;
  text-wrap: balance;
}
.record .world {
  font-size: clamp(14px, 1.74vw, 19px);
  margin-top: 0.63em;
  color: var(--sepia);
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
  color: var(--sepia);
}
.earned-state.earned {
  color: #1f6a55;
}
.find {
  margin-inline: auto;
}
.counters {
  /* Six chapters fill the height below the tabs. */
  --pin: clamp(56px, calc((var(--tall) - 167px) / 6 - 36px), 84px);
  flex: 1;
  display: grid;
  grid-auto-rows: minmax(auto, 1fr);
  align-content: space-evenly;
  row-gap: 8px;
}
.tray h3 {
  display: flex;
  align-items: center;
  gap: 0.67em;
  margin: 0;
  font-weight: 400;
  font-size: clamp(14px, 1.649vw, 18px);
}
.roman {
  font-size: 0.9em;
  color: var(--ribbon);
}
.divider {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, #a97b3e88, #a97b3e11);
}
.number {
  font-size: 0.84em;
  color: var(--sepia);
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
  max-width: var(--pin);
}
.token::before {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 50%;
  z-index: -1;
}
.token[aria-pressed='true']::before {
  background: #fff8e2;
  box-shadow: 0 0 0 2px var(--ribbon);
}
.token .medallion {
  width: 100%;
  max-height: var(--pin);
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
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--gem) 74%, #1a0f12);
}
.ordinal {
  color: color-mix(in srgb, var(--gem) 58%, #1a0f12);
  font-size: 0.9em;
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
    position: relative;
    top: 0;
    align-self: auto;
    height: auto;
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
    border-top: 1px solid #a97b3e66;
    border-left: 0;
    box-shadow: none;
    padding: 0 14px 14px;
    gap: 8px;
  }
  .trays nav {
    justify-content: center;
  }
  .counters {
    --pin: min(17vw, 8.3dvh, 78px);
    row-gap: 5px;
    grid-auto-rows: minmax(63px, 1fr);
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
    height: auto;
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
    --pin: 60px;
    grid-auto-rows: 85px;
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
</style>
