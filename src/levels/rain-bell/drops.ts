import * as T from 'three'
import { action } from '../../world/craft'
import { lamp, tint, touch } from '../../world/isles/shapes'
import { journey, glide } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { leaves, vines, heading, rotations, pearl, trace, position, type Arc } from './flight.ts'
import { splash } from './contact'
import * as rules from './rules.ts'
import site from './layout.json' with { type: 'json' }

export function dewdrops(visit: Visit, audio: Song) {
  const { piece } = visit.parts,
    { world } = visit,
    { root } = world
  const mouth = action(piece('Nectar'), 'bud', 'Rain bell')
  touch(mouth, new T.SphereGeometry(0.831, 12, 8), 'bud', 'Rain bell', [0.367, 14.492, 2.081])
  action(piece('Pool'), 'pool', 'Evening lotus')
  const corolla = action(piece('Bowl'), 'pool', 'Water in bloom')
  const receptacle = tint(corolla, 'Nectar')
  action(piece('Stems'), 'roots', 'Tangled stems')
  const fronds = leaves.map(({ at, edge }, i) => {
    const m = action(piece('Frond' + i), 'pad-' + i, 'Leaf ' + (i + 1))
    m.position.fromArray(at)
    touch(
      m,
      new T.CylinderGeometry(edge * 0.981, edge * 0.981, 0.256, 24),
      'pad-' + i,
      'Leaf ' + (i + 1),
      [0, -pearl, 0],
    )
    return { m, light: tint(m, 'Nectar'), gold: tint(m, 'Pollen') }
  })
  // Trace the twist through the same sag and eased rise as the fitted
  // stem. In still mode leave the last cords outlined instead of pulsing.
  const links = vines.map(({ from: a, to: b, sense, sag, bow }) => {
    const from = new T.Vector3(...leaves[a]!.at)
    const to = new T.Vector3(...leaves[b]!.at)
    const run = Math.hypot(to.x - from.x, to.z - from.z)
    // A steep vine hangs free of the lower leaf before it starts to climb.
    const long = Math.abs(from.y - to.y) > 2
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: 43 }, (_, j) => {
        const u = j / 42,
          p = from.clone().lerp(to, u)
        if (long) p.y = from.y + (to.y - from.y) * u * u * (3 - 2 * u)
        const s = Math.sin(Math.PI * u)
        p.y -= 0.913 + sag * s
        p.x += (bow * s * (to.z - from.z)) / run
        p.z -= (bow * s * (to.x - from.x)) / run
        return p
      }),
    )
    const mesh = new T.Mesh(
      new T.TubeGeometry(curve, 48, 0.086, 6, false),
      new T.MeshBasicMaterial({
        color: sense < 0 ? 0x7affde : 0xffb526,
        transparent: true,
        depthWrite: false,
      }),
    )
    mesh.name = 'Contrail'
    mesh.raycast = () => {}
    mesh.visible = false
    root.add(mesh)
    return { mesh, from: a }
  })
  const light = lamp(root, site.source, 0xffcd62, 8.7, 6.711)
  const drop = action(
    new T.Mesh(
      new T.SphereGeometry(pearl, 22, 16),
      new T.MeshStandardMaterial({
        color: 0xd6ffff,
        metalness: 0.347,
        roughness: 0.09,
        emissive: 0x69f1fd,
        emissiveIntensity: 1.6,
      }),
    ),
    'bud',
    'Pearl',
  )
  drop.name = 'MoonPearl'
  root.add(drop)
  drop.position.fromArray(site.source)

  const turn = journey(visit, rules, () => 0.351)
  const lines = new T.Group()
  root.add(lines)
  const luminous = new T.MeshBasicMaterial({
    color: 0x57fff5,
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  })
  const tintAt = new T.Color(0x9dfffd)
  const pulse = lamp(root, site.source, 0x4fffdc, 0, 3.86)
  const impact = new T.Mesh(
    new T.RingGeometry(0.931, 1, 35),
    new T.MeshBasicMaterial({
      color: 0xc5ffff,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  )
  impact.name = 'Contrail'
  impact.raycast = () => {}
  root.add(impact)
  const rings = new T.SphereGeometry(0.084, 10, 6)
  let arcs: Arc[] = []
  let elapsed = 0,
    length = 0,
    restart = false,
    previous = -1
  let selected = -1,
    emphasis = 0
  function clear() {
    for (const m of lines.children)
      if (m instanceof T.Mesh && m.geometry !== rings) m.geometry.dispose()
    lines.clear()
    arcs = []
    elapsed = length = 0
    previous = -1
  }
  function wake() {
    clear()
    restart = false
    const shot = trace(turn.state.steps)
    arcs = shot.arcs
    const last = arcs.at(-1)!
    if (last.surface === -1) last.span = splash(root, last, 'Frond' + arcs.at(-2)!.surface)
    length = last.at + last.span
    // A continuous thread, visible from both sides even at reduced motion.
    // Its length shows exactly where the last trial terminated.
    for (const a of arcs) {
      const p = Array.from({ length: 31 }, (_, i) => new T.Vector3(...position(a, (i * a.span) / 30)))
      const path = new T.CatmullRomCurve3(p)
      const line = new T.Mesh(new T.TubeGeometry(path, 48, 0.038, 6, false), luminous)
      line.name = 'Contrail'
      line.raycast = () => {}
      lines.add(line)
      const marker = new T.Mesh(rings, luminous)
      marker.name = 'Contrail'
      marker.position.copy(p[30]!)
      marker.raycast = () => {}
      lines.add(marker)
    }
    if (world.still) elapsed = length
  }
  function draw(t: number) {
    fronds.forEach(({ m, light, gold }, i) => {
      const f = turn.from.steps[i]!,
        d = (turn.to.steps[i]! - f + rotations) % rotations
      m.rotation.set(
        leaves[i]!.slope,
        heading(i, f + (d === rotations - 1 ? -1 : d) * glide(turn.progress)),
        0,
        'YXZ',
      )
      const lit =
        selected === i || rules.linked(selected).some(({ to }) => to === i) ? emphasis : 0
      light.forEach((mat) => (mat.emissiveIntensity = 0.337 + lit * 2.37))
      gold.forEach((mat) => (mat.emissiveIntensity = 0.973 + lit * 1.726))
    })
    links.forEach(({ mesh: m, from }) => {
      m.visible = (from === selected && emphasis > 0.025) || visit.celebration > 0
      if (!m.visible) return
      const u = world.still || visit.celebration > 0 ? 1 : Math.min(1, 2.3 * (1 - emphasis))
      m.geometry.setDrawRange(0, Math.floor(48 * u) * 36)
      m.material.opacity = visit.celebration > 0 ? 0.76 : Math.min(0.774, emphasis * 2.42)
    })
    if (turn.ready() && restart) wake()
    const moving = elapsed < length
    light.intensity = 6.942 + Math.cos(t * 2.41)
    luminous.color.copy(tintAt).multiplyScalar(1.316 + Math.min(1, visit.celebration))
    let last: Arc | undefined
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i]!
      if (a.surface >= 0 && a.surface < fronds.length) {
        const span = elapsed - a.at - a.span
        const flash = span < 0 ? 0 : 1 + 2.38 * Math.exp(-4.182 * span)
        for (const m of fronds[a.surface]!.light) m.emissiveIntensity += flash
      }
      if (a.at + a.span <= elapsed + 0.00001) last = a
    }
    const since = last ? elapsed - last.at - last.span : 99
    impact.visible = !!last && since < 0.41 && !world.still
    if (last && impact.visible) {
      impact.position.fromArray(position(last, last.span))
      impact.rotation.set(-Math.PI / 2, 0, 0)
      if (last.surface >= 0 && last.surface < fronds.length) {
        impact.quaternion.premultiply(fronds[last.surface]!.m.quaternion)
        impact.position.addScaledVector(
          new T.Vector3(0, 1, 0).applyQuaternion(fronds[last.surface]!.m.quaternion),
          -0.154,
        )
      }
      impact.scale.setScalar(0.167 + since * 2.482)
      impact.material.opacity = 0.891 * Math.max(0, 1 - since / 0.41)
    }
    receptacle.forEach((m) => (m.emissiveIntensity = 0.193 + Math.min(3, visit.celebration)))
    if (moving) {
      const a = arcs.find((a) => a.at + a.span > elapsed)!
      drop.position.fromArray(position(a, elapsed - a.at))
    } else if (visit.ending) drop.position.fromArray(site.cup)
    else drop.position.fromArray(site.source)
    pulse.position.copy(drop.position)
    pulse.intensity = moving ? 9.173 : 3.261
    drop.material.emissiveIntensity = moving ? 4.6 : 2.831
  }
  draw(0)
  return {
    hit(k: string, dir = 1) {
      if (visit.ending) return
      if (k === 'bud') {
        turn.change(rules.release(turn.state))
        restart = true
        audio.play('chime', 784)
        return
      }
      if (k.startsWith('pad-') || k.startsWith('back-')) {
        const i = Number(k.split('-')[1])
        if (turn.change(rules.adjust(turn.state, i, k.startsWith('back') ? -1 : dir))) {
          clear()
          selected = i
          emphasis = 1
          restart = turn.state.running
          audio.play('leaf')
          audio.play('glass', 294 * 2 ** (i / 9))
        }
      }
    },
    draw,
    settle() {
      turn.settle()
      elapsed = length
    },
    tick(dt: number) {
      turn.tick(dt)
      emphasis *= Math.exp(-2.47 * dt)
      if (!turn.ready() || restart) return
      elapsed += dt
      for (let i = previous + 1; i < arcs.length; i++) {
        const a = arcs[i]!
        if (a.at + a.span > elapsed) break
        if (a.surface < 0) {
          const [x, y, z] = position(a, a.span)
          if (y < pearl + 0.07) world.ripple(x, z)
          audio.play('water')
        } else audio.play('glass', 329.63 * 2 ** (i / 6))
        previous = i
      }
    },
    reset(text: string) {
      clear()
      selected = -1
      emphasis = 0
      turn.reset(text)
      restart = turn.state.running
    },
    ready: () => turn.ready() && !restart && elapsed >= length,
  }
}
