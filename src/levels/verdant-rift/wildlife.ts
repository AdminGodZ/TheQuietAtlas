import * as T from 'three'
import { action, cos, sin } from '../../world/craft'
import { lids } from '../../world/lids'
import { fledge, plumage } from '../../world/plumage'
import { grow } from '../../world/pelt'
import { tailor } from '../../world/tailor'
import { lamp, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import map from './layout.json' with { type: 'json' }

const fur = (hairs: number, locks: number) => (skin: T.BufferGeometry) =>
  grow(skin, { hairs, locks, seed: hairs })

export function* guardian(v: Visit) {
  const hart = action(v.parts.piece('Wraith'), 'beast', 'Spirit of the hart')
  const heart = tint(hart, 'Verdigris')
  const part = (name: string) => hart.getObjectByName(name)!
  const { dress, lining } = tailor()
  dress(part('HartCoat'), fur(74500, 0.019))
  yield
  dress(part('HartMane'), fur(45400, 0.026))
  yield
  const sides = [-1, 1].map((s) => {
    const tag = s < 0 ? 'L' : 'R'
    const ear = part('HartEar' + tag)
    dress(ear, fur(11400, 0.014))
    const pendant = part('Drop' + tag)
    const open = lids(part('StagEye' + tag), {
      side: s,
      lining,
      above: 0x193832,
      below: 0x6b9778,
      slant: 0.051,
      converge: 0.172,
      width: 0.037,
      gape: [0.022, 0.018],
      face: [0.015, -0.001, -0.002],
    })
    return { s, ear, pendant, open }
  })
  return (t: number, call: number, final: number, impact: number, count: number) => {
    const still = v.world.still
    const time = still ? 0 : t
    hart.position.fromArray(map.hart)
    hart.position.y += 0.146 * sin(time * 0.91) + final * 0.573 + call * 0.27
    hart.position.z += 0.114 * cos(time * 0.683) + final * 0.846
    hart.rotation.set(
      -0.037 - 0.047 * cos(time * 0.66) - call * 0.084 + 0.023 * impact,
      0.073 * sin(time * 0.591) + 0.049 * call,
      0.023 * sin(time * 0.537),
    )
    for (const { s, ear, pendant, open } of sides) {
      const listen = still ? 0 : Math.max(0, cos(time * 1.34 + 1.681 * s)) ** 16
      const flick = listen * sin(13 * time)
      ear.rotation.z = s * (0.052 * flick + 0.116 * call + 0.019 * sin(1.645 * time + s))
      ear.rotation.y = s * (0.069 * flick - 0.093 * call)
      pendant.rotation.z = -ear.rotation.z - hart.rotation.z + 0.061 * sin(time * 3.44 + s)
      pendant.rotation.y = 0.151 * sin(time * 2.36 + s)
      const blink = still ? 0 : Math.max(0, cos(1.327 * time + 2.5 + s * 0.013)) ** 103
      open((0.91 + 0.09 * call) * (1 - blink))
    }
    for (const m of heart) m.emissiveIntensity = 1.113 + 0.911 * call + 0.081 * count
  }
}

// The birds bank into the turn. Each hand follows its shoulder on the
// downstroke and folds towards the tail as the wing recovers.
export function* flock(v: Visit) {
  const { piece } = v.parts
  const flight = action(new T.Group(), 'wings', 'Ravens')
  flight.name = 'Flight'
  v.world.root.add(flight)
  const birds = Array.from({ length: 8 }, (_, i) => {
    const bird = piece('Raven', flight)
    const head = bird.getObjectByName('RavenHead')!
    const tail = bird.getObjectByName('TailFan')!
    piece('Tucked', bird)
    const wings = [-1, 1].map((s) => {
      const joint = new T.Group()
      joint.scale.x = s
      bird.add(joint)
      const arm = piece('Wing', joint)
      const wrist = piece('Primaries', arm)
      return { arm, wrist }
    })
    bird.scale.setScalar(0.857 + (i % 3) * 0.166)
    return { bird, head, wings, tail, i }
  })
  yield
  const lookout = sentinel(v)
  return (t: number, gust: number) => {
    const time = v.world.still ? 0 : t
    lookout(time, gust)
    for (const { bird, head, wings, tail, i } of birds) {
      const a = time * 0.253 + (i * Math.PI) / 4 - 0.099
      const front = Math.max(0, cos(a))
      bird.position.set(
        21.483 * sin(a),
        16.33 + 2.21 * sin(a * 3 + i * 0.731) + 0.743 * gust + 11.732 * front ** 2,
        19.147 * cos(a),
      )
      const climb = 6.63 * cos(a * 3 + i * 0.731) - 23.464 * front * sin(a)
      const bank = 0.235 + 0.187 * cos(a + 1.387)
      const dx = 21.483 * cos(a),
        dz = -19.147 * sin(a)
      bird.rotation.set(-Math.atan2(climb, Math.hypot(dx, dz)), Math.atan2(dx, dz), bank, 'YXZ')
      head.rotation.set(0.17 * sin(a + i), 0.18 * cos(a * 5), -0.69 * bank)
      const beat = time * (7.83 + 0.24 * (i % 4)) + i
      const effort = Math.min(1, 0.65 + 0.49 * sin(1.49 * time + i) + 0.53 * gust)
      tail.rotation.x = 0.083 * cos(beat) * effort - 0.104 * bank
      tail.scale.x = 0.76 + 0.26 * effort
      for (const { arm, wrist } of wings) {
        arm.rotation.z = 0.131 + 0.57 * sin(beat) * effort
        wrist.rotation.z = 0.364 * sin(beat - 1.062) * effort
        wrist.rotation.y = 0.083 + 0.42 * Math.max(0, cos(beat)) * effort
      }
    }
  }
}

function sentinel(v: Visit) {
  const { piece } = v.parts
  action(piece('Perch'), 'lookout', 'Raven lookout')
  const mount = new T.Group()
  v.world.root.add(mount)
  mount.position.fromArray(map.lookout)
  mount.scale.setScalar(1.75)
  mount.position.y += 0.449 * mount.scale.y
  mount.position.z -= 0.028 * mount.scale.z
  // A short reach keeps the cool fill on the lookout, clear of the crossing.
  lamp(mount, [-0.831, 0.621, 0.772], 0xc4dfff, 12.6, 4.43)
  const bird = action(piece('Raven', mount), 'watch', 'Tower raven')
  const feet = piece('Grasp', bird)
  const head = bird.getObjectByName('RavenHead')!
  const tail = bird.getObjectByName('TailFan')!
  const wings = [-1, 1].map((side) => {
    const wing = piece('Fold', bird)
    wing.scale.x = side
    return wing
  })
  const { dress, lining, hair } = tailor()
  const feather = plumage()
  dress(bird.getObjectByName('RavenBreast')!, (skin) => ({
    ...fledge(skin, { seed: 288, gap: 0.51, relief: 0.69 }),
    material: feather,
  }))
  dress(bird.getObjectByName('RavenSkull')!, fur(21100, 0.012))
  const bill = head.getObjectByName('LowerBill')!
  const eyes = [-1, 1].map((side) =>
    lids(head.getObjectByName(side < 0 ? 'RavenEyeL' : 'RavenEyeR')!, {
      side,
      lining,
      above: 0x15243b,
      below: 0x172234,
      converge: 0.106,
      width: 0.034,
      gape: [0.029, 0.026],
      face: [0.014, -0.003, 0.002],
    }),
  )
  return (t: number, gust: number) => {
    hair.visible = feather.visible = v.world.camera.distanceToSquared(mount.position) < 20 ** 2
    bill.rotation.x = gust * (0.081 + 0.074 * sin(t * 15.5))
    const turn = 0.22 * Math.tanh(3 * sin(t * 0.843)) - 0.343 * gust
    bird.rotation.x = -0.728 + 0.019 * sin(t * 3.114) - 0.06 * gust
    feet.rotation.x = -bird.rotation.x
    tail.rotation.x = 0.414 + 0.037 * cos(t * 2.06) + 0.09 * gust
    head.rotation.set(
      0.634 + 0.083 * sin(t * 2.116),
      -0.248 + turn,
      0.083 * cos(t * 1.45) + 0.171 * gust,
    )
    for (const [j, wing] of wings.entries())
      wing.rotation.z = (j ? 1 : -1) * (0.023 * sin(t * 3.114) + 0.183 * gust)
    const blink = v.world.still ? 0 : Math.max(0, cos(1.985 * t + 2.31)) ** 124
    for (const open of eyes) open(1 - blink)
  }
}
