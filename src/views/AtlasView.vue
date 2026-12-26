<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { findLevel, levels, numberOf, pages } from '../game/atlas'
import { award } from '../game/honours'
import { lastLevel, playLabel, profile } from '../game/progress'
import { showBadges, sound } from '../game/session'
import { useReturn } from '../game/useReturn'
import Icon from '../components/Icon.vue'
import Medallion from '../components/Medallion.vue'
import Plate from '../components/Plate.vue'
import RankMask from '../components/RankMask.vue'
import WorldViewport from '../components/WorldViewport.vue'
import { cachePreview, cacheSpread, cacheSpreads, fetchPreviews, preview } from '../components/previews'
import { settled } from '../components/settled'
import { spreads, sprigs, type Place } from '../components/spreads'

type Page = (typeof pages)[number]
const route = useRoute(),
  router = useRouter()
const goBack = useReturn()
const arriving = router.options.history.state.back === '/'
const selected = computed(() => findLevel(route.params.id) ?? lastLevel.value)
const page = computed(() => pages[award(selected.value).rank - 1]!)
const spread = computed(() => spreads[page.value.rank - 1]!)
const selectedIndex = computed(() => numberOf(selected.value) - 1)
const solved = (id: string) => !!profile.entries[id]?.completed
const tally = computed(() => page.value.levels.filter(({ id }) => solved(id)).length)
const rows = ref<HTMLDivElement>()

// Pointing at the open page brings its picture to life, and pointing at another
// one fetches the photograph. A mouse on its way past does neither.
const viewport = ref<InstanceType<typeof WorldViewport>>()
const wake = () => viewport.value?.wake()
const pointing = new Map(
  levels.map(({ id }) => [id, settled(() => (id === selected.value.id ? wake() : cachePreview(id)))]),
)
const reaching = settled(wake)
// The same goes for the bookmarks.
const leaving = pages.map(({ rank, levels }) =>
  settled(() => {
    void cacheSpread(rank)
    cachePreview(levels[0]!.id)
  }),
)
function lookAhead() {
  fetchPreviews(selectedIndex.value)
  void cacheSpreads(page.value.rank)
}
function status(id: string) {
  if (profile.entries[id]?.state) return 'In progress'
  return solved(id) ? 'Completed' : 'Unexplored'
}

// Everything on a page is placed in its own units: 600 across and 750 down.
const area = ([x, y, width, height]: Place['box']) => ({
  left: x / 6 + '%',
  top: y / 7.5 + '%',
  width: width / 6 + '%',
  height: height / 7.5 + '%',
})
const pin = ({ box, medal: [x, y, r] }: Place) => ({
  '--x': x - r - box[0],
  '--y': y - r - box[1],
  '--w': r * 2,
})
const label = ({ box, text: [x, y, width], side }: Place) => ({
  '--x': x - box[0],
  '--y': y - box[1],
  '--w': width,
  textAlign: side,
})
function bloom([x, y, flower, bud]: NonNullable<Place['sprig']>, open: boolean) {
  return { ...area([x - 34, y - 34, 68, 68]), rotate: (open ? flower : bud) + 'deg' }
}

function focusSelection() {
  rows.value?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true })
}
onMounted(focusSelection)
watch(selected, () => nextTick(focusSelection))
function choose(id: string) {
  if (id === selected.value.id) {
    sound.menu('open')
    void router.push({ name: 'play', params: { id } })
    return
  }
  sound.menu('page')
  void router.replace({ name: 'atlas', params: { id } })
}
function turn(to: Page) {
  if (to !== page.value) choose(to.levels[0]!.id)
}
function step(e: KeyboardEvent) {
  const index = selectedIndex.value,
    spreadIndex = page.value.rank - 1
  const pageAt = (i: number) => levels.indexOf(pages[(i + pages.length) % pages.length]!.levels[0]!)
  const keys: Record<string, number> = {
    ArrowUp: index - 1,
    ArrowDown: index + 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    PageUp: pageAt(spreadIndex - 1),
    PageDown: pageAt(spreadIndex + 1),
    Home: 0,
    End: levels.length - 1,
  }
  if (!Object.hasOwn(keys, e.key)) return
  e.preventDefault()
  const next = levels[(keys[e.key]! + levels.length) % levels.length]!
  if (next !== selected.value) choose(next.id)
}
</script>

