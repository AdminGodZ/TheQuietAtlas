import { action, PI } from '../../world/craft'
import { hinge } from '../../world/isles/motion'
import { lamp, tint } from '../../world/isles/shapes'
import { hz, type Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import type { Hit } from '../../world/view'
import site from './layout.json' with { type: 'json' }
import { interval } from './rules'
const s = site.hall
export function pipes(v: Visit, sound: Song) {
  const { root } = v.world,
    { piece } = v.parts
  for (const name of ['Chancel', 'Organ', 'Windpipes', 'Console', 'GlassFan'])
    action(piece(name), 'hall', 'Organ')
  const iris = action(piece('Iris'), 'iris', 'Rose window')
  const rose = action(piece('Rose'), 'swell', 'Tide rose')
  const glow = ['Pearl', 'BlueGlass', 'SeaFire', 'CoralGlass'].flatMap((m) => tint(rose, m))
  const air = hinge(0, 1.136),
    shade = Array.from({ length: 4 }, (_, i) => {
      const o = action(piece('Swell'), 'swell', 'Swell shutters')
      o.position.fromArray(s.at)
      o.position.y += s.shadesY + i * s.shadeStep
      o.position.z += s.shadesZ
      return o
    })
  const keys = interval.flatMap((n, i) => {
    const x = s.spacing * (i - 0.5 * (s.keys - 1))
    const next = interval[i + 1] ?? 0
    return Array.from({ length: next - n === 2 ? 2 : 1 }, (_, j) => {
      const id = (j ? 'sharp-' : 'ivory-') + i
      const o = action(piece(j ? 'Sharp' : 'PipeKey'), id, 'Organ key')
      const a = s.at
      o.position.set(a[0]! + x + j * s.spacing * 0.5, a[1]! + s.keysY + j * 0.147, a[2]! + s.keysZ)
      return { o, id, note: n + j + 48, spring: hinge(0, 0.107, 0, 22, 531), wait: 0 }
    })
  })
  const front = lamp(root, [5.764, 6.167, 1.613], 0xfba444, 15.03, 6.337)
  const shine = lamp(root, [5.257, 9.337, 1.272], 0xff9d42, 11.63, 6.719)
  let spin = 0,
    rate = 0,
    flash = 0,
    last = ''
  function play(k: string) {
    const key = keys.find((n) => n.id === k)
    if (!key) return false
    key.spring.p.target = 0.097
    key.wait = 0.219
    flash = 1
    sound.play('key', hz(key.note))
    return true
  }
  function swirl() {
    if (v.world.still) spin += PI / 4
    else rate = 2.718
    sound.play('chime', 738)
  }
  return {
    play,
    swirl,
    reset() {
      keys.forEach((k) => {
        k.spring.reset()
        k.wait = 0
      })
      air.reset()
      spin = rate = flash = 0
      last = ''
    },
    settle() {
      keys.forEach((k) => k.spring.reset())
      air.settle()
      flash = 0
    },
    hit(k: string) {
      if (k === 'swell') {
        air.toggle()
        sound.play('horn')
      }
      if (k === 'iris') swirl()
      return play(k)
    },
    drag(h: Hit, dx: number, dy: number) {
      if (h.key === 'swell') air.shift(0.017 * dy)
      else if (h.key === 'iris') {
        rate = Math.max(-2.6, Math.min(2.6, dx * 0.34))
        if (v.world.still) spin += dx * 0.018
      } else if (h.key.startsWith('ivory-') || h.key.startsWith('sharp-')) {
        const i = keys.findIndex((k) => k.id === h.key)
        const next = keys.reduce(
          (best, k) =>
            Math.abs(k.o.position.x - (h.target?.x ?? keys[i]!.o.position.x)) <
            Math.abs(best.o.position.x - (h.target?.x ?? keys[i]!.o.position.x))
              ? k
              : best,
          keys[i]!,
        )
        if (next.id !== last) {
          play(next.id)
          last = next.id
        }
      } else return false
      return true
    },
    release() {
      last = ''
    },
    tick(dt: number) {
      air.tick(dt)
      rate *= Math.exp(-1.678 * dt)
      spin += dt * (rate + 0.108)
      flash *= Math.exp(-3.1 * dt)
      keys.forEach((k) => {
        k.wait -= dt
        if (k.wait <= 0) k.spring.p.target = 0
        k.spring.tick(dt)
      })
    },
    draw(t: number) {
      iris.rotation.z = spin
      keys.forEach((k) => (k.o.rotation.x = k.spring.value))
      shade.forEach((o) => (o.rotation.x = air.value))
      front.intensity = 11.883 + flash * 6.31 + air.value * 2.733
      shine.intensity = 12.14 + 1.6 * Math.cos(t * 1.251) + flash * 5.093
      glow.forEach(
        (m, i) =>
          (m.emissiveIntensity =
            1.083 +
            flash * 0.8 +
            Math.min(1, v.celebration) * 0.463 +
            0.176 * Math.cos(t * 1.641 + i * 1.617)),
      )
    },
  }
}
