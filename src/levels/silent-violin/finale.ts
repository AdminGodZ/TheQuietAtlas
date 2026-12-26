import * as T from 'three'
import { picture } from '../../world/detail'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import { rosinDust } from './dust'
import { clamp, smooth } from './ease'
import { tailgut } from './gut'
import type { Instrument } from './instrument'
import * as m from './melody'
import type { Plate } from './plate'
import { concert, light } from './tour'

export interface Ending {
  dusk: (k: number) => void
}
type Sound = Parameters<Song['play']>
const { sin, cos, exp, PI, max, abs } = Math
const during = ([a, b]: readonly [number, number], t: number) => smooth(t, a, b)
const upright = new T.Quaternion().setFromEuler(new T.Euler(0, 0, PI / 2)),
  across = new T.Quaternion(),
  facedown = new T.Quaternion().setFromEuler(new T.Euler(PI, 0.4, 0))
// How long the sand takes from one figure to the next. It has arrived when the
// beat comes.
const run = 0.98,
  early = 0.86

// Everything goes back to its place. The three lost things, the tailpiece, the
// strings one after the other, and then the violin plays all it had in it.
export function finale(
  v: Visit,
  violin: T.Group,
  plate: Plate,
  wood: Instrument,
  play: Song['play'],
  dusk: Ending['dusk'],
) {
  const { parts, mooring, strings, lagoon, gut } = wood
  const loop = tailgut(violin, mooring.quay, meshOf(gut).material as T.Material)
  const size = 1.3
  const stands = new T.Vector3(0, plate.floor(0.8, 0) + 0.015, 0)
  // Where the strings pass the crown of the bridge, and the way up from the nut.
  const over = [-0.6, -0.2, 0.2, 0.6].map(
    (x) => new T.Vector3(x * size, stands.y + (abs(x) > 0.4 ? 1.242 : 1.39) * size + 0.04, 0),
  )
  const knot = over.map(() => new T.Vector3())
  const string = (x: number, z: number) => 2.25 + (over[1]!.y - 0.09 * x * x - 2.25) * ((z + 18.1) / 18.1)

  const at = new T.Vector3(),
    turn = new T.Quaternion(),
    scale = new T.Vector3(),
    goal = new T.Vector3()
  // Carries one of the three from the crab to where it belongs.
  function fly(i: number, u: number, to: T.Vector3, face: T.Quaternion, large: number, high: number) {
    const g = parts.loose(i)
    parts.grip(i, at, turn, scale)
    g.position.lerpVectors(at, to, u)
    g.position.y += high * sin(PI * u)
    g.quaternion.slerpQuaternions(turn, face, smooth(u, 0.1, 0.85))
    g.scale.copy(scale).lerp(goal.setScalar(large), smooth(u, 0, 0.7))
    return g
  }
  const hole = new T.Vector3(2.03, 3.7, -0.15),
    below = new T.Vector3(2.03, 0.98, -0.15),
    inside = new T.Vector3(1.86, 0.98, 0.05)
  // The cake of rosin runs up and down the strings, a little further across
  // each time.
  function glide(t: number, out: T.Vector3) {
    const s = clamp((t - m.rosin[0] - 0.45) / (m.rosin[1] - m.rosin[0] - 0.95))
    const x = 0.7 * smooth(s) * 2 - 0.7,
      z = -4.4 - 2.9 * cos(s * 3 * PI)
    return out.set(x, string(x, z) + 0.27, z)
  }
  const dust = rosinDust(violin, glide, m.rosin[0] + 0.45, m.rosin[1] - 0.5)

  // What can be heard besides the music.
  const noises: [number, ...Sound][] = [
    [m.bridge[1] - 0.12, 'wood'],
    [m.post[1] - 0.1, 'wood'],
    [m.raft[0], 'splash'],
    [m.raft[1] - 0.1, 'wood'],
    ...m.drawn.map((t): [number, ...Sound] => [t, 'gear']),
    [m.rosin[0] + 0.3, 'cloth'],
    ...m.figures.map(({ at }): [number, ...Sound] => [at - 0.5, 'sand', 0.6]),
  ]
  const ringing = [0, 1, 2, 3].map((i) =>
    m.music.filter(([voice, pitch]) => voice === 'solo' && m.on(pitch) === i),
  )
  const beats = [0, 0, 0, 0],
    tight = [0, 0, 0, 0],
    wound = [0, 0, 0, 0]
  let last = -1,
    changed = false
  // The camera has a few places from which it watches. Whoever takes hold of it
  // meanwhile keeps it until the end.
  let shot = -1
  const seen = new T.Vector3()
  function shoot(i: number) {
    shot = i
    v.world.inspect(concert(i))
  }
  const film = {
    from: 0,
    to: 0,
    u: 1,
    span: run,
    aside: 0,
    speed: 0,
    lift: 0,
    home: 0,
    wound,
    busy: false,
  }
  return {
    begin() {
      if (v.world.still) v.world.inspect(undefined)
      else shoot(0)
    },
    reset() {
      last = shot = -1
      loop.mesh.visible = false
      gut.visible = true
      dust.draw(-1, 1)
      if (changed) {
        changed = false
        dusk(0)
        v.world.setLight?.(light)
      }
    },
    draw() {
      const t = v.celebration
      if (!v.ending || t <= 0) return undefined
      if (!v.world.still)
        for (const [when, ...sound] of noises) if (when > last && when <= t && t - when < 0.4) play(...sound)
      if (!v.world.still && shot >= 0) {
        const next = m.shots.filter((when) => when <= t).length - 1
        if (next > shot && v.world.camera.distanceTo(seen) < 0.02) shoot(next)
        if (t < m.shots[shot]! + 1.8) seen.copy(v.world.camera)
      }
      last = t

      const b = during(m.bridge, t)
      fly(0, b, stands, across, size, 1.5)
      const p = during([m.post[0], m.post[0] + 1], t),
        sunk = smooth(t, m.post[0] + 0.95, m.post[1]),
        shift = smooth(t, m.post[1] - 0.25, m.post[1] + 0.1)
      const post = fly(1, p, hole, upright, size, 0.6)
      if (sunk) post.position.lerpVectors(hole, below, sunk ** 1.4).lerp(inside, shift)
      lagoon.awake.value = smooth(t, m.post[1] - 0.2, m.post[1] + 1.3)

      const r = t - m.rosin[0]
      const away = smooth(r, 0, 0.55),
        back = smooth(t, m.rosin[1] - 0.6, m.rosin[1])
      const cake = fly(2, away, glide(t, goal).clone(), facedown, 1, 0.4)
      if (back) {
        const { position, quaternion, large } = parts.rest(2)
        cake.position.lerp(position, back)
        cake.position.y += 0.7 * sin(PI * back)
        cake.quaternion.slerp(quaternion, back)
        cake.scale.lerp(goal.setScalar(large), back)
      }
      if (r < 0) parts.grip(2, cake.position, cake.quaternion, cake.scale)
      dust.draw(v.world.still ? -1 : t, picture.height)

      film.home = during(m.raft, t)
      gut.visible = false
      loop.mesh.visible = true

      // The strings. Each is pulled tight in turn and rings from then on
      // whenever the melody comes to it.
      for (let i = 0; i < 4; i++) {
        tight[i] = clamp((t - m.drawn[i]!) / m.pull)
        wound[i] = 9.5 * smooth(tight[i]!)
        let ring = 0
        for (const [, , start, long] of ringing[i]!) {
          const since = t - start
          if (since >= 0 && since < 3) ring = max(ring, exp(-2.2 * since) + (since < long ? 0.35 : 0))
        }
        beats[i] = v.world.still ? 0 : ring * exp(-max(0, t - m.duration) * 1.5)
      }

      // The sand runs through every figure it knows.
      film.from = film.to = 0
      film.u = 1
      for (const [i, { note, at: when }] of m.figures.entries()) {
        if (t < when - early) break
        film.from = i ? m.figures[i - 1]!.note : 0
        film.to = note
        film.u = clamp((t - when + early) / run)
      }

      // And the crab conducts, in its own way.
      const bar = (t - m.begin) / m.beat
      const zeal = smooth(t, m.begin - 1, m.begin - 0.1) * (1 - smooth(t, m.last + 0.9, m.last + 2.2))
      film.lift =
        zeal * (0.42 - 0.5 * cos(bar * PI) + 0.08 * sin(bar * 2 * PI)) +
        0.55 * smooth(t, 0.1, 0.5) * (1 - smooth(t, m.post[1], m.raft[1])) +
        0.25 * smooth(t, m.last + 0.9, m.last + 2.2)
      const pace = (2 * PI) / (8 * m.beat)
      film.aside = zeal * 0.34 * sin((t - m.begin) * pace)
      film.speed = v.world.still ? 0 : zeal * 0.34 * pace * cos((t - m.begin) * pace)

      const evening = smooth(t, 4.2, m.last)
      if (!v.completed || !changed) {
        dusk(evening)
        v.world.setLight?.(sinking(evening))
        changed = true
      }
      film.busy = t < m.duration + 3
      return film
    },
    // After the tailpiece has been moved for this frame.
    tie(time: number) {
      const { quay } = mooring
      quay.updateMatrix()
      knot.forEach((k, i) => {
        const across = 1.5 - i
        k.set(-1.67, 0.55 - 0.057 * across * across, 0.52 * across).applyMatrix4(quay.matrix)
      })
      loop.draw(film.home)
      strings.draw(time, tight, beats, { over, knot })
    },
  }
}

