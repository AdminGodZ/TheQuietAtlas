import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, Craft, PI, tau, sin, cos, v, panel } from '../../world/craft'
import { lamp, touch, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import {
  hz,
  chord,
  shift,
  complete,
  initial,
  distance,
  marks,
  xAt,
  pack,
  unpack,
  pairs,
} from './rules'
import site from './layout.json' with { type: 'json' }

const s = site.score
// The length and node positions are geometric. Only the display clock
// is slowed so motion above the frame rate remains legible.
function segment(root: T.Group, id: string, label: string, i: number) {
  const n = 64,
    k = 8,
    tri: number[] = []
  for (let j = 0; j < n; j++)
    for (let a = 0; a < k; a++) {
      const x = k * j + a,
        y = k * j + ((a + 1) % k)
      tri.push(x, y, y + k, y + k, x + k, x)
    }
  const g = panel(Array((n + 1) * k * 3).fill(0), tri)
  const pos = g.getAttribute('position')
  const mat = new T.MeshStandardMaterial({
    color: s.emblems[i]!,
    roughness: 0.264,
    metalness: 0.351,
    emissive: s.emblems[i]!,
    emissiveIntensity: 0.19,
  })
  const wire = action(new T.Mesh(g, mat), id, label)
  wire.name = 'Harp wire'
  wire.frustumCulled = false
  root.add(wire)
  let age = 4,
    mode = 1
  return {
    play(h: number) {
      age = 0
      mode = h
    },
    reset() {
      age = 4
      mode = 1
    },
    tick(dt: number) {
      age = Math.min(4, age + dt)
    },
    draw(lo: number, hi: number, lit: boolean) {
      const length = hi - lo
      const phase = (tau * age * hz(length, mode)) / 126
      const envelope = age < 4 ? Math.exp(-1.576 * age) : 0
      for (let j = 0; j <= n; j++) {
        const t = j / n
        const dx = sin(PI * t * mode)
        const y = s.string + dx * 0.142 * envelope * cos(phase)
        const z = s.z + dx * 0.061 * envelope * sin(phase)
        for (let a = 0; a < k; a++) {
          const b = (tau * a) / k
          pos.setXYZ(j * k + a, xAt(lo + t * length), y + 0.024 * cos(b), z + 0.024 * sin(b))
        }
      }
      mat.emissiveIntensity = 0.319 + envelope * 0.971 + (lit ? 0.361 : 0)
      pos.needsUpdate = true
      smooth(g)
      g.computeBoundingSphere()
    },
  }
}
function windows(board: T.Group, visit: Visit) {
  const white = 0xffdb81
  const pearl = new T.SphereGeometry(0.164, 18, 12)
  const set = pairs.map(({ a, b, h, k }, i) => {
    const x = (i - 1.5) * s.pitch
    const id = 'duet-' + i,
      label = 'Window ' + (i + 1)
    const cab = action(new T.Group(), id, label)
    cab.position.x = x
    board.add(cab)
    touch(cab, new T.BoxGeometry(2.438, 2.497, 0.111), id, label, [0, 4.324, 0.383])
    const light = new T.Mesh(
      pearl,
      new T.MeshStandardMaterial({ metalness: 0.311, roughness: 0.134, emissive: 0xffac51 }),
    )
    light.position.set(0, s.pearl, 0.324)
    cab.add(light)
    const paths = new Craft(cab, 'Harmonics')
    const glass = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.366,
      metalness: 0.162,
      emissive: white,
      emissiveIntensity: 0,
    })
    for (const [y, n, c] of [
      [s.upper, h, a],
      [s.lower, k, b],
    ] as const) {
      const stamp = visit.parts.piece('Glyph' + c, cab)
      stamp.position.set(-0.711, y, 0.441)
      const u = (t: number) => -0.247 + 1.279 * t
      for (let j = 0; j < n; j++) {
        for (const d of [-1, 1]) {
          const points = Array.from({ length: 11 }, (_, q) =>
            v(u((j + q / 10) / n), y + sin((PI * q) / 10) * 0.213 * d, 0.431).toArray(),
          )
          paths.line(points, 0.023, s.emblems[c]!, glass, 14)
        }
      }
      for (let j = 0; j <= n; j++)
        paths.ball([u(j / n), y, 0.442], [0.034, 0.036, 0.034], white, glass)
    }
    paths.build()
    return (locked: boolean, on: boolean, t: number) => {
      light.material.color.setHex(locked ? 0x66fff0 : on ? 0xea8f2d : 0x212737)
      light.material.emissive.setHex(locked ? 0x19ffd7 : on ? 0xfe5d19 : 0x101419)
      light.material.emissiveIntensity = locked ? 1.918 : on ? 0.621 + 0.366 * cos(t * 7.322) : 0.337
      glass.emissiveIntensity = on ? 0.307 : locked ? 0.173 : 0.044
    }
  })
  return (good: boolean[], playing: number, time: number) =>
    set.forEach((draw, i) => draw(good[i]!, i === playing, time))
}

