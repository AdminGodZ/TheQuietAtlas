import {
  Physics,
  engine,
  position,
  rotation,
  turn as rotate,
  vec,
  box,
  cylinder,
  zAxis,
  xAxis,
  type Position,
} from '../../physics/world.ts'
import { step, clamp } from '../../world/motion.ts'
import { aligned, backToStart, levers, pack, rail, start, turn, unpack } from './rules.ts'
import site from './layout.json' with { type: 'json' }

const { slope, trackZ, radius, stopX, end, gong } = site.mill
const rim = gong as Position
const pitch = -Math.atan(slope),
  hyp = Math.hypot(1, slope)
const axis = rotate(zAxis, pitch)
const height = rail(stopX) + (radius + 0.006) * hyp
const rest = () => vec(stopX, height, trackZ)
const gateTravel = 0.582

// The marble is retained while any section of the track can still move.
// Once locked, adjacent running surfaces use one contact plane. This avoids
// a false edge impulse at each hairline expansion joint between sections.
function chime() {
  const physics = new Physics()
  const length = 4.383 + end
  const x = end - length / 2
  physics.solid(
    'track',
    box(length * hyp, 0.12, 0.357).setFriction(0.564),
    [x - (0.06 * slope) / hyp, rail(x) - 0.06 / hyp, trackZ],
    axis,
  )
  for (const x of [-4.353, end])
    physics.solid('stop', box(0.083, 0.456, 0.427), [x, rail(x) + 0.068, trackZ])
  const bell = physics.body('bell', rim, undefined, 0, 0.693, false)
  physics.shape(
    'gong',
    bell,
    cylinder(0.414, 0.172).setMass(5.751).setRestitution(0.764),
    [0, -0.651, 0],
    rotate(xAxis, Math.PI / 2),
  )
  physics.hinge(bell, zAxis, [-0.094, 0.747])
  const ball = physics.body('pearl', rest().toArray(), undefined, 0.014, 0.019, false)
  ball.setEnabledTranslations(true, true, false, true)
  ball.setEnabledRotations(false, false, true, true)
  physics.shape(
    'pearl',
    ball,
    engine.ColliderDesc.ball(radius).setMass(2.892).setRestitution(0.188).setFriction(0.416),
  )
  let contact = false
  physics.onImpact = ({ a, b, speed }) => {
    if ([a, b].includes('gong') && [a, b].includes('pearl') && speed > 0.04) contact = true
  }
  return {
    physics,
    ball,
    bell,
    get contact() {
      return contact
    },
    reset() {
      contact = false
      for (const b of [bell, ball]) {
        b.setTranslation(b === bell ? vec(...rim) : rest(), true)
        b.setRotation(rotate(zAxis, 0), true)
        b.setLinvel(vec(), true)
        b.setAngvel(vec(), true)
      }
    },
    get angle() {
      const r = rotation(bell)
      return 2 * Math.atan2(r.z, r.w)
    },
  }
}

type Action = { key: number; from: number[]; to: number[]; elapsed: number; span: number }
export type Cue = 'water' | 'lever' | 'lock' | 'return' | 'chime' | 'blocked'
export class Apparatus {
  readonly chime = chime()
  volumes = start.slice()
  shown = start.slice()
  gate = 0
  impact = 0
  latched = false
  completed = false
  private plan: number[] = []
  private active?: Action
  private motor = 0
  rotor = 0
  private save: (state: string, done: boolean) => void
  private play: (kind: Cue, amount: number) => void
  constructor(
    save: (state: string, done: boolean) => void = () => {},
    play: (kind: Cue, amount: number) => void = () => {},
  ) {
    this.save = save
    this.play = play
  }
  get position() {
    return position(this.chime.ball)
  }
  get spinning() {
    return this.active?.key ?? -1
  }
  get busy() {
    return !!this.active || !!this.plan.length || this.latched
  }
  get pressure() {
    return this.motor
  }
  get retreat() {
    return this.plan.length > 0
  }
  open(state: string) {
    this.active = undefined
    this.plan = []
    this.gate = this.impact = this.motor = this.rotor = 0
    this.completed = false
    this.chime.reset()
    this.volumes = unpack(state)
    this.shown = this.volumes.slice()
    this.latched = aligned(this.volumes)
  }
  private pump(key: number, reset = false) {
    const pair = levers[key]
    if (!pair) return
    const from = this.volumes.slice(),
      to = turn(from, key)
    const amount = from[pair.from]! - to[pair.from]!
    if (!amount) {
      this.play('blocked', key)
      return
    }
    const span = (0.27 + amount * 0.144) * (reset ? 0.461 : 1)
    this.active = { key, from, to, elapsed: 0, span }
    this.volumes = to
    this.save(pack(to), false)
    this.play('water', span)
  }
  push(key: number) {
    if (this.busy) return
    this.play('lever', key)
    this.pump(key)
  }
  rewind() {
    if (this.latched) return
    const path = backToStart(this.volumes)
    if (path.length) {
      this.plan = path
      this.play('return', 0)
    }
  }
  private lock() {
    this.latched = true
    this.play('lock', 1)
  }
  tick() {
    if (this.completed) {
      this.chime.physics.advance()
      return
    }
    if (this.latched) {
      if (this.gate < gateTravel) {
        this.gate = Math.min(gateTravel, this.gate + 1.441 * step)
        return
      }
      this.chime.physics.advance()
      if (this.chime.contact) {
        if (!this.impact) this.play('chime', 1)
        this.impact += step
        if (this.impact > 3.467) this.award()
      }
      return
    }
    if (!this.active && this.plan.length) this.pump(this.plan.shift()!, true)
    const f = this.active
    if (!f) return
    f.elapsed += step
    const a = clamp(f.elapsed / f.span, 0, 1)
    // Continuous pump displacement, with a short acceleration and coast.
    const t = a < 0.16 ? (a * a) / 0.32 : a > 0.84 ? 0.84 - (1 - a) ** 2 / 0.32 : a - 0.08
    this.motor = Math.min(1, a / 0.16, (1 - a) / 0.16)
    this.rotor += this.motor * step * (f.key % 2 ? 1 : -1) * 6.1
    this.shown = f.from.map((v, i) => v + (f.to[i]! - v) * (t / 0.84))
    if (a >= 1) {
      this.shown = f.to.slice()
      this.active = undefined
      if (aligned(this.volumes)) this.lock()
      else if (!this.plan.length) this.play('lever', f.key)
    }
  }
  private award() {
    if (!this.completed) {
      this.completed = true
      this.save(pack(this.volumes, true), true)
    }
  }
  settle() {
    if (this.completed) return
    if (this.plan.length) {
      this.plan = []
      this.volumes = start.slice()
      this.save('', false)
    }
    this.active = undefined
    this.motor = 0
    this.shown = this.volumes.slice()
    if (aligned(this.volumes)) {
      this.latched = true
      this.impact = 4
      this.gate = gateTravel
      this.chime.ball.setTranslation(
        vec(
          gong[0]! - 0.414 - radius - 0.01,
          rail(gong[0]! - 0.414 - radius - 0.01) + (radius + 0.005) * hyp,
          trackZ,
        ),
        true,
      )
      this.award()
    }
  }
  dispose() {
    this.chime.physics.dispose()
  }
}