function meshOf(o: T.Object3D) {
  let found!: T.Mesh
  o.traverse((c) => {
    if (c instanceof T.Mesh) found ??= c
  })
  return found
}

// The light of the afterglow: the sun has gone lower and red, and the sky does
// more than it.
const warm = new T.Color(light.key[4]),
  red = new T.Color(0xff7a48),
  mixed = new T.Color()
const blend = (a: number, b: number, k: number) => mixed.set(a).lerp(new T.Color(b), k).getHex()
function sinking(k: number): typeof light {
  const [x, y, z, strength] = light.key
  return {
    ...light,
    key: [x, y * (1 - 0.42 * k), z, strength * (1 - 0.46 * k), mixed.copy(warm).lerp(red, k).getHex()],
    // The cool light from behind would leave a white spot in the varnish.
    edge: [light.edge[0], light.edge[1], light.edge[2], light.edge[3] * (1 - k), light.edge[4]],
    fill: [light.fill[0] * (1 + 0.5 * k), blend(light.fill[1], 0xe8a6b4, k)],
    sky: [blend(light.sky[0], 0xc79cae, k), blend(light.sky[1], 0x6d4452, k), light.sky[2] * (1 + 0.12 * k)],
    fog: [blend(light.fog[0], 0x9a7078, k), light.fog[1]],
    sea: [blend(light.sea[0], 0x1d3550, k), blend(light.sea[1], 0x3a3a5c, k), light.sea[2]],
  }
}