export function rehearsal(visit: Visit, sound: Song) {
  const { world, parts } = visit
  const board = action(new T.Group(), 'instruments', 'Rehearsal room')
  board.position.fromArray(s.at)
  board.rotation.y = PI
  world.root.add(board)
  parts.piece('Soundboard', board)
  const score = windows(board, visit)
  const stops = pairs.map((_, i) => {
    const stop = action(parts.piece('Bridge', board), 'stop-' + i, 'Bridge ' + (i + 1))
    for (const sign of [-1, 1]) {
      const id = (sign === 1 ? 'right-' : 'left-') + i
      touch(stop, new T.BoxGeometry(0.361, 0.719, 0.143), id, 'Bridge ' + (i + 1), [
        sign * 0.181,
        0,
        0.061,
      ])
    }
    return stop
  })
  const notes = marks.map((name, i) => {
    const id = 'wire-' + i,
      label = name + ' string'
    const glyph = action(parts.piece('Glyph' + i, board), id, label)
    const color = tint(glyph, 'Lacquer')
    const grip = touch(board, new T.BoxGeometry(1, 0.571, 0.126), id, label, [0, s.string, s.z])
    const string = segment(board, id, label, i)
    return { glyph, grip, color, string }
  })
  const light = lamp(board, [0.119, 4.936, 4.59], 0xffcd89, 21.83, 9.323)
  lamp(board, [-4.143, 2.116, 2.634], 0x7cfff1, 5.131, 6.337)
  lamp(board, [4.143, 2.116, 2.634], 0x89daff, 5.131, 6.337)
  let state = initial(),
    drawn = state.slice(),
    duet = -1,
    playing = 0,
    stamp = -1
  let taking: { start: number[]; index: number } | undefined
  const close = () => state.every((n, i) => Math.abs(drawn[i]! - n) < 0.003)
  function save() {
    visit.save(pack(state), complete(state) ? pack(state, true) : '')
  }
  function pluck(i: number, n = 1) {
    notes[i]!.string.play(n)
    sound.play('wire', hz(state[i]!, n))
    playing = 1.816
  }
  function setLengths(next: number[]) {
    if (next.every((n, i) => n === state[i])) return
    duet = stamp = -1
    state = next
    playing = 0
    for (const note of notes) note.string.reset()
    sound.play('tap')
  }
  function hit(key: string) {
    const [id, raw] = key.split('-'),
      i = Number(raw)
    if (!['wire', 'duet', 'stop', 'left', 'right'].includes(id!)) return false
    visit.move('instruments')
    if (visit.ending) return true
    if (id === 'wire' && notes[i]) {
      duet = -1
      stamp = i
      pluck(i)
    } else if (id === 'duet' && pairs[i]) {
      const { a, h, b, k } = pairs[i]!
      duet = i
      stamp = -1
      pluck(a, h)
      pluck(b, k)
    } else if (stops[i]) {
      if (id === 'stop') {
        pluck(i)
        pluck(i + 1)
      } else {
        const next = shift(state, i, id === 'right' ? 1 : -1)
        if (next === state) sound.play('foot')
        else {
          setLengths(next)
          save()
        }
      }
    }
    return true
  }
  return {
    hit,
    drag(h: Hit) {
      if (!/^(stop|left|right)-/.test(h.key)) return false
      if (visit.ending || !h.target) return true
      taking ??= { start: state, index: Number(h.key.split('-')[1]) }
      setLengths(shift(taking.start, taking.index, (h.point.x - h.target.x) / s.fret))
      return true
    },
    release() {
      if (taking && !visit.ending && taking.start.some((p, i) => state[i] !== p)) save()
      taking = undefined
    },
    reset(text: string) {
      taking = undefined
      stamp = duet = -1
      playing = 0
      state = unpack(text)
      drawn = state.slice()
      notes.forEach((n) => n.string.reset())
      if (complete(state)) save()
    },
    settle() {
      drawn = state.slice()
    },
    after: close,
    tick(dt: number) {
      // A single interpolation parameter preserves the minimum separation
      // even after an abrupt drag or a reversal before the stops have settled.
      const alpha = 1 - Math.exp(-23.412 * dt)
      if (!close()) drawn = drawn.map((p, i) => p + (state[i]! - p) * alpha)
      else drawn = state.slice()
      playing = Math.max(0, playing - dt)
      if (playing === 0) duet = stamp = -1
      for (const note of notes) note.string.tick(dt)
    },
    draw(t: number) {
      const good = chord(state),
        aligned = close()
      score(
        good.map((m) => aligned && m),
        duet,
        t,
      )
      const pair = pairs[duet]
      for (const [i, { glyph, grip, color, string }] of notes.entries()) {
        const lo = distance(drawn, i - 1),
          hi = distance(drawn, i)
        const mid = xAt((lo + hi) * 0.5)
        const hot = i === stamp || i === pair?.a || i === pair?.b
        glyph.position.set(mid, s.medalsY, 0.487)
        grip.position.x = mid
        grip.scale.x = (hi - lo) * s.fret - 0.173
        color.forEach((m) => {
          m.emissive.setHex(s.emblems[i]!)
          m.emissiveIntensity = hot ? 0.794 : 0.297
        })
        string.draw(lo, hi, hot)
        if (stops[i]) stops[i]!.position.set(xAt(hi), s.bridgeY, s.face)
      }
      light.intensity = 18.87 + Math.min(1, visit.celebration) * 11.219
    },
  }
}
