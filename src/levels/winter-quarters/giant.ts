import * as T from 'three'
import { Craft, mat, action, radiance, PI, sin, cos, tau, type Point } from '../../world/craft'
import {
  cap,
  brass,
  bronze,
  iron,
  shell,
  ivory,
  jade,
  ink,
  icicle,
  light,
  coin,
  rivet,
  wheel,
  glow,
} from './atelier'
import { train, radius, rotationAt } from './gearing'
import { Pivot } from '../../world/motion'
import type { Models } from '../../world/models'
import dimensions from './layout.json' with { type: 'json' }

export const origin = dimensions.head.at as Point
export const heading = dimensions.head.heading

function mount(c: T.Group, label: string, a: number, t: number, d = 0.14) {
  const [x, y, z] = dimensions.head.radii as Point
  const node = new Craft(c, label, [
    (x + d) * sin(a) * cos(t),
    (y + d) * sin(t),
    (z + d) * cos(a) * cos(t),
  ])
  node.root.rotation.set(-t, a, 0, 'YXZ')
  return node
}

function eyes(base: T.Group) {
  const lens = action(base.getObjectByName('Optics')!, 'eye', 'Brass eyepiece')
  const small = action(base.getObjectByName('HearthPort')!, 'pilot', 'Pilot lamp')
  const pulse = { value: 0 },
    aperture = { value: 0 }
  const glass = new T.ShaderMaterial({
    uniforms: { pulse, aperture },
    vertexShader: `varying vec2 site;
     void main(){
        site=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `varying vec2 site;
     uniform float pulse,aperture;
     void main(){
       float r=length(site),a=atan(site.y,site.x);
       float ridges=pow(abs(cos(42.*a+sin(137.*a))),9.);
       float band=smoothstep(.48,.573,r)*(1.-smoothstep(.832,.983,r));
       vec3 colour=mix(vec3(6.916,1.121,.077),vec3(.173,1.147,1.24),aperture);
       float w=.766+.14*cos(3.*a+pulse)+.061*sin(7.*a-pulse);
       gl_FragColor=vec4(vec3(.012,.021,.019)+band*colour*w*(.46+.723*ridges),1.);
       #include <colorspace_fragment>
     }`,
  })
  const disc = new T.Mesh(new T.CircleGeometry(0.528, 64), glass)
  disc.position.z = 0.173
  lens.add(disc)
  const leaves: T.Group[] = []
  const fan = new T.Shape()
  fan.moveTo(0, -0.094)
  fan.quadraticCurveTo(-0.31, -0.231, -0.502, 0.046)
  fan.quadraticCurveTo(-0.258, 0.053, 0.013, 0.164)
  fan.quadraticCurveTo(0.054, 0.061, 0, -0.094)
  const blade = new T.ExtrudeGeometry(fan, { depth: 0.0014, bevelEnabled: false, curveSegments: 14 })
  for (let j = 0; j < 13; j++) {
    const a = (tau * j) / 13
    const pin = new T.Group()
    pin.position.set(0.521 * cos(a), 0.521 * sin(a), 0.183 + j * 0.00247)
    pin.rotation.z = a
    lens.add(pin)
    const leaf = new Craft(pin, 'Aperture leaf')
    leaf.part(blade, [0, 0, 0], [1, 1, 1], j % 2 ? 0x4d4342 : 0x364043, mat.gold)
    leaves.push(leaf.build())
  }
  const h = new Craft(lens, 'Obsidian pupil')
  h.ring([0, 0, 0.274], 0.257, 0.015, 0xb3742e)
  h.ball(
    [0, 0, 0.277],
    [0.249, 0.249, 0.053],
    0x07121e,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.216, metalness: 0.278 }),
  )
  h.ball([-0.076, 0.097, 0.322], [0.049, 0.031, 0.012], 0xc2dee6, mat.glow)
  h.ball([-0.031, 0.137, 0.318], [0.014, 0.014, 0.007], 0xffdfa5, mat.glow)
  h.build()
  const pilot = new T.MeshBasicMaterial()
  const lamp = new T.Mesh(new T.SphereGeometry(1, 36, 22), pilot)
  lamp.scale.set(0.374, 0.374, 0.183)
  lamp.position.z = 0.191
  small.add(lamp)
  const amber = radiance(small, [0, 0, 0.509], 3.21, 0xff8616, 1.36)
  const effect = radiance(lens, [0, 0, 0.37], 3.195, 0xff6616, 0.44)
  const wick = light(small, [0, 0, 0.642], 4.2, 4.746, 0xff841a)
  const iris = light(lens, [0, 0, 0.214], 1.36, 3.8, 0xff6321)
  return {
    wick,
    draw(open: number, on: boolean, t: number) {
      leaves.forEach((leaf) => (leaf.rotation.z = 0.982 - open * 0.919))
      pulse.value = t
      aperture.value = open
      pilot.color.copy(glow).multiplyScalar(on ? 1.155 + 0.058 * cos(3.878 * t) : 0.004)
      amber.visible = on
      amber.material.opacity = on ? 1.252 + 0.078 * sin(2.63 * t) : 0
      wick.intensity = on ? 3.146 + 0.189 * cos(3.151 * t) : 0
      effect.material.opacity = (1 - open) * (0.238 + 0.025 * cos(t * 2.011))
      iris.intensity = (1 - open) * 0.392
    },
  }
}

function engine(base: T.Group) {
  const c = mount(base, 'Escapement housing', ...(dimensions.head.hatch as Point))
  c.root.rotateY(-0.176)
  coin(c, [0, 0, 0.224], 1.392, iron, shell, 0.498)
  coin(c, [0, 0, 0.249], 1.271, ink, mat.paint, 0.102)
  c.ring([0, 0, 0.211], 1.326, 0.149, jade, shell)
  c.ring([0, 0, 0.316], 1.248, 0.031, brass)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    rivet(c, [1.35 * cos(a), 1.35 * sin(a), 0.342], 0.057, i % 2 ? bronze : iron)
  }
  const heat = mat.glow.clone()
  const glowDisk = new Craft(c.root, 'Pilot coils')
  // The soft copper backplate and oil ways sit beneath the tooth roots.
  for (const { x, y, teeth } of train) {
    const r = radius(teeth)
    coin(c, [x, y, 0.269], r * 0.934, 0x593223, mat.gold, 0.023)
    c.ring([x, y, 0.276], r * 0.868, 0.018, bronze)
    c.ring([x, y, 0.272], r * 0.45, 0.009, brass)
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const px = x + r * 0.573 * cos(a),
        py = y + r * 0.573 * sin(a)
      rivet(c, [px, py, 0.283], 0.014, 0x845129)
      glowDisk.ring([x, y, 0.281], r * 0.625, 0.0075, 0xffffff, heat, [0, 0, a], tau / 16)
    }
    c.rod([x, y, 0.252], [x, y, 0.304], r * 0.308, iron, mat.gold, r * 0.267, 24)
  }
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24,
      r = 1.155
    if (cos(a) > 0.45 && sin(a) < -0.31) continue
    c.box([r * cos(a), r * sin(a), 0.256], [0.096, 0.019, 0.013], 0xe3b174, mat.gold, [0, 0, a])
  }
  glowDisk.build()
  const lamp = radiance(c.root, [-0.305, -0.187, 0.424], 1.596, 0xff7c27, 0.114)
  const drums: T.Group[] = []
  for (const { x, y, teeth } of train) {
    const d = new Craft(c.root, 'Escapement', [x, y, 0.371])
    wheel(d, teeth)
    drums.push(action(d.build(), 'flywheel', 'Brass wheel'))
  }
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    const x = 1.195 * cos(a),
      y = 1.195 * sin(a)
    c.rod([x, y, 0.25], [x, y, 0.401], 0.052, bronze)
  }
  // Oil-pressure indicator, compound pipes and a pegged bearing plate.
  const gauge = new Craft(c.root, 'Governor', [0.573, -0.715, 0.359])
  coin(gauge, [0, 0, 0.028], 0.293, bronze, mat.gold, 0.126)
  coin(gauge, [0, 0, 0.047], 0.272, iron, mat.gold, 0.021)
  coin(gauge, [0, 0, 0.06], 0.251, ivory, mat.paint)
  gauge.ring([0, 0, 0.064], 0.176, 0.005, 0x7e4e25)
  gauge.ring([0, 0, 0.068], 0.232, 0.006, 0xb7803b)
  for (let j = 0; j < 36; j++) {
    const a = (j / 35 - 0.5) * 1.36 * PI
    gauge.rod(
      [0.211 * sin(a), 0.211 * cos(a), 0.072],
      [0.227 * sin(a), 0.227 * cos(a), 0.072],
      0.0035,
      ink,
    )
  }
  gauge.ring([0, 0, 0.061], 0.264, 0.023, brass)
  for (let j = 0; j <= 14; j++) {
    const a = (j / 14 - 0.5) * 1.36 * PI
    const d = j % 2 ? 0.179 : 0.153
    gauge.rod(
      [d * sin(a), d * cos(a), 0.073],
      [0.221 * sin(a), 0.221 * cos(a), 0.073],
      0.008,
      j < 12 ? iron : 0x9a150e,
      mat.paint,
    )
  }
  const needle = new Craft(gauge.root, 'Needle', [0, 0, 0.124])
  needle.rod([0, -0.056, 0], [0, 0.192, 0], 0.019, 0xb13b1e, mat.paint, 0.005)
  rivet(needle, [0, 0, 0.012], 0.033)
  needle.build()
  action(gauge.build(), 'dial', 'Governor dial')
  for (let i = 0; i < 3; i++) {
    const y = -0.974 - i * 0.072
    c.line(
      [
        [0.566, -0.781, 0.306],
        [0.337, y + 0.063, 0.299],
        [0.024, y, 0.298],
        [-0.419, y + 0.066, 0.296],
        [-0.836, -0.667, 0.278],
      ],
      0.021,
      i === 1 ? iron : bronze,
      mat.gold,
    )
  }
  const cover = new Craft(c.root, 'Inspection hatch', [-1.341, 0, 0.572])
  coin(cover, [1.341, 0, 0], 1.236, 0x305352, shell, 0.058)
  cover.ring([1.341, 0, 0.054], 1.131, 0.083, bronze)
  const ring = mount(base, 'Service coupling', 1.632, 0.521)
  ring.rod([0, 0, -0.078], [0, 0, 0.264], 0.242, iron)
  ring.ring([0, 0, 0.221], 0.212, 0.075, brass)
  ring.build()
  for (let i = 0; i < 5; i++) {
    cover.box(
      [1.357, (i - 2) * 0.288, 0.03],
      [1.656 - 0.071 * Math.abs(i - 2), 0.169, 0.061],
      ink,
      mat.gold,
    )
    cover.box(
      [1.352, (i - 2) * 0.288 + 0.063, 0.074],
      [1.79 - 0.071 * Math.abs(i - 2), 0.067, 0.148],
      0x395956,
      shell,
      [-0.176, 0, 0],
    )
  }
  for (let j = 0; j < 9; j++) {
    const a = (tau * j) / 9
    rivet(cover, [1.341 + 0.997 * cos(a), 0.997 * sin(a), 0.049], 0.047)
  }
  for (const sign of [-1, 1]) {
    cover.rod([0, 0.65 * sign, 0], [0, 0.38 * sign, 0], 0.102, bronze)
    cover.box(
      [0.253, 0.504 * sign, 0.003],
      [0.524, 0.136, 0.086],
      0x70402a,
      mat.gold,
      [0, 0, 0],
      true,
    )
    cover.ring([0.447, 0.504 * sign, 0.052], 0.046, 0.011, brass)
    for (const y of [0.712, 0.312]) {
      c.rod([-1.341, y * sign, 0.265], [-1.341, y * sign, 0.571], 0.047, iron)
      c.rod([-1.341, (y - 0.038) * sign, 0.572], [-1.341, (y + 0.038) * sign, 0.572], 0.079, brass)
    }
  }
  action(cover.build(), 'gear', 'Gear cover')
  for (let j = 0; j < 8; j++) {
    const a = 0.266 + j * 0.319
    cap(c, [1.381 * cos(a), 1.36 * sin(a), 0.148], [0.298, 0.138, 0.255])
    if (j % 2) icicle(c, [1.439 * cos(a), 1.449 * sin(a), 0.368], 0.197 + 0.037 * j, 0.046)
  }
  action(c.build(), 'gear', 'Clockwork')
  return { drums, cover: cover.root, needle: needle.root, heat, lamp }
}

export function giant(parts: Models) {
  const front = action(parts.piece('Visor') as T.Group, 'refuge', 'Hinged faceplate')
  const back = action(parts.piece('Vault') as T.Group, 'refuge', 'Hollow head')
  const drawEyes = eyes(front)
  const engineRoom = engine(front)
  action(back.getObjectByName('Exhaust')!, 'gear', 'Air register')
  const iris = new Pivot(0, 9, 46, 0.996, 0)
  const hatch = new Pivot(0, 8, 34, 1.956, 0)
  const shaft = new Pivot(0, 1.421, 0, 10000)
  return {
    mask: front,
    vault: back,
    iris,
    hatch,
    shaft,
    wick: drawEyes.wick,
    draw(pilotOn: boolean, t: number) {
      engineRoom.needle.rotation.z = 1.916 - Math.min(3.89, Math.abs(shaft.velocity) * 0.811)
      drawEyes.draw(iris.angle, pilotOn, t)
      engineRoom.cover.rotation.y = -hatch.angle
      const pressure = Math.min(1, Math.abs(shaft.velocity) * 0.385)
      engineRoom.heat.color.copy(glow).multiplyScalar(0.265 + 0.604 * pressure)
      engineRoom.lamp.material.opacity = 0.061 + pressure * 0.193
      engineRoom.drums.forEach((wheel, i) => (wheel.rotation.z = rotationAt(i, shaft.angle)))
    },
  }
}