<template>
  <section id="atlas" class="screen" :class="{ arriving }" aria-label="Level select">
    <div class="tools left">
      <button class="secondary back" @click="goBack('title')" aria-label="Main menu">
        <Icon name="back" /><span>Main menu</span>
      </button>
      <button
        class="case-link"
        id="badge-book"
        aria-label="Badges"
        title="Badges"
        @click="showBadges(selected.id)"
      >
        <Icon name="badge" /><span>Badges</span>
      </button>
    </div>
    <div class="atmosphere" aria-hidden="true">
      <i
        v-for="n in 50"
        :key="n"
        :style="{
          left: ((n * 19.33) % 100) + '%',
          top: ((n * n * 9.2) % 100) + '%',
          animationDelay: -(n % 13) + 's',
        }"
      ></i>
    </div>
    <div class="volume">
      <nav class="bookmarks" aria-label="Difficulties">
        <button
          v-for="(to, i) of pages"
          :key="to.rank"
          class="bookmark"
          :class="{ turned: to.rank < page.rank, open: to === page }"
          :style="{ '--i': i }"
          :data-rank="to.rank"
          :aria-label="to.name"
          :aria-current="to === page ? 'page' : undefined"
          :title="to.name"
          @click="turn(to)"
          v-on="leaving[i]!"
        >
          <RankMask :rank="to.rank" />
        </button>
      </nav>
      <div class="sheets" :data-rank="page.rank">
        <div class="page verso">
          <img class="art" :key="page.rank" :src="spread.left" alt="" decoding="sync" :draggable="false" />
          <img
            v-for="(level, i) of page.levels"
            :key="level.id"
            class="mark"
            :class="{ shown: level === selected }"
            :src="spread.places[i]!.art"
            :style="area(spread.places[i]!.mark)"
            alt=""
            decoding="sync"
            :draggable="false"
          />
          <template v-for="(level, i) of page.levels" :key="level.id">
            <img
              v-if="spread.places[i]!.sprig"
              class="sprig"
              :src="solved(level.id) ? sprigs.flower : sprigs.bud"
              :style="bloom(spread.places[i]!.sprig!, solved(level.id))"
              alt=""
              decoding="sync"
              :draggable="false"
            />
          </template>
          <header>
            <RankMask :rank="page.rank" />
            <h1>{{ page.name }}</h1>
            <div class="tally">{{ tally }} of {{ page.levels.length }} completed</div>
          </header>
          <div class="index" ref="rows" role="group" aria-label="Levels" @keydown="step">
            <button
              v-for="(level, i) of page.levels"
              :key="level.id"
              class="row"
              :class="{ current: level === selected }"
              :style="area(spread.places[i]!.box)"
              :data-level="level.id"
              :aria-current="level === selected"
              :tabindex="level === selected ? 0 : -1"
              @click="choose(level.id)"
              v-on="pointing.get(level.id)!"
            >
              <Medallion class="pin" :level="level" :style="pin(spread.places[i]!)" decorative />
              <span class="entry" :style="label(spread.places[i]!)">
                <span class="name">{{ level.name }}</span>
                <small>{{ status(level.id) }}</small>
              </span>
            </button>
          </div>
        </div>
        <div class="page recto">
          <img class="art" :key="page.rank" :src="spread.right" alt="" decoding="sync" :draggable="false" />
          <div class="preview">
            <WorldViewport
              ref="viewport"
              :world="selected"
              view="atlas"
              :preview="preview(selected.id)"
              @pictured="lookAhead"
            />
          </div>
          <div class="caption" aria-live="polite">
            <h2>{{ selected.name }}</h2>
            <button
              class="grade"
              @click="showBadges(selected.id)"
              aria-haspopup="dialog"
              title="Inspect badge and difficulty"
            >
              Level {{ numberOf(selected) }}, {{ status(selected.id).toLowerCase() }}
            </button>
            <Plate id="enter" :to="{ name: 'play', params: { id: selected.id } }" v-on="reaching">{{
              playLabel(selected)
            }}</Plate>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
