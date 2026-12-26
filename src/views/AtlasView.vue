<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useReturn } from '../game/useReturn'
import MapDetails from '../components/MapDetails.vue'
import { useRoute, useRouter } from 'vue-router'
import { levels, chapters, findLevel, numberOf, difficulty } from '../game/atlas'
import { completed, profile, lastLevel, playLabel } from '../game/progress'
import { sound, showBadges } from '../game/session'
import Medallion from '../components/Medallion.vue'
import RankLine from '../components/RankLine.vue'
import RankMask from '../components/RankMask.vue'
import { award } from '../game/honours'
import Icon from '../components/Icon.vue'
import Plate from '../components/Plate.vue'
import Engraving from '../components/Engraving.vue'
import WorldViewport from '../components/WorldViewport.vue'
import { preview, fetchPreviews, cachePreview } from '../components/previews'
import { settled } from '../components/settled'

const route = useRoute(),
  router = useRouter()
const goBack = useReturn()
const arriving = router.options.history.state.back === '/'
const selected = computed(() => findLevel(route.params.id) ?? lastLevel.value)
const rows = ref<HTMLDivElement>()
const chapter = computed(() => chapters.find((c) => c.levels.includes(selected.value))!)
const selectedIndex = computed(() => numberOf(selected.value) - 1)
const shown = computed(() => chapter.value.levels)
const paper: Record<string, string> = {
  III: 'expedition',
  IV: 'expedition uncharted',
  V: 'voyage',
  VI: 'expedition beyond',
}
const sheet = computed(() => paper[chapter.value.numeral])
// The level a turn of the page leads to: the end of the last chapter, or the start of the next.
const beyond = (way: number) => {
  const edge = shown.value.at(way < 0 ? 0 : -1)!
  return levels[(levels.indexOf(edge) + way + levels.length) % levels.length]!
}
// Pointing at the open page brings its picture to life, and pointing at another
// one fetches the photograph. A mouse on its way past does neither.
const viewport = ref<InstanceType<typeof WorldViewport>>()
const wake = () => viewport.value?.wake()
const pointing = new Map(
  levels.map(({ id }) => [id, settled(() => (id === selected.value.id ? wake() : cachePreview(id)))]),
)
const reaching = settled(wake)
// The same goes for the buttons that lead to another chapter.
const leaving = [-1, 1].map((way) => settled(() => cachePreview(beyond(way).id)))
function status(id: string) {
  const entry = profile.entries[id]
  if (entry?.state) return 'In progress'
  return entry?.completed ? 'Completed' : 'Unexplored'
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
function move(index: number) {
  const next = levels[(index + levels.length) % levels.length]!
  if (next !== selected.value) choose(next.id)
}
function step(e: KeyboardEvent) {
  const idx = selectedIndex.value
  const keys: Record<string, number> = {
    ArrowUp: idx - 1,
    ArrowDown: idx + 1,
    ArrowLeft: idx - 1,
    ArrowRight: idx + 1,
    Home: 0,
    End: levels.length - 1,
  }
  if (!Object.hasOwn(keys, e.key)) return
  e.preventDefault()
  move(keys[e.key]!)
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
    <div class="volume" :class="sheet">
      <div class="sheets">
        <div class="page verso" :class="{ full: shown.length > 4 }">
          <div class="marker" aria-hidden="true">
            <svg viewBox="0 0 20 20"><use href="#star" /></svg>
          </div>
          <header>
            <svg
              v-if="chapter.numeral === 'IV'"
              class="sigil myth"
              viewBox="0 0 180 100"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M90 89L70 55 80 35H100L110 55ZM70 55H110L90 35ZM80 55L90 89 100 55 M90 26V12M83 19H97"
              />
              <path
                id="wing-crest"
                d="M77 75Q36 69 9 23L47 46 33 13 66 45 60 20 78 34M25 34L60 60 44 34M32 50L71 68M72 84H46M67 92H83"
              />
              <use href="#wing-crest" transform="translate(180 0)scale(-1 1)" />
            </svg>
            <svg
              v-else-if="chapter.numeral === 'V'"
              class="sigil"
              viewBox="0 0 180 100"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linejoin="round"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M52 62 90 14 128 62ZM90 14V62M90 14 76 62M36 62H144L124 84H58ZM76 62 58 84M104 62 124 84" />
              <path
                d="M8 90q8-8 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0M22 98q8-8 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0"
                stroke-width="1.8"
              />
              <path
                d="m150 18 3 9 9 3-9 3-3 9-3-9-9-3 9-3zM28 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <svg
              v-else-if="chapter.numeral === 'VI'"
              class="sigil"
              viewBox="0 0 180 100"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linejoin="round"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="90" cy="48" r="25" />
              <path d="M75 28a25 25 0 0 0 30 40A29 29 0 0 1 75 28Z" fill="currentColor" stroke="none" />
              <path
                d="M90 8v7M90 81v7M50 48h7M123 48h7M62 20l5 5M113 71l5 5M118 20l-5 5M67 71l-5 5"
                stroke-width="3.2"
              />
              <path d="M6 72q18-16 34 0-10 12-22 4M174 72q-18-16-34 0 10 12 22 4M46 92h88" stroke-width="2" />
              <path
                d="m22 26 3 8 8 3-8 3-3 8-3-8-8-3 8-3zM158 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <svg
              v-else-if="chapter.numeral === 'III'"
              class="sigil"
              aria-hidden="true"
              viewBox="0 0 180 100"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
            >
              <path
                d="M10 73h30l22-30 12 13 18-33 13 24 12-9 23 35h30M41 73h98M60 73l23-28 11 11 9-12m-12-18 21 47M57 81h66m-49 8h32"
              />
              <path
                d="m133 9 4 12 12 4-12 3-4 12-4-12-12-3 12-4zM41 25l3 7 8 3-8 2-3 8-2-8-9-2 9-3z"
                fill="currentColor"
              />
            </svg>
            <svg v-else class="sigil" aria-hidden="true" viewBox="0 0 180 100">
              <use href="#crest" />
            </svg>
            <h1>Select level</h1>
            <div class="tally">{{ completed }} of {{ levels.length }} completed</div>
          </header>
          <div
            class="index"
            ref="rows"
            :class="{ many: levels.length > 1 }"
            role="group"
            aria-label="Levels"
            @keydown="step"
          >
            <button
              v-if="levels.length > 1"
              class="turn previous"
              aria-label="Previous level"
              @click="move(selectedIndex - 1)"
            >
              <Icon name="back" />
            </button>
            <button
              v-for="level of shown"
              class="row"
              :key="level.id"
              :data-level="level.id"
              :aria-current="level.id === selected.id"
              :tabindex="level.id === selected.id ? 0 : -1"
              @click="choose(level.id)"
              v-on="pointing.get(level.id)!"
              :class="{ current: level.id === selected.id }"
            >
              <span class="seal">{{ numberOf(level) }}</span>
              <span class="entry">
                <span class="name">{{ level.name }}</span>
                <span class="status"
                  ><small>{{ status(level.id) }}</small
                  ><span class="rank-name"
                    ><RankMask :rank="award(level).rank" />{{ difficulty(level) }}</span
                  ></span
                >
              </span>
              <Medallion class="index-pin" :level="level" decorative />
            </button>
            <button
              v-if="levels.length > 1"
              class="turn"
              aria-label="Next level"
              @click="move(selectedIndex + 1)"
            >
              <Icon name="right" />
            </button>
          </div>
          <div class="pagination" v-if="chapters.length > 1">
            <button class="turn" aria-label="Previous page" @click="choose(beyond(-1).id)" v-on="leaving[0]!">
              <Icon name="back" />
            </button>
            <span
              >Chapter {{ chapter.numeral
              }}<span class="chapter-name"> · {{ chapter.title }}</span></span
            >
            <button class="turn" aria-label="Next page" @click="choose(beyond(1).id)" v-on="leaving[1]!">
              <Icon name="right" />
            </button>
          </div>
          <Engraving v-if="shown.length < 3" />
          <div class="folio pre">The Quiet Atlas</div>
        </div>
        <div class="page recto">
          <div class="preview">
            <MapDetails />
            <WorldViewport
              ref="viewport"
              :world="selected"
              view="atlas"
              :preview="preview(selected.id)"
              @pictured="fetchPreviews(selectedIndex)"
            />
            <button
              v-if="profile.entries[selected.id]?.completed"
              class="stamp"
              @click="showBadges(selected.id)"
              aria-label="Inspect earned badge"
            >
              <Medallion :level="selected" />
            </button>
          </div>
          <div class="caption" aria-live="polite">
            <button
              class="pre grade"
              @click="showBadges(selected.id)"
              aria-haspopup="dialog"
              title="Inspect badge and difficulty"
            >
              <span>Level {{ numberOf(selected) }}</span>
              <RankLine :level="selected" />
            </button>
            <h2>{{ selected.name }}</h2>
            <Plate
              id="enter"
              class="ribbon"
              :to="{ name: 'play', params: { id: selected.id } }"
              v-on="reaching"
              ><Icon :name="playLabel(selected) === 'Replay' ? 'restart' : 'right'" />{{
                playLabel(selected)
              }}</Plate
            >
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
#atlas {
  --focus: #a35827;
  --rule: #886237;
  --vellum: #f1dcad;
  --gutter: 2.4cqw;
  background:
    radial-gradient(ellipse at 50% 42%, #1c3a63, #0a1c3b 60%, #050f22);
  display: grid;
  place-items: center;
}
#atlas::before,
.page::after,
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
.back {
  --focus: var(--pale);
}
.volume {
  perspective: 1700px;
}
.stamp {
  position: absolute;
  z-index: 2;
  width: clamp(54px, 25%, 136px);
  right: 0;
  bottom: 0.6%;
  transform: rotate(6deg);
  cursor: pointer;
  transition: transform 0.23s;
}
.stamp:hover {
  transform: rotate(0) scale(1.093);
}
.case-link {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--pale);
  padding: 0 0.44em;
  min-height: 40px;
  font-size: clamp(15px, 1.38vw, 20px);
}
.case-link .icon {
  color: var(--brass);
}
.case-link:hover {
  color: #ffdc86;
}
.status {
  display: flex;
  align-items: baseline;
  gap: 0.56em;
  flex-wrap: nowrap;
  white-space: nowrap;
}
.rank-name {
  font-size: max(12px, 1.064cqw);
  opacity: 0.87;
}
.rank-name .rank-mask {
  display: inline-block;
  vertical-align: middle;
  width: 2.15em;
  margin: -0.7em 0.3em -0.6em 0;
}
.index-pin.medallion {
  width: 5.5cqw;
  margin: -0.5cqw -0.4cqw;
  flex: none;
}
.row.current .index-pin.medallion:not(.earned) {
  opacity: 0.82;
}
.sheets {
  perspective: 1700px;
  transform-style: preserve-3d;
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
  to {
    transform: none;
    filter: brightness(1);
  }
}
@keyframes open-cover {
  from {
    transform: rotateY(64deg);
    filter: brightness(0.58);
  }
  to {
    transform: none;
    filter: brightness(1);
  }
}
.back {
  color: var(--pale);
  font-size: clamp(16px, 1.48vw, 20px);
  padding-inline: 10px;
}
.back .icon {
  color: var(--brass);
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
  width: min(88vw, calc((100dvh - 126px) * 1.57), 1550px);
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
  border-radius: 1.2% 1.2% 1.8% 1.8%;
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
.sheets {
  position: absolute;
  inset: 1.45cqw 1.55cqw 1.7cqw;
  display: flex;
  color: var(--ink);
  filter: drop-shadow(0 0.47cqw 0.16cqw #1c0f08aa);
}
.page {
  width: 50%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  background:
    linear-gradient(
      90deg,
      #a5693226 0%,
      transparent 9% 64%,
      #74431f0a 81%,
      #713f1c2b 94%,
      #49250769 100%
    ),
    radial-gradient(ellipse at 40% 28%, #fff6d8, #f3dfb8 62%, #d8b87f);
  box-shadow:
    inset 0 0 1.65cqw #8c4c1761,
    0 0.13cqw #b28d58,
    0 0.24cqw #f5dfb0,
    0 0.34cqw #aa844e,
    0 0.45cqw #c7b381,
    0 0.56cqw #95764c;
  border-radius: 2% 4% 2% 1%;
  padding: var(--gutter) 4.7cqw;
}
.recto {
  background:
    linear-gradient(90deg, #46200a88 0%, #884f242e 6%, transparent 15% 90%, #b68c462b),
    radial-gradient(ellipse at 52% 35%, #fcf1cf, #f1deb1 65%, #d8b982);
  border-radius: 4% 2% 1% 2%;
  padding-inline: var(--gutter);
}
.page::after {
  opacity: 0.38;
  mix-blend-mode: soft-light;
}
.page::before {
  content: '';
  position: absolute;
  inset: 1.45cqw;
  pointer-events: none;
  border: 1px solid #a97b3e77;
  outline: 1px solid #ac814755;
  outline-offset: 0.32cqw;
}
.marker {
  position: absolute;
  top: -1.55cqw;
  left: 4.45cqw;
  width: 3.65cqw;
  height: 9.8cqw;
  background: linear-gradient(
    90deg,
    #5a1f1a,
    #953829 11%,
    #c27751 14%,
    #a44830 16%,
    #8d3025 72%,
    #993924 84%,
    #c27751 86%,
    #6c251c 89%
  );
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%);
  color: #f8d69a;
  display: grid;
  place-items: center;
  z-index: 2;
}
.marker svg {
  width: 1.48cqw;
}
header {
  text-align: center;
  padding: 1.8cqw 0 2.6cqw;
}
.sigil {
  width: 8cqw;
  margin: 0 auto 0.7cqw;
  color: #865627;
}
h1 {
  font-size: 3.62cqw;
  line-height: 1.18;
}
.tally {
  font-size: max(14px, 1.39cqw);
  margin-top: 0.62cqw;
  color: #6a4b29;
}
.index {
  width: 100%;
  position: relative;
  z-index: 1;
  padding: 0.45cqw;
}
.name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.turn {
  display: grid;
  place-items: center;
  width: 42px;
  min-height: 42px;
  color: #794322;
}
.turn:hover {
  color: #26210d;
  background: #9c61351b;
}
.index .turn {
  display: none;
}
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1cqw;
  font-size: max(14px, 1.4cqw);
  margin: 1cqw 0;
}
.pagination .turn {
  border: 1px solid #99623266;
  border-radius: 50%;
  min-height: min(4cqw, 42px);
  width: min(4cqw, 42px);
  position: relative;
}
.pagination .turn::after {
  content: '';
  position: absolute;
  inset: -6px;
}
.pagination .turn:last-child {
  background: var(--ribbon);
  color: #ffeccb;
}
.pagination .turn:last-child:hover {
  background: #7c2a22;
}
.index .row {
  display: flex;
  align-items: center;
  gap: 1.45cqw;
  width: 100%;
  text-align: left;
  color: #423423;
  padding: 1.33cqw 1.72cqw;
  border-block: 1px solid #ac895b6e;
}
.index .row.current {
  background: linear-gradient(90deg, #e9cd9333, #8d5e1f28 40%, #e7c68733);
  border-color: #986834;
}
.index .row:hover {
  background-color: #a26d2120;
}
.index .row:focus-visible {
  outline: 1px dashed #795127;
  outline-offset: -6px;
}
.seal {
  display: grid;
  place-items: center;
  width: 3.6cqw;
  height: 3.6cqw;
  text-align: center;
  color: #f0d19a;
  background: #1d4a4b;
  box-shadow:
    inset 0 0 0 2px #214245,
    inset 0 0 0 3px #d1b274;
  flex: none;
  border-radius: 50%;
  font-size: 1.8cqw;
}
.entry {
  font-size: max(18px, 2.14cqw);
  line-height: 1.18;
  flex: 1;
  min-width: 0;
}
.entry small {
  font-size: max(13px, 1.18cqw);
  color: #735334;
  display: block;
  margin-top: 0.23em;
}
.index .icon {
  color: #805624;
  width: 1.92cqw;
  height: 1.92cqw;
}
.engraving {
  width: 98%;
  color: #6e4824;
  opacity: 0.77;
  margin: auto 0 0;
  min-height: 0;
}
.folio {
  white-space: nowrap;
  font-size: max(12px, 1.3cqw);
  margin: auto 0 0.25cqw;
}
.pre {
  color: #865b29;
}
.preview {
  position: relative;
  width: 105%;
  height: 67%;
  isolation: isolate;
  filter: drop-shadow(1px 10px 8px #693f202b);
}
.preview :deep(canvas:focus-visible) {
  outline: 1px dashed #885c24;
  outline-offset: -6px;
}
.caption {
  max-width: 100%;
  text-align: center;
  margin: auto 0 auto;
}
.caption .pre {
  font-size: max(13px, 1.35cqw);
  margin-bottom: 0.5cqw;
}
h2 {
  font-size: 3.63cqw;
  line-height: 1.1;
  text-wrap: balance;
}
#enter {
  margin: 1.9cqw auto 0.24cqw;
  font-size: max(15px, 1.61cqw);
  width: 13.7em;
}

@media (max-aspect-ratio: 1/1), (max-width: 700px) and (orientation: portrait) {
  #atlas {
    padding-top: calc(env(safe-area-inset-top) + 62px);
    padding-bottom: calc(12px + env(safe-area-inset-bottom));
  }
  .volume {
    width: min(93vw, calc((100dvh - 98px) * 0.64));
    margin: 0;
    aspect-ratio: 0.64;
    border-radius: 2%;
    min-width: min(86vw, 317px);
  }
  .sheets {
    inset: 3cqw 3cqw 4cqw;
    overflow: hidden;
    background: radial-gradient(ellipse at 50% 33%, #fff6d8, #f3dfb8 62%, #d8b87f);
    flex-direction: column;
    justify-content: space-between;
  }
  .sheets::after {
    content: '';
    position: absolute;
    inset: 2cqw;
    border: 1px solid #a97b3e88;
    outline: 1px solid #ac814777;
    outline-offset: 0.8cqw;
    pointer-events: none;
  }
  .page {
    width: 100%;
    box-shadow: none;
    background: none;
    border-radius: 0;
    position: static;
    padding: 0 7cqw;
  }
  .page::before,
  .sigil,
  .folio,
  .engraving,
  .tally,
  .verso::after {
    display: none;
  }
  .marker {
    top: -1cqw;
    left: 8cqw;
    width: 7cqw;
    height: 17cqw;
  }
  .marker svg {
    width: 3cqw;
  }
  .verso {
    height: 32%;
    padding-top: 2.4cqw;
  }
  h1 {
    font-size: 6cqw;
  }
  header {
    padding: 2.3cqw 0;
  }
  .index {
    max-height: 24.5cqw;
  }
  .index.many {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 110%;
  }
  .index.many .row {
    flex: 1;
    min-width: 0;
    height: 19cqw;
  }
  .index.many .row:not(.current),
  .index.many .row .icon {
    display: none;
  }
  .verso .pagination {
    display: flex;
    font-size: clamp(12px, 3.67cqw, 18px);
    gap: 2.4cqw;
    margin-block: 1.4cqw 0;
    color: var(--rule);
  }
  .verso .pagination .turn {
    width: clamp(28px, 7.88cqw, 39px);
    min-height: clamp(28px, 7.88cqw, 39px);
  }
  .verso .pagination .chapter-name {
    display: inline;
  }
  .index .turn {
    display: grid;
  }
  .index .turn .icon {
    width: 6cqw;
    height: 6cqw;
  }
  .index.many .entry {
    font-size: clamp(13px, 4.5cqw, 23px);
  }
  .index.many .name {
    white-space: normal;
    text-wrap: balance;
  }
  .index .row {
    height: 19cqw;
    gap: 3.1cqw;
    padding: 2cqw 3cqw;
  }
  .entry {
    font-size: max(17px, 4.9cqw);
  }
  .entry small {
    font-size: max(12px, 3.4cqw);
  }
  .seal {
    width: 10cqw;
    height: 10cqw;
    font-size: 5cqw;
  }
  .index .icon {
    width: 5cqw;
    height: 5cqw;
  }
  .recto {
    height: 68%;
    padding-bottom: 6cqw;
  }
  .preview {
    width: 107%;
    height: 65%;
  }
  .arriving .page {
    animation: none;
  }
  h2 {
    font-size: 8cqw;
  }
  .caption .pre {
    font-size: 3.3cqw;
  }
  #enter {
    font-size: max(15px, 4.25cqw);
    margin-top: 3cqw;
  }
}
@media (orientation: landscape) and (max-height: 620px) {
  .tools.left {
    top: 5px;
    left: 5px;
  }
  .back {
    font-size: 14px;
    min-height: 38px;
  }
  .volume {
    margin-top: 43px;
    width: min(94vw, calc((100dvh - 64px) * 1.57));
  }
  .tally {
    font-size: 12px;
  }
  .index .icon {
    width: 15px;
    height: 15px;
  }
  .index .row {
    gap: 1.4cqw;
    padding-block: 1.1cqw;
  }
  .index.many {
    overflow-y: auto;
    min-height: 0;
  }
  .pagination {
    font-size: 12px;
    margin: 0;
  }
  .pagination .turn {
    min-height: 30px;
    width: 30px;
  }
  .verso:has(.pagination) .folio {
    display: none;
  }
  .seal {
    font-size: 12px;
    width: 24px;
    height: 24px;
  }
  .entry {
    font-size: 15px;
  }
  .entry small {
    font-size: 12px;
  }
  .caption .pre {
    font-size: 10px;
  }
  #enter {
    margin-top: 1cqw;
    width: 12em;
    font-size: 13px;
  }
  .folio {
    font-size: 10px;
  }
}
@container (max-width: 654px) {
  .pagination .chapter-name {
    display: none;
  }
  .pagination {
    gap: 2.6cqw;
  }
  .entry {
    font-size: clamp(13px, 2.811cqw, 16px);
  }
  .index .row > .icon {
    display: none;
  }
}
@media (orientation: landscape) and (max-height: 490px) {
  header {
    padding: 0.813cqw 0 1.31cqw;
  }
  .sigil {
    display: none;
  }
  .verso {
    padding: 2.713cqw 4.45cqw 2.3cqw;
  }
  .tally {
    margin-top: 0.337cqw;
  }
  .index.many .row {
    padding: 0.941cqw 1.119cqw;
    gap: 1.244cqw;
  }
  .index.many .entry {
    font-size: clamp(13px, 2.65cqw, 15px);
  }
  .index.many .entry small {
    font-size: 11px;
    margin-top: 0.08em;
  }
  .index.many .seal {
    width: 4.322cqw;
    height: 4.322cqw;
  }
  .pagination {
    margin: auto 0 0;
  }
  .pagination .turn {
    min-height: 28px;
    width: 28px;
  }
}
@media (orientation: landscape) and (max-height: 355px) {
  .tally,
  .index.many .row:not(.current) small {
    display: none;
  }
  .name {
    white-space: normal;
  }
  .index.many .row {
    padding-block: 1.119cqw;
  }
}
@media (min-aspect-ratio: 1.001/1) {
  .full header {
    padding-block: 1.21cqw 1.36cqw;
  }
  .full .sigil {
    width: 6.03cqw;
    margin-bottom: 0.35cqw;
  }
  .full .index .row {
    padding-block: 0.72cqw;
  }
  .full .pagination {
    margin-block: 0.876cqw;
  }
  .full .index {
    min-height: 0;
    overflow-y: auto;
  }
}
@media (orientation: landscape) and (max-height: 725px),
  (orientation: landscape) and (max-width: 969px) {
  .full .sigil,
  .full .folio {
    display: none;
  }
  .full .pagination {
    margin-block: auto 0;
  }
  .full .entry {
    font-size: clamp(13px, 2.138cqw, 18px);
  }
  .full .index .row {
    padding-block: 0.71cqw;
  }
}
@media (orientation: landscape) and (max-height: 405px) {
  .full .index .row:not(.current) small {
    display: none;
  }
}
.caption .grade {
  max-width: 100%;
  white-space: nowrap;
  column-gap: 0.71em;
  cursor: pointer;
  padding: 0.1em 0;
}
.grade :deep(.rank)::before {
  content: '';
  transform: rotate(45deg);
  background: currentColor;
  width: 0.33em;
  height: 0.33em;
  position: relative;
  top: calc((0.33em - var(--band)) / 2);
}
.grade :deep(.rank) {
  gap: 0.68em;
}
.grade::before,
.grade::after {
  width: 1.86em;
}
.grade:hover {
  color: #452710;
}
.expedition .grade :deep(.degree) {
  color: #7e3619;
}
.expedition .marker {
  background: linear-gradient(90deg, #452a14, #bf802e 23%, #dbac54 52%, #90531b 91%, #57341b);
  color: #fff8dc;
}
.voyage .marker {
  background: linear-gradient(90deg, #0d4a50, #1f8085 14%, #7cc7be 17%, #2c8d90 20%, #1c7378 74%, #7cc7be 86%, #0f5359);
  color: #fdf6dd;
}
.beyond .marker {
  background: linear-gradient(90deg, #3c1230, #a4456f 21%, #f2b48c 50%, #a4456f 82%, #42163a);
  color: #fff3df;
}
.uncharted .marker {
  background: linear-gradient(90deg, #161638, #6b74b0 23%, #afe6f2 48%, #b789b6 82%, #392d54);
  color: #fff;
}
@media (min-aspect-ratio: 1.001/1) {
  .expedition .verso {
    background:
      linear-gradient(93deg, #27192776, transparent 6% 81%, #110d217a),
      radial-gradient(ellipse at 80% 30%, #31476a 1%, #1e3651 55%, #102439);
    color: #ffedc1;
    --ink: #ffedc1;
  }
  .expedition .verso::before {
    border-color: #c69d62a6;
    outline-color: #a6886296;
  }
  .expedition .index .row {
    color: #ffefcf;
    border-color: #ccae7363;
  }
  .expedition .index .row.current {
    background: linear-gradient(94deg, #8562362c, #b17f3f69 51%, #c895541e);
    border-color: #fac575;
  }
  .expedition .row:hover {
    background-color: #f5db8714;
  }
  .expedition .row:focus-visible {
    outline-color: #d6b27a;
  }
  .expedition .seal {
    box-shadow:
      inset 0 0 0 2px #192845,
      inset 0 0 0 3px #edc480;
    color: #f8dd9b;
    background: #162237;
  }
  .expedition .current .seal {
    background: #f5ce7e;
    color: #291a21;
  }
  .expedition .rank-name,
  .expedition .sigil,
  .expedition .entry small,
  .expedition .pagination,
  .expedition .verso .icon,
  .expedition .turn,
  .expedition .folio,
  .expedition .tally {
    color: #efd395;
  }
  .expedition .pagination .turn {
    border-color: #ba8e52;
  }
  .expedition .pagination .turn:last-child {
    border-color: transparent;
    color: #ffeccb;
  }
  .expedition .preview :deep(.charted) {
    color: #744227;
  }
}

@media (min-aspect-ratio: 1.001/1) {
  .voyage .verso {
    background:
      linear-gradient(90deg, #2c6b6b2b 0%, transparent 9% 64%, #23636412 81%, #1a58592e 94%, #10484a6b 100%),
      radial-gradient(ellipse at 40% 28%, #f6fbf0, #d3e8dc 60%, #9cc6bb);
    --ink: #123f45;
    color: var(--ink);
  }
  .voyage .verso::before {
    border-color: #2f7d7c77;
    outline-color: #2f7d7c4d;
  }
  .voyage .index .row {
    color: #14444a;
    border-color: #3a85836b;
  }
  .voyage .index .row.current {
    background: linear-gradient(90deg, #fffdf066, #1d74753d 45%, #fffdf059);
    border-color: #1f7173;
  }
  .voyage .index .row:hover {
    background-color: #1c74741f;
  }
  .voyage .index .row:focus-visible {
    outline-color: #1c5f63;
  }
  .voyage .seal {
    background: #17606a;
    color: #f7efcf;
    box-shadow:
      inset 0 0 0 2px #0f454d,
      inset 0 0 0 3px #a9dccf;
  }
  .voyage .current .seal {
    background: #b8462f;
    box-shadow:
      inset 0 0 0 2px #8c2f1f,
      inset 0 0 0 3px #ffdcae;
  }
  .voyage .sigil,
  .voyage .tally,
  .voyage .entry small,
  .voyage .rank-name,
  .voyage .verso .folio,
  .voyage .verso .pagination,
  .voyage .verso .turn {
    color: #1d5a5e;
  }
  .voyage .pagination .turn {
    border-color: #2f7d7c80;
  }
  .voyage .pagination .turn:last-child {
    border-color: transparent;
    color: #ffeccb;
  }
}
@media (min-aspect-ratio: 1.001/1) {
  .beyond .verso {
    background:
      linear-gradient(93deg, #12051f8a, transparent 7% 86%, #0c0518c4),
      radial-gradient(ellipse at 56% 26%, #6b3a63 0%, #432455 38%, #1c1236 92%);
  }
  .beyond .current .seal {
    background: #ffc9a3;
  }
  .beyond .index .row.current {
    background: linear-gradient(94deg, #a2456b2c, #e08a7a63 51%, #ffb58c1e);
    border-color: #ffbf9a;
  }
}
@media (min-aspect-ratio: 1.001/1) {
  .uncharted .verso {
    background:
      linear-gradient(93deg, #00071870, transparent 7% 86%, #091223cc),
      radial-gradient(ellipse at 58% 33%, #25435a 0%, #113e40 41%, #0f1932 95%);
  }
  .uncharted .current .seal {
    background: #b2ece3;
  }
  .uncharted .sigil {
    color: #ddf9f3;
    width: 9cqw;
  }
  .expedition .index-pin.medallion:not(.earned) {
    opacity: 0.74;
    filter: grayscale(1) sepia(0.4) brightness(0.86);
  }
  .uncharted .entry {
    font-size: clamp(16px, 1.95cqw, 26px);
  }
  .uncharted .index-pin.medallion {
    width: 7.6cqw;
    margin-block: -0.9cqw;
  }
  .uncharted .row {
    padding-block: 1.09cqw;
  }
}
@container (max-width: 930px) {
  .status {
    gap: 0.32em;
  }
  .rank-name {
    font-size: 11.5px;
  }
}
@container (max-width: 800px) {
  .rank-name {
    display: none;
  }
  .index-pin.medallion {
    width: 4.67cqw;
  }
}
@container (max-width: 930px) {
  .grade::before,
  .grade::after {
    display: none;
  }
  .caption .grade {
    font-size: clamp(11px, 1.8cqw, 15px);
    gap: 0.5em;
  }
}
@container (max-width: 738px) {
  .index-pin.medallion {
    width: 4.41cqw;
  }
  .uncharted .entry {
    font-size: clamp(13px, 2.36cqw, 16px);
  }
}
@container (max-width: 550px) {
  .index-pin.medallion {
    display: none;
  }
  .caption .grade {
    font-size: 11px;
    gap: 0.5em;
  }
}
@media (max-aspect-ratio: 1/1) {
  .grade :deep(.rank) {
    gap: 0.5em;
  }
  .expedition .verso .pagination {
    font-size: clamp(11px, 3.61cqw, 18px);
    text-align: center;
    text-wrap: balance;
  }
  .caption .grade {
    font-size: clamp(12px, 3.7cqw, 19px);
    margin-bottom: 0.61em;
  }
  .case-link span {
    display: none;
  }
  .case-link {
    border: 1px solid #f0dcb066;
    background: var(--night);
    justify-content: center;
    width: 40px;
    padding: 0;
    border-radius: 50%;
    font-size: 18px;
  }
}
@media (max-width: 372px) and (orientation: portrait) {
  .tools.left .back span {
    display: none;
  }
  .tools.left .back {
    min-width: 39px;
  }
}
@media (orientation: landscape) and (max-height: 465px) {
  .case-link {
    font-size: 14px;
  }
  .caption .grade {
    font-size: 11px;
  }
  .grade :deep(.rank-mask) {
    --size: 2.1em;
  }
  .uncharted .sigil {
    display: none;
  }
  .uncharted .pagination {
    margin-top: auto;
  }
}
@media (orientation: landscape) and (max-height: 365px) {
  .grade :deep(.rank-scale) {
    display: none;
  }
  .caption .grade {
    font-size: 11px;
  }
}
</style>
