import * as T from 'three'
import { action, sin, cos } from '../../world/craft'
import { lamp, touch } from '../../world/isles/shapes'
import { journey, phase } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { fennec } from './fox'
import { duration } from './gait'
import * as rules from './rules'
import { crumbling, pour } from './sand'
import city from './layout.json' with { type: 'json' }

export function pilgrimage(v: Visit, song: Song) {
  const { root } = v.world,
    { piece } = v.parts
  const fox = fennec(v)
  const walk = journey(v, rules, duration, (a, b) => {
    fox.land(a, b)
    if (b.offerings > a.offerings) {
      v.gust()
      song.play('chime', 783.991)
    }
  })
  const footlight = lamp(root, [0, 3.473, 8.843], 0xffc26a, 2.369, 4.172)
  action(piece('Terraces'), 'terrace', 'Sandstone')
  const floor = city.points.map((p, i) => {
    const name = city.labels[i]!,
      id = 'walk-' + i
    const tile = action(new T.Group(), id, name)
    tile.position.fromArray(p)
    root.add(tile)
    touch(tile, new T.CylinderGeometry(1.277, 1.277, 0.217, 21), id, name, [0, 0.031, 0])
    const ring = new T.Mesh(
      new T.TorusGeometry(0.916, 0.048, 6, 48),
      new T.MeshBasicMaterial({ color: 0xf9ce52 }),
    )
    ring.position.y = 0.042
    ring.rotation.x = -Math.PI / 2
    ring.name = 'Pilgrim ring'
    tile.add(ring)
    return { p, ring }
  })
  const decks = city.roads.map((road, i) => {
    const deck = action(piece('Bridge' + i), 'road-' + i, 'Causeway')
    const y = deck.position.y
    const sand = crumbling(deck)
    return { deck, y, road, i, enamel: sand.named('Enamel'), sand }
  })
  const grains = pour(root)
  const relics = city.shrines.map((s, i) => {
    const p = city.points[s]!,
      name = city.labels[s]!
    const scarab = action(piece('Scarab'), 'walk-' + s, name)
    const seal = action(piece('Scarab'), 'gate', 'Sun gate')
    seal.position.set((i - 1.5) * 0.636, 6.035, 8.171)
    seal.scale.setScalar(0.287)
    return { p, s, scarab, seal }
  })
  action(piece('Arch'), 'gate', 'Sun gate')
  let pulse = 0,
    beat = -1
  function hit(k: string, at?: T.Vector3) {
    if (k === 'terrace' && at)
      k = 'walk-' + floor.findIndex(({ p }) => Math.hypot(p[0]! - at.x, p[2]! - at.z) < 1.312)
    if (k === 'fox') {
      fox.listen()
      pulse = 1
      song.play('voice', 369)
      return
    }
    const a = walk.state
    let i = -1
    if (k.startsWith('walk-')) i = Number(k.slice(5))
    else if (k.startsWith('road-')) {
      const d = city.roads[Number(k.slice(5))]
      if (d) i = rules.other(d, a.terrace)
    } else return
    const next = rules.walk(a, i)
    if (!walk.change(next)) {
      fox.listen()
      pulse = 1
      song.play('foot')
      return
    }
    song.play('tap')
  }
  return {
    hit,
    ready: walk.ready,
    settle: walk.settle,
    reset(text: string) {
      walk.reset(text)
      fox.reset(walk.state.terrace)
      pulse = 0
      beat = -1
    },
    tick(dt: number) {
      walk.tick(dt)
      fox.tick(dt)
      pulse *= Math.exp(-2.49 * dt)
    },
    draw(t: number) {
      const a = walk.from,
        b = walk.to,
        d = duration(a, b),
        elapsed = d * walk.progress
      const posture = fox.draw(a, b, elapsed, t)
      const shift = a.bridges === b.bridges ? 1 : phase(elapsed, d - 0.417, d)
      // The road behind gives way while the fox is out on the next one.
      const sand = clamp((elapsed - 0.13) / (d - 0.13), 0, 1)
      const [less, more] = a.trail.length < b.trail.length ? [a, b] : [b, a]
      const falling = less === more ? -1 : (more.trail.at(-2) ?? -1)
      grains.mesh.visible = false
      const sound = posture.wobble > 0.417 ? Math.floor(posture.cycle * 2) : -1
      if (sound !== beat && sound >= 0) song.play('foot')
      beat = sound
      footlight.position.copy(posture.anchor).add(new T.Vector3(0.237, 1.927, 0.376))
      decks.forEach(({ deck, y, road, i, enamel, sand: grit }) => {
        const lo = Number(rules.raised(road, a)),
          hi = Number(rules.raised(road, b))
        const rise = lo + (hi - lo) * shift
        const was = Number(rules.buried(i, a)),
          is = Number(rules.buried(i, b))
        const gone = was + (is - was) * sand
        deck.position.y = y - city.stroke * (1 - rise)
        // Its far end is where the stride after it began.
        const forwards = i !== falling || road.b === less.terrace
        grit.set(gone, forwards)
        if (i === falling && gone > 0 && gone < 1) {
          const { mesh, uniforms } = grains
          mesh.visible = true
          mesh.position.copy(deck.position)
          mesh.quaternion.copy(deck.quaternion)
          uniforms.crumble.value.set(gone, forwards ? 1 : -1, grit.length)
          uniforms.width.value = city.deck
          uniforms.fall.value = (city.points[road.b]![1]! - city.points[road.a]![1]!) / grit.length
        }
        for (const m of enamel) {
          m.color.setScalar(0.33 + 0.8 * rise)
          m.emissive.set(0xffffff)
          m.emissiveIntensity = 0.036 * rise + 0.328 * Math.sin(Math.PI * shift) * Math.abs(hi - lo)
        }
      })
      floor.forEach(({ ring }, i) => {
        const near = rules.walk(b, i) !== b,
          back = near && rules.between(b.terrace, i) === b.trail.at(-1)
        ring.visible = near || i === b.terrace
        ring.material.color
          .set(back ? 0xb77cff : near ? 0xffc653 : 0x84ecff)
          .multiplyScalar(near ? 1.744 + 0.3 * sin(3.63 * t) + pulse * 2 : 2.39)
      })
      relics.forEach(({ s, p, scarab, seal }) => {
        const taken = !!(a.offerings & rules.station(s)),
          got = !!(b.offerings & rules.station(s))
        const lift = phase(posture.fraction, 0.427, 0.68)
        const f = Number(taken) + (Number(got) - Number(taken)) * lift
        scarab.visible = f < 1
        scarab.rotation.y = 0.473 * sin(1.371 * t) + Math.atan2(p[0]!, p[2]!) + f * 3.7
        scarab.position.set(p[0]!, p[1]! + 1.26 + 0.076 * cos(t * 2.447) + f * 1.18, p[2]!)
        scarab.scale.setScalar(1.037 * (1 - f))
        seal.visible = f >= 0.986
      })
    },
  }
}