#atlas {
  background: radial-gradient(ellipse at 50% 42%, #1c3a63, #0a1c3b 60%, #050f22);
  display: grid;
  place-items: center;
}
#atlas::before,
.volume::after {
  content: '';
  pointer-events: none;
  position: absolute;
  inset: 0;
  background: url('../assets/grain.svg');
  mix-blend-mode: overlay;
}
#atlas::before {
  opacity: 0.17;
}
.back,
.case-link {
  color: var(--pale);
}
.back {
  font-size: clamp(16px, 1.48vw, 20px);
  padding-inline: 10px;
}
.case-link {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 0.44em;
  min-height: 40px;
  font-size: clamp(15px, 1.38vw, 20px);
}
.back .icon,
.case-link .icon {
  color: var(--brass);
}
.case-link:hover {
  color: #ffdc86;
}
.atmosphere {
  pointer-events: none;
  position: absolute;
  inset: 0;
}
.atmosphere i {
  width: 3px;
  height: 3px;
  position: absolute;
  border-radius: 50%;
  background: #fff6b1;
  box-shadow: 0 0 6px 2px #d0b574;
  opacity: 0.25;
  animation: drift 13s ease-in-out infinite;
}
@keyframes drift {
  0%,
  100% {
    opacity: 0;
  }
  50% {
    opacity: 0.62;
    transform: translate(22px, -44px);
  }
}
.volume {
  container-type: inline-size;
  width: min(84vw, calc((100dvh - 126px) * 1.57), 1550px);
  position: relative;
  isolation: isolate;
  aspect-ratio: 1.57;
  margin-top: 4.8dvh;
  background: linear-gradient(
    90deg,
    #5e381d,
    #513322 20%,
    #2f1c15 46%,
    #674429 49%,
    #3b2418 50%,
    #69472b 51%,
    #24170c 54%,
    #482c19 70%,
    #674027
  );
  border: 1px solid #ae814c;
  border-radius: 1.2% / 1.9%;
  box-shadow:
    0 4px 0 #362015,
    0 6px 0 #160f0c,
    0 18px 46px #000b,
    0 42px 90px #0006,
    inset 0 0 0 4px #231710,
    inset 0 0 0 5px #a07d49;
  animation: unfold 0.55s ease-out;
}
@keyframes unfold {
  from {
    opacity: 0;
    transform: translateY(1rem) scale(0.966);
  }
}
.volume::after {
  opacity: 0.24;
  z-index: -1;
}

