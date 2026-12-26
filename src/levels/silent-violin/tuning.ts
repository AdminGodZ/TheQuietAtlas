import { hz } from '../../world/isles/sound'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import type { Plate } from './plate'
import { clamp, smooth } from './ease'
import { scale } from './melody'
import { footing, meets, note, notes, places, type Air } from './rules'

type Way = 1 | -1
// How long the belly takes to throw off a note that does not hold.
const refusal = 2.1
const listening = 3.2

// The big claw, the wheel and the pegs all do the same: they pull the violin
// towards the note above or below. While they are held, that note is only a
// ghost. The loose sand goes over to it, and one can see where both figures meet.
export function tuning(
  v: Visit,
  plate: Plate,
  play: Song['play'],
  course: { state: () => Air; settled: () => boolean; tune: (way: Way) => void },
) {
  let hand = 0 // where the lever is held, from -1 to 1
  let lift = 0 // where it has got to
  let level = 0 // how much of the other note there is
  let tried = 0 // which note that is
  let quiet = '' // the pair of notes whose meetings are marked as calm
  let refused = 0,
    against: Way = 1
  let patience = 0 // seconds for which a listener without a hand goes on
  let hummed = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const there = (n: number) => n >= 0 && n < notes
  function hush(from: number, to: number) {
    const pair = from + ' ' + to
    if (pair === quiet) return
    quiet = pair
    plate.hush(
      places.filter((p, i) => {
        const other = meets(i)
        return (p.note === from && other === to) || (p.note === to && other === from)
      }),
    )
  }
  // Without motion there is no clock to end things. Pictures change by timer.
  function later(seconds: number, act: () => void) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      act()
      v.world.invalidate(true)
    }, seconds * 1000)
  }
  function clear() {
    clearTimeout(timer)
    hand = lift = level = refused = patience = hummed = 0
  }
  function hum(way: number) {
    const n = note(course.state()) + Math.sign(way)
    if (there(n)) play('overtone', hz(scale[n]!))
    hummed = 1.9
  }
  function hold(at: number) {
    const before = Math.abs(hand) > 0.3 ? Math.sign(hand) : 0
    hand = clamp(at, -1, 1)
    refused = 0
    if (Math.abs(hand) > 0.3 && Math.sign(hand) !== before) hum(hand)
  }
  function refuse(way: Way) {
    const n = note(course.state())
    against = way
    refused = refusal
    if (there(n + way)) {
      if (level < 0.03) tried = n + way
      play('overtone', hz(scale[n + way]!))
    } else play('wood')
    if (v.world.still) {
      later(1.4, () => (refused = 0))
      play('snap', hz(scale[n]!))
    }
  }
  return {
    clear,
    hold,
    // The hand is gone. The lever falls back to the middle by itself.
    drop() {
      hand = 0
      patience = 0
    },
    listen(way: Way) {
      hold(0.8 * way)
      patience = listening
      if (v.world.still)
        later(listening, () => {
          hand = 0
        })
    },
    commit(way: Way) {
      hand = 0
      patience = 0
      if (footing(course.state(), way) < 0) refuse(way)
      else course.tune(way)
    },
    settle() {
      const shy = refused > 0
      const way = shy ? against : Math.sign(hand)
      const n = note(course.state()) + way
      lift = shy ? 0.45 * against : hand
      level = way && there(n) ? (shy ? 1 : 0.55) : 0
      if (level) tried = n
    },
    tick(dt: number) {
      const here = note(course.state())
      if (patience > 0 && (patience -= dt) <= 0) hand = 0
      if (hand && (hummed -= dt) <= 0 && Math.abs(hand) > 0.3) hum(hand)
      // The claw gives way less when the belly pushes back.
      const free = !hand || footing(course.state(), hand > 0 ? 1 : -1) >= 0
      let goal = hand * (free ? 1 : 0.5)
      let want = Math.abs(hand) > 0.12 && course.settled() ? here + Math.sign(hand) : -1
      let aim = there(want) ? 0.55 * smooth(Math.abs(hand), 0.12, 0.62) : 0
      let speed = aim > level ? 1.6 : 2.4
      if (refused > 0) {
        const before = refusal - refused,
          t = before + dt
        refused = Math.max(0, refused - dt)
        if (before < 1.1 && t >= 1.1 && there(here + against)) play('snap', hz(scale[here + against]!))
        goal = against * 0.5 * (1 - smooth(t, 1.05, 1.35))
        want = here + against
        aim = there(want) && t < 1.1 ? 1 : 0
        speed = aim ? 2.2 : 1.35
      }
      lift += (goal - lift) * (1 - Math.exp(-11 * dt))
      if (Math.abs(lift) < 0.001) lift = 0
      // One ghost has to leave before the next one comes.
      if (want !== tried && there(want)) {
        if (level > 0.02) aim = 0
        else tried = want
      }
      level = level < aim ? Math.min(aim, level + speed * dt) : Math.max(aim, level - speed * dt)
    },
    // For the drawing: the note it leans to, how much of it shows, and how the
    // crab gets on with it.
    look() {
      const s = course.state(),
        here = note(s)
      const free = !hand || footing(s, hand > 0 ? 1 : -1) >= 0
      const t = refusal - refused
      const shy = refused > 0
      if (level > 0 && tried !== here) hush(here, tried)
      return {
        tried: there(tried) && level > 0 ? tried : -1,
        level,
        lift,
        strain: shy
          ? 1 - smooth(t, 1.05, 1.3)
          : free
            ? 0.12 * Math.abs(hand)
            : smooth(Math.abs(hand), 0.15, 0.7),
        scrabble: shy
          ? v.world.still
            ? 0.8
            : smooth(t, 0.2, 0.55) * (1 - smooth(t, 1.35, 1.95)) * (there(here + against) ? 1 : 0.35)
          : 0,
        shaken: shy && !v.world.still ? Math.sin((t / refusal) * Math.PI) : 0,
        // While something is held the wheel and the pegs go along.
        turned: hand,
      }
    },
    get busy() {
      return hand !== 0 || level > 0 || refused > 0 || lift !== 0
    },
  }
}
