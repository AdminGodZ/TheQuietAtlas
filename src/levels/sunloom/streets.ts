import { coats } from '../../world/coats'
import * as T from 'three'
import { action, cos, sin, tau } from '../../world/craft'
import { skyTime, noiseMap } from '../../world/materials'
import { Discharge } from '../../physics/discharge'
import { lamp, named, tint } from '../../world/isles/shapes'
import { hinge } from '../../world/isles/motion'
import { yAxis, zAxis, turn } from '../../physics/world'
import { cascade } from '../../world/isles/cascade'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import type { drive } from './work'
import layout from './layout.json' with { type: 'json' }

export function street(visit: Visit, sound: Song, motor: ReturnType<typeof drive>) {
  const { parts, world } = visit,
    { root } = world
  const { piece } = parts
  action(piece('Pier'), 'quay', 'Landing')
  action(piece('Terrace'), 'terrace', 'Terrace')
  action(piece('Alameda'), 'terrace', 'Quayside path')
  const scene = action(piece('Market'), 'lantern', 'Market lanterns')
  const lights = tint(scene, 'Pearl')
  const b = action(piece('Bell'), 'bell', 'Town bell')
  const ball = action(piece('Cotton'), 'ball', 'Ball of yarn')
  motor.hand.bind('bell', motor.sim.b, b, zAxis, 14, 3.61)
  motor.hand.bind('ball', motor.sim.yarn, ball, yAxis, 21)
  const { houses } = layout
  const studio = piece('Parlor')
  studio.position.fromArray(houses[5]!.at)
  const form = action(piece('Dress', studio), 'dress', 'Dress form')
  form.position.set(0.812, 0.113, 0.082)
  form.scale.set(0.859, 1, 0.859)
  const shelf = action(piece('SewDrawer', studio), 'drawer', 'Drawer')
  const blades = [0, 1].map((i) => {
    const blade = action(piece('Scissor' + i, studio), 'scissors', 'Tailor scissors')
    blade.position.set(-0.714, 1.113 + i * 0.067, 0.464)
    return blade
  })
  const soft = lamp(studio, [-0.176, 2.776, 0.031], 0xffb85f, 2.936, 3.516)
  const dial = action(piece('Faucet'), 'faucet', 'Brass tap')
  action(piece('Basin'), 'fountain', 'Courtyard fountain')
  const jet = new Discharge(1.13)
  const water = cascade(
    root,
    Array.from({ length: 4 }, (_, i) => {
      const angle = (i * tau) / 4
      return {
        lip: [-7.716 + 0.834 * sin(angle), 2.189, 5.249 + 0.834 * cos(angle)] as [
          number,
          number,
          number,
        ],
        angle,
        bottom: 1.369,
        speed: 0.439,
        round: true,
        width: 0.081,
      }
    }),
    'fountain',
    0xd1ffff,
    (age) => jet.sample(age),
  )
  const well = new T.MeshStandardMaterial({ color: 0x2f97ad, metalness: 0.166, roughness: 0.216 })
  well.onBeforeCompile = (s) => {
    s.uniforms.time = skyTime
    s.uniforms.grain = { value: noiseMap }
    s.vertexShader =
      'varying vec3 fountainSite;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n fountainSite=position;',
      )
    s.fragmentShader =
      'varying vec3 fountainSite;uniform sampler2D grain;uniform float time;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec2 u=fountainSite.xz;
       vec3 water=texture2D(grain,u*.876+time*.067).rgb;
       float ripple=sin(length(u)*37.-9.71*time+3.*water.r);
       outgoingLight*=.611+.451*water.r+.241*ripple;
       outgoingLight+=vec3(.314,.713,.741)*(.086+.181*pow(max(0.,ripple),6.));
       #include <opaque_fragment>
    `,
      )
  }
  for (const [h, r] of [
    [1.369, 1.094],
    [2.079, 0.716],
  ] as const) {
    const p = action(
      new T.Mesh(new T.CylinderGeometry(r, r, 0.101, 47), well),
      'fountain',
      'Courtyard fountain',
    )
    root.add(p)
    p.name = 'Basin water'
    p.position.set(-7.716, h - 0.05, 5.249)
  }
  const coat = coats(parts)
  const cats = layout.cats.map(({ at, yaw, size }, i) => {
    const tag = i ? 'Kit' : 'Cat'
    const body = action(piece(tag + 'Body'), 'cat', 'Tailor’s cat')
    body.position.fromArray(at)
    body.scale.setScalar(size)
    body.rotation.y = yaw
    const head = piece(tag + 'Head', body),
      tail = piece(tag + 'Tail', body)
    head.position.set(0, 1.043, 0.107)
    if (!i) {
      const hat = piece('Beret', head)
      hat.position.set(-0.061, 0.271, 0.056)
      hat.rotation.z = 0.137
    }
    tail.position.set(0, 0.376, -0.411)
    const ears = ['L', 'R'].map((s) => named(head, tag + s + 'Ear'))
    coat.fur(body, 24100)
    coat.fur(head, 29700, 0.017)
    coat.fur(tail, 7300)
    for (const ear of ears) coat.fur(ear, 4100, 0.014)
    const eyes = ['L', 'R'].map((s, side) =>
      coat.eye(
        named(head, tag + s + 'Eye'),
        side ? 1 : -1,
        0.088,
        i ? 0xad5123 : 0x29202a,
        0x684438,
      ),
    )
    return { head, body, ears, eyes, tail }
  })
  const drawer = hinge(0, 0.254),
    spin = hinge(0, Math.PI * 2, 0, 7, 28),
    snip = hinge(0, 0.651),
    tap = hinge(0, 4.55),
    attention = hinge(0, 1)
  const all = [drawer, spin, snip, tap, attention]
  let lit = true
  function notice() {
    attention.toggle()
    sound.play('voice', 419)
  }
  return {
    scene,
    reset() {
      jet.fill(1)
      all.forEach((o) => o.reset())
      lit = true
    },
    settle() {
      all.forEach((o) => o.settle())
      jet.fill(1 - tap.value / 4.55)
    },
    tick(dt: number) {
      all.forEach((o) => o.tick(dt))
      jet.emit(1 - tap.value / 4.55)
    },
    hit(k: string) {
      if (k === 'dress' || k === 'drawer' || k === 'scissors') visit.move('studio')
      if (k === 'drawer') {
        drawer.toggle()
        sound.play('wood')
      }
      if (k === 'dress') {
        spin.toggle()
        sound.play('cloth')
      }
      if (k === 'scissors') {
        snip.toggle()
        sound.play('snip')
      }
      if (k === 'faucet') {
        tap.toggle()
        sound.play('water')
      }
      if (k === 'cat') {
        visit.move('terrace')
        notice()
      }
      if (k === 'bell') {
        if (world.still)
          motor.sim.b.setRotation(turn(zAxis, motor.sim.b.rotation().z > 0.02 ? 0 : 0.269), true)
        else motor.sim.pushBell()
        sound.play('chime')
      }
      if (k === 'ball') {
        motor.sim.tug(world.still)
        notice()
      }
      if (k === 'lantern') {
        lit = !lit
        sound.play('tap')
      }
      if (k === 'lemon' || k === 'blind' || k === 'gulls') {
        visit.gust()
        sound.play('leaf')
      }
    },
    notice,
    drag(h: Hit, dx: number, dy: number) {
      if (h.key === 'dress') spin.shift(0.031 * dx)
      else if (h.key === 'scissors') snip.shift(0.032 * dy)
      else if (h.key === 'drawer') drawer.shift(0.009 * dy)
      else if (h.key === 'faucet') tap.shift(0.039 * dx)
      else return false
      return true
    },
    draw(t: number) {
      soft.intensity = visit.view === 'studio' ? 3.43 : 1.24
      water(t)
      for (const m of lights) m.emissiveIntensity = lit ? 1.326 : 0.068
      dial.rotation.z = tap.value
      shelf.position.set(-0.543, 0.716, 0.51 + drawer.value)
      ball.rotation.z = -(ball.position.x - layout.spool.at[0]!) / layout.spool.radius
      form.rotation.y = spin.value
      blades.forEach(
        (blade, i) => (blade.rotation.y = 0.482 + (i ? 1 : -1) * (0.098 + 0.5 * snip.value)),
      )
      cats.forEach(({ body, head, eyes, tail, ears }, i) => {
        const a = t * (1 + i * 0.123) + i * 2.601
        const aim = Math.atan2(ball.position.x - body.position.x, ball.position.z - body.position.z)
        const focus = 0.283 + 0.14 * sin(0.764 * a) + 0.383 * attention.value
        head.rotation.y = T.MathUtils.lerp(0.31 * sin(0.891 * a), aim - body.rotation.y, focus)
        head.rotation.x = 0.047 + focus * 0.411 + 0.04 * cos(2.318 * a)
        head.rotation.z = 0.102 * sin(2.371 * a)
        head.position.y = 1.044 + 0.012 * cos(2.6 * a)
        for (const blink of eyes)
          blink(world.still ? 1 : 1 - Math.max(0, cos(2.19 * a - 1.13)) ** 71)
        ears.forEach(
          (ear, k) =>
            (ear.rotation.z =
              (k ? 1 : -1) *
              (0.036 * sin(4.17 * a) - 0.146 * Math.max(0, cos(2.117 * a + k * 0.257)) ** 49)),
        )
        tail.rotation.y = 0.141 + 0.121 * sin(a * 1.783)
      })
    },
  }
}
