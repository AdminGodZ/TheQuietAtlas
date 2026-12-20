import { clamp } from '../../world/motion.ts'
import layout from './layout.json' with { type: 'json' }
import { exchange, original, trace, tracks } from './rules.ts'

const { stage, reader } = layout
export const ease = (x: number) => {
  const f = clamp(x, 0, 1)
  return f * f * (3 - 2 * f)
}
export const slot = (i: number) => (i - (tracks - 1) * 0.5) * reader.step
export const sceneX = (i: number) => (i - tracks * 0.5) * stage.spacing
export const sceneY = (lane: number) => lane * stage.lift + stage.bottom
export type Swap = { from: number; to: number; order: string; cursor?: number }
export const changeTime = 0.602

// Two parallel carriages lift clear of the retained row before they cross.
// Each piece takes the same eased path in reverse to seat in its new slot.
export function placement(turn: Swap | undefined, u: number, i: number, marked = -1) {
  const chosen = turn?.from === i,
    other = turn?.to === i
  if (!turn || (!chosen && !other)) return { x: slot(i), z: reader.park + (i === marked ? 0.127 : 0) }
  if (chosen && turn.cursor !== undefined) {
    const snap = ease(u / 0.26)
    return {
      x: slot(turn.cursor + (turn.to - turn.cursor) * snap),
      z: reader.park + 0.489 * ease((1 - u) / 0.26),
    }
  }
  const f = ease(u / 0.26)
  const g = ease((1 - u) / 0.26)
  const out = chosen ? 0.489 : 0.248
  const distance = (chosen ? 0.127 : 0) * (1 - f) + out * f * g
  const target = chosen ? turn.to : turn.from
  return {
    x: slot(i) + (slot(target) - slot(i)) * ease((u - 0.265) / 0.47),
    z: reader.park + distance,
  }
}

export class Reader {
  order = original
  selected = -1
  private carried: { index: number; cursor: number } | undefined
  private queue: Swap[] = []
  private time = 0
  get moving() {
    return this.queue.length > 0
  }
  get faces() {
    return this.queue[0]?.order ?? this.order
  }
  reset(order: string = original) {
    this.order = order
    this.carried = undefined
    this.selected = -1
    this.settle()
  }
  settle() {
    this.queue.length = 0
    this.time = 0
  }
  get destination() {
    return this.carried ? Math.round(this.carried.cursor) : -1
  }
  carry(index: number, dx: number) {
    if (this.moving) return
    this.selected = index
    this.carried = { index, cursor: clamp(index - dx / reader.step, 0, tracks - 1) }
  }
  drop(still: boolean) {
    if (!this.carried) return false
    const { index, cursor } = this.carried
    this.carried = undefined
    return this.exchange(index, Math.round(cursor), still, cursor)
  }
  exchange(i: number, j: number, still = false, cursor?: number) {
    this.selected = -1
    const next = exchange(this.order, i, j)
    if (next === this.order && cursor === undefined) return false
    const changed = next !== this.order
    if (!still) this.queue.push({ from: i, to: j, order: this.order, cursor })
    this.order = next
    return changed
  }
  select(i: number, still = false) {
    if (!(Number.isInteger(i) && i >= 0 && i < tracks)) return false
    if (this.selected < 0) {
      this.selected = i
      return false
    }
    return this.exchange(this.selected, i, still)
  }
  rewind(still = false) {
    this.carried = undefined
    this.selected = -1
    for (let j = 0; j < tracks; j++)
      if (this.order[j] !== original[j])
        this.exchange(j, this.order.indexOf(original[j]!, j + 1), still)
  }
  advance(dt: number) {
    if (!this.moving) return
    this.time += dt
    while (this.time >= changeTime && this.queue.length) {
      this.time -= changeTime
      this.queue.shift()
    }
    if (!this.moving) this.time = 0
  }
  at(i: number) {
    if (this.carried?.index === i) return { x: slot(this.carried.cursor), z: reader.park + 0.489 }
    return placement(this.queue[0], this.time / changeTime, i, this.selected)
  }
}

export const interval = 0.529
const prelude = 1.069
export type Show = ReturnType<typeof trace>

// A joint of the travelling rod rides at each fixed pitch. When a route
// runs into scenery the safety catch reverses the trolley on that segment.
export function flight(route: Show, beat: number) {
  const bound = route.stop < 0 ? tracks : route.stop + 0.35
  const t = clamp(beat, 0, bound)
  const i = Math.min(Math.floor(t), route.heights.length - 2)
  const amount = ease(t - i)
  return {
    x: sceneX(i + amount),
    y: sceneY(route.heights[i]! + (route.heights[i + 1]! - route.heights[i]!) * amount),
  }
}

export class ShowClock {
  route: Show | undefined
  time = 0
  playing = false
  completed = false
  private mark = -1
  get end() {
    return this.route && this.route.stop >= 0 ? this.route.stop + 0.35 : tracks
  }
  get elapsed() {
    return (this.time - prelude) / interval
  }
  get after() {
    return this.time - prelude - this.end * interval
  }
  get beat() {
    if (!this.route) return 0
    if (this.after > 0.974 && !this.route.complete)
      return this.end * (1 - ease((this.after - 0.974) / 1.548))
    return clamp(this.elapsed, 0, this.end)
  }
  get trail() {
    return this.route ? clamp(this.elapsed, 0, this.end) : 0
  }
  get bow() {
    return this.route?.complete ? ease(this.after / 1.27) : 0
  }
  get blocked() {
    return !!this.route && !this.route.home && this.after >= 0
  }
  reset() {
    this.route = undefined
    this.time = 0
    this.mark = -1
    this.playing = this.completed = false
  }
  begin(order: string, still = false, lead = 0) {
    this.reset()
    this.route = trace(order)
    this.time = -lead
    this.playing = true
    if (still) this.finish()
  }
  finish() {
    if (!this.route) return
    this.time = prelude + this.end * interval + (this.route.complete ? 4.69 : 0.832)
    this.playing = false
    this.completed = this.route.complete
  }
  lit(i: number) {
    return (
      !!this.route &&
      (this.route.lights & (1 << i)) !== 0 &&
      this.trail + 0.019 >= stage.wreaths[i]![0]!
    )
  }
  get position() {
    return this.route ? flight(this.route, this.beat) : { x: sceneX(0), y: sceneY(stage.rest) }
  }
  tick(dt: number, signal: (who: 'step' | 'catch' | 'ring' | 'finale', i: number) => void) {
    if (!this.playing || !this.route) return
    const before = this.after
    this.time += dt
    const reached = Math.floor(this.trail + 0.02)
    if (reached > this.mark && this.elapsed >= 0) {
      this.mark = reached
      const i = stage.wreaths.findIndex(([index], k) => index === reached && this.lit(k))
      if (i !== -1) signal('ring', i)
      else if (reached < tracks) signal('step', reached)
    }
    if (before < 0 && this.after >= 0) signal(this.route.complete ? 'finale' : 'catch', 0)
    if (this.after > (this.route.complete ? 3.86 : 2.526)) {
      this.completed = this.route.complete
      this.playing = false
    }
  }
}