/* A face marks each difficulty. The pages that are turned carry theirs on the left. */
.bookmark {
  position: absolute;
  top: calc(3.2% + var(--i) * 9.42%);
  left: calc(100% - 1.1cqw);
  height: 8.3%;
  width: 4.7cqw;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 0.32cqw;
  border-radius: 0 0.9cqw 0.9cqw 0;
  background: var(--cloth);
  box-shadow:
    inset 0 0 0 1px #ffffff2b,
    0 3px 7px #0007;
}
.bookmark.turned {
  left: auto;
  right: calc(100% - 1.1cqw);
  justify-content: flex-start;
  padding: 0 0 0 0.32cqw;
  border-radius: 0.9cqw 0 0 0.9cqw;
}
.bookmark.open {
  width: 6.2cqw;
  cursor: default;
}
.bookmark .rank-mask {
  width: 3.35cqw;
  aspect-ratio: auto;
  transition: scale 0.18s;
}
.bookmark.open .rank-mask {
  width: 4.5cqw;
  margin-right: 0.1cqw;
}
.bookmark:not(.open):hover .rank-mask {
  scale: 1.16;
}
.bookmark[data-rank='1'] {
  --cloth: linear-gradient(90deg, #8fb978, #a9cf90);
}
.bookmark[data-rank='2'] {
  --cloth: linear-gradient(90deg, #5fa3bb, #8ccbd8);
}
.bookmark[data-rank='3'] {
  --cloth: linear-gradient(90deg, #213a94, #3657c0);
}
.bookmark[data-rank='4'] {
  --cloth: linear-gradient(90deg, #57256e, #7d3c97);
}
.bookmark[data-rank='5'] {
  --cloth: linear-gradient(90deg, #a53224, #cf4e38);
}
.bookmark[data-rank='6'] {
  --cloth: linear-gradient(90deg, #8a4c16, #c98a37);
}
.bookmark[data-rank='7'] {
  --cloth: linear-gradient(90deg, #1b1245, #35246f);
}
.bookmark[data-rank='8'] {
  --cloth: linear-gradient(90deg, #1d0c0a, #55170d);
}
.bookmark[data-rank='9'] {
  --cloth: linear-gradient(90deg, #06433a, #0d6a59);
}
.bookmark[data-rank='10'] {
  --cloth: linear-gradient(135deg, #fff 0 30%, #cdd5dd 30.5% 52%, #fff 52.5% 72%, #b7c1cb 72.5%);
}

.sheets {
  position: absolute;
  inset: 1.45cqw 1.55cqw 1.7cqw;
  display: flex;
  perspective: 1700px;
  transform-style: preserve-3d;
  color: var(--ink);
  filter: drop-shadow(0 0.47cqw 0.16cqw #1c0f08aa);
}
.page {
  /* Lengths on a page count in its own units, 600 to its width. */
  --u: calc(100cqw / 600);
  --focus: var(--ink);
  container-type: inline-size;
  position: relative;
  width: 50%;
  height: 100%;
  overflow: hidden;
  background: var(--sheet);
}
.verso {
  border-radius: 1.4% 3% 1.4% 0.8% / 1.1% 2.4% 1.1% 0.7%;
}
.recto {
  border-radius: 3% 1.4% 0.8% 1.4% / 2.4% 1.1% 0.7% 1.1%;
}
/* The paper bends towards the spine. */
.page::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(90deg, #0002, transparent 5% 76%, #0000000d 87%, #00000026 95%, #0000006e);
}
.recto::after {
  background: linear-gradient(90deg, #00000080, #00000033 4%, #0000000f 11%, transparent 19% 95%, #0002);
}
.arriving .page {
  transform-origin: 0 center;
  animation: open-sheet 0.62s cubic-bezier(0.23, 0.73, 0.22, 1) both;
}
.arriving .verso {
  transform-origin: right center;
  animation-name: open-cover;
}
@keyframes open-sheet {
  from {
    transform: rotateY(-26deg);
    filter: brightness(0.67);
  }
}
@keyframes open-cover {
  from {
    transform: rotateY(64deg);
    filter: brightness(0.58);
  }
}
.art,
.mark,
.sprig {
  position: absolute;
  pointer-events: none;
  user-select: none;
}
.art {
  inset: 0;
  width: 100%;
  height: 100%;
}
.mark {
  opacity: 0;
  transition: opacity 0.18s;
}
.mark.shown {
  opacity: 1;
}
header {
  position: absolute;
  inset: 4.4% 0 auto;
  text-align: center;
}
header .rank-mask {
  width: calc(116.4 * var(--u));
  margin-inline: auto;
}
h1 {
  margin-top: calc(4 * var(--u));
  font-size: calc(var(--title, 50.8) * var(--u));
  font-weight: 400;
  line-height: 1.05;
  color: var(--heading, inherit);
}
.tally {
  font-size: max(12px, calc(16.8 * var(--u)));
  margin-top: calc(4.3 * var(--u));
  color: var(--count, var(--soft));
}
.row {
  position: absolute;
  border-radius: calc(12 * var(--u));
}
.row:focus-visible {
  outline: 2px dashed currentColor;
  outline-offset: calc(-3 * var(--u));
}
.row.current {
  color: var(--chosen, inherit);
  --soft: var(--chosen-soft, inherit);
}
.pin.medallion,
.entry {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
}
.pin.medallion {
  transition: scale 0.18s;
}
.row:hover .pin {
  scale: 1.06;
}
.pin.medallion:not(.earned) {
  filter: var(--engraved);
  opacity: var(--faint, 0.66);
}
.entry {
  translate: 0 -50%;
  text-align: left;
}
.name {
  display: block;
  font-size: calc(var(--name, 27.2) * var(--u));
  line-height: 1.12;
  text-wrap: balance;
}
.entry small {
  display: block;
  font-size: max(12px, calc(16.1 * var(--u)));
  margin-top: calc(3.7 * var(--u));
  color: var(--soft);
}
.preview {
  position: absolute;
  left: 2%;
  top: 8%;
  width: 96%;
  /* The shape of the photographs */
  aspect-ratio: 1107 / 902;
  isolation: isolate;
  filter: drop-shadow(0 calc(9 * var(--u)) calc(8 * var(--u)) #0003);
}
.preview :deep(canvas:focus-visible) {
  outline: 1px dashed currentColor;
  outline-offset: -6px;
}
.caption {
  position: absolute;
  inset: auto 0 6.4%;
  text-align: center;
}
h2 {
  font-size: calc(43.4 * var(--u));
  font-weight: 400;
  line-height: 1.1;
}
.grade {
  font-size: max(12px, calc(16.8 * var(--u)));
  line-height: 1.24;
  margin: calc(5 * var(--u)) 0 calc(16 * var(--u));
  color: var(--soft);
}
.grade:hover {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
#enter {
  margin-inline: auto;
  width: calc(260 * var(--u));
  height: calc(52 * var(--u));
  min-height: 32px;
  border-radius: calc(5 * var(--u));
  font-size: max(15px, calc(19.8 * var(--u)));
  color: var(--plate-ink, #fff2d8);
  background: var(--plate);
  box-shadow:
    var(--plate-rim, 0 0 #0000),
    0 2px 0 var(--plate-foot),
    0 8px 16px #0003;
}
#enter::before {
  display: none;
}
#enter:hover {
  filter: brightness(1.12);
}
#enter:active {
  transform: translateY(2px);
  box-shadow:
    var(--plate-rim, 0 0 #0000),
    0 1px 0 var(--plate-foot);
}

/* Easy: a pressed garden */
.sheets[data-rank='1'] {
  --sheet: #f0f3d8;
  --ink: #24452f;
  --soft: #4d6d45;
  --plate: linear-gradient(#3f8a5a, #2c6b45);
  --plate-foot: #1c4a30;
  --chosen: #1b5a37;
  --engraved: grayscale(1) sepia(0.6) brightness(0.8);
}
/* Normal: a sea chart */
.sheets[data-rank='2'] {
  --sheet: #deefef;
  --ink: #123c50;
  --soft: #35657a;
  --plate: linear-gradient(#2a7f9f, #1c6280);
  --plate-foot: #10425a;
  --chosen: #a83a24;
  --engraved: grayscale(1) sepia(0.5) hue-rotate(160deg) brightness(0.85);
}
/* Hard: a crystal on the drawing board */
.sheets[data-rank='3'] {
  --sheet: #2443a4;
  --ink: #f2f7ff;
  --soft: #b9cff8;
  --plate: linear-gradient(#fff, #d5e5ff);
  --plate-foot: #0f1d5c;
  --plate-ink: #1b2f86;
  --chosen: #17297c;
  --chosen-soft: #4a62ad;
  --engraved: grayscale(1) sepia(0.6) hue-rotate(185deg) brightness(1.25) contrast(0.9);
  --title: 57;
  --name: 25.5;
  --heading: #dfeaff3d;
}
.sheets[data-rank='3'] h1 {
  -webkit-text-stroke: calc(1.2 * var(--u)) #f2f7ff;
}
.sheets[data-rank='3'] .current {
  --engraved: grayscale(1) sepia(0.6) hue-rotate(185deg) brightness(0.8);
}
/* Very hard: a woven banner. Some titles are part of the drawing, so the heading itself stays unseen. */
.sheets[data-rank='4'] {
  --sheet: #572669;
  --ink: #ffe9bd;
  --soft: #e3c0dc;
  --plate: linear-gradient(#e6b455, #bf8430);
  --plate-foot: #6b3f14;
  --plate-ink: #3a1348;
  --chosen: #3a1348;
  --chosen-soft: #6f3568;
  --engraved: grayscale(1) sepia(0.7) hue-rotate(255deg) brightness(0.95);
  --heading: transparent;
}
/* Extreme: a woodcut in two inks */
.sheets[data-rank='5'] {
  --sheet: #f0dcb8;
  --ink: #231510;
  --soft: #6b3a28;
  --plate: #231510;
  --plate-foot: #000;
  --plate-ink: #f8ead0;
  --engraved: grayscale(1) sepia(0.4) contrast(1.1);
  --title: 61.9;
  --heading: #f8ead0;
  --count: #f3cfae;
}
.sheets[data-rank='5'] .row {
  color: #f8ead0;
  --soft: #f3cfae;
}
/* Insane: one more try, one more try, one more try */
.sheets[data-rank='6'] {
  --sheet: #a5641f;
  --ink: #150a05;
  --soft: #3d1a08;
  --plate: linear-gradient(#24110a, #0f0603);
  --plate-foot: #000;
  --plate-ink: #f4c078;
  --engraved: grayscale(1) sepia(0.75) brightness(1.15) contrast(1.05);
  --faint: 0.9;
  --name: 29.1;
  --heading: transparent;
  --count: #150a05;
}
.sheets[data-rank='6'] .row {
  color: #ffe3b0;
  --soft: #e0a45c;
}
.sheets[data-rank='6'] .row.current {
  color: #fff3d6;
  --soft: #ffd9a0;
}
/* Nightmare: three moons */
.sheets[data-rank='7'] {
  --sheet: linear-gradient(#130a36, #2b1866 46%, #51309a 72%, #1a0d42);
  --ink: #efe6ff;
  --soft: #b9a3ee;
  --plate: linear-gradient(#8f4fe8, #6a2fc4);
  --plate-foot: #2b0f63;
  --engraved: grayscale(1) sepia(0.5) hue-rotate(215deg) brightness(0.75);
  --faint: 0.85;
  --name: 26.6;
  --chosen: #ff9bf6;
}
/* Hell: basalt over fire */
.sheets[data-rank='8'] {
  --sheet: #1c0a07;
  --ink: #ffe3bf;
  --soft: #f0a478;
  --plate: linear-gradient(#ff8a24, #d43c0a);
  --plate-foot: #5a1204;
  --plate-ink: #2a0803;
  --engraved: grayscale(1) sepia(0.7) hue-rotate(-25deg) brightness(0.9);
  --name: 33.4;
  --heading: transparent;
}
/* Godlike: two shrines of jade and gold */
.sheets[data-rank='9'] {
  --sheet: #075243;
  --ink: #fff3cf;
  --soft: #a5e3c5;
  --plate: linear-gradient(#f0cf7c, #c2923a);
  --plate-foot: #5f4212;
  --plate-ink: #0a3a2e;
  --chosen: #0a4336;
  --chosen-soft: #2c7059;
  --engraved: grayscale(1) sepia(0.5) hue-rotate(95deg) brightness(0.85);
  --faint: 0.85;
  --name: 31;
  --heading: transparent;
}
/* Impossible: clear diamond */
.sheets[data-rank='10'] {
  --sheet: #eef1f4;
  --ink: #12161c;
  --soft: #5d6772;
  --plate: linear-gradient(168deg, #fff 0 34%, #dfe5ea 34.4% 52%, #f8fafb 52.4% 74%, #c5ced7 74.4%);
  --plate-foot: #6e7985;
  --plate-ink: #12161c;
  --plate-rim: 0 0 0 1px #8d98a4;
  --engraved: grayscale(1) contrast(1.1) brightness(1.05);
  --faint: 0.95;
  --name: 32.2;
  --heading: transparent;
}
.sheets[data-rank='10'] h1 {
  width: fit-content;
  margin-inline: auto;
  background: linear-gradient(
    115deg,
    #0d1116 0 18%,
    #56616d 18.4% 27%,
    #12161c 27.4% 46%,
    #7c8894 46.4% 53%,
    #0d1116 53.4% 74%,
    #4b5560 74.4% 83%,
    #12161c 83.4%
  );
  background-clip: text;
}
.sheets[data-rank='10'] .row:not(.current) {
  color: #4a545f;
}

/* On an upright screen one page lies above the other. */
@media (max-aspect-ratio: 1/1) {
  .volume {
    width: min(92vw, calc((100dvh - 130px) / 2.46));
    aspect-ratio: 1 / 2.46;
    margin-top: 100px;
  }
  .sheets {
    flex-direction: column;
  }
  .page {
    width: 100%;
    height: 50%;
  }
  .bookmark,
  .bookmark.turned {
    inset: auto auto calc(100% - 4px) calc(var(--i) * 10%);
    justify-content: center;
    width: 9.6%;
    height: 11cqw;
    padding: 0;
    border-radius: 2cqw 2cqw 0 0;
  }
  .bookmark .rank-mask,
  .bookmark.open .rank-mask {
    width: 8cqw;
    margin: 0;
  }
  .case-link span {
    display: none;
  }
}
</style>
