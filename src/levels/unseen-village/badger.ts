import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { coats } from '../../world/coats'
import { clamp } from '../../world/motion'
import { weather } from './air'
import type { Bits } from './bits'
import { weld } from './weld'

const { sin, cos, max, min, PI } = Math
// The lamplighter. Two short legs, a ladder on the left shoulder and the
// pole in the right hand, held upright like a crozier.
export function lamplighter(v: Visit, bits: Bits) {
  const { piece } = v.parts
  const group = new T.Group()
  group.name = 'Lamplighter'
  const body = piece('Badger', group)
  const head = piece('BadgerHead', body)
  piece('BadgerHat', head)
  const right = piece('BadgerArmR', body)
  const left = piece('BadgerArmL', body)
  const feet = ['BadgerFootL', 'BadgerFootR'].map((name) => piece(name, group))
  const pole = piece('Pole', right)
  pole.position.set(-0.088, -0.05, 0.235)
  const ladder = piece('Ladder', body)
  ladder.position.set(0.222, 0.795, 0.02)
  ladder.rotation.set(0.11, 0, Math.PI / 2, 'ZXY')
  // His shadow and his reflection need no hair and no buttons.
  const plain = weld([body, ...feet])
  plain.geometry.setAttribute('color', plain.geometry.getAttribute('far'))
  const [shade, twin] = [0, 1].map(
    () => new T.Mesh(plain.geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })),
  )
  for (const o of [shade!, twin!]) {
    o.raycast = () => {}
    group.add(o)
  }
  shade!.castShadow = true
  group.scale.setScalar(1.18)
  v.world.root.add(group)
  const coat = coats(v.parts)
  coat.fur(head, 26000, 0.02)
  for (const paw of [left, right, ...feet]) coat.fur(paw, 2600, 0.014)
  const blinks = [-1, 1].map((d) => {
    const eye = piece('BadgerEye', head)
    eye.position.set(0.0655 * d, 0.1, 0.128)
    eye.rotation.set(-0.06, d * 0.5, 0)
    return coat.eye(eye, d, 0.0245, 0x19161c, 0x19161c)
  })
  group.traverse((o) => {
    if (o !== shade) o.castShadow = false
  })
  pole.traverse((o) => (o.castShadow = true))
  const ankles = feet.map((f) => f.position.clone())
  const seen = new T.Vector3(),
    tip = new T.Vector3(),
    puff = new T.Vector3()
  // What he is asked to do besides walking, each from 0 to 1.
  let raised = 0,
    bold = 0,
    tapping = 0,
    doubt = 0,
    hello = 0,
    joy = 0,
    curious = 0,
    aside = 0,
    aloft = 0
  // Seconds until he has had enough of the snow on his coat, and how long he
  // has been shaking it off.
  let patience = 5,
    shaking = 9
  const swing = (k: number) => sin(k * 46) * Math.exp(-k * 3.1) * min(1, k * 9)
  return {
    group,
    fine: [body, ...feet],
    twin: twin!,
    shade: shade!,
    // Where the small flame at the end of the pole is now.
    tip: () => pole.localToWorld(tip.set(-0.003, 0.935, 0)),
    // The pole goes up to a lamp.
    lift(k: number) {
      raised = k
    },
    // A foot goes out over nothing, taps twice, and he shakes his head.
    feel(out: number, tap: number, no: number) {
      bold = out
      tapping = tap
      doubt = no
    },
    // The lamps are lit, and up goes the pole.
    cheer(k: number) {
      joy = k
    },
    // Something has caught his eye.
    watch(at: T.Vector3) {
      seen.copy(at)
      curious = 2.2
    },
    greet() {
      hello = 1
    },
    // How far it has walked, how fast it is going from 0 to 1, and the time.
    pose(way: number, going: number, t: number, dt: number) {
      const { still } = v.world
      if (!v.ending) joy = 0
      const lifted = max(raised, joy * (still ? 0.8 : 0.72 + 0.2 * sin(t * 4.6)))
      const [, rain, snow, fog] = weather.value.toArray() as [number, number, number, number]
      hello = still ? 0 : max(0, hello - dt / 1.1)
      const nod = sin(PI * hello) * (hello > 0 ? 1 : 0)
      // Snow gathers on him too, and every now and then it has to go.
      if (snow > 0.8 && !still) patience -= dt
      if (patience < 0 && going < 0.2 && !bold && !raised) {
        patience = 9
        shaking = 0
        group.localToWorld(puff.set(0, 0.62, 0))
        const flakes = { count: 46, up: 0.9, out: 1.5, wide: 0.24, tall: 0.7, size: 0.05, life: 0.9 }
        bits.burst(puff, { ...flakes, heavy: 5, drag: 3, colours: [0xf4f7ff, 0xdfe9ff] })
      }
      shaking += dt
      const shake = shaking < 1.4 && !still ? swing(shaking) : 0
      // Rain bows his head and brings a paw to the hat.
      const hold = rain * (1 - 0.7 * going) * (1 - lifted)
      const beat = (way / 0.62) * PI * 2
      const tap = bold * max(0, sin(tapping * PI * 4 - 0.4)) * (tapping < 1 ? 1 : 0)
      const skip = still ? 0 : joy * 0.1 * Math.abs(sin(t * 4.6))
      feet.forEach((foot, i) => {
        const p = beat + i * PI
        const home = ankles[i]!
        foot.position.set(
          home.x,
          home.y + going * 0.075 * max(0, sin(p)) + skip,
          home.z - going * 0.15 * cos(p),
        )
        foot.rotation.set(going * 0.42 * sin(p + 0.5), 0, 0)
        if (i !== 1) return
        // Only one of them is bold enough.
        const reach = bold * (1 - doubt * 0.7)
        foot.position.y += reach * (0.11 - 0.15 * tap)
        foot.position.z += reach * 0.21
        foot.position.x += reach * 0.03
        foot.rotation.x += reach * (0.34 * tap - 0.16)
      })
      // His eyes and his nose follow the pointer, as far as a neck can turn.
      curious = max(0, curious - dt)
      const watching = curious > 0 && !still ? min(1, curious * 2) * (1 - going) * (1 - bold) * (1 - joy) : 0
      group.worldToLocal(puff.copy(seen))
      const far = Math.hypot(puff.x, puff.z)
      const ease = 1 - Math.exp(-6 * dt)
      const front = puff.z > -0.4 * far ? 1 : 0
      aside += (watching * front * clamp(Math.atan2(puff.x, puff.z), -0.95, 0.95) - aside) * ease
      aloft += (watching * front * clamp((puff.y - 0.8) / max(0.8, far), -0.3, 0.45) - aloft) * ease
      const breath = still ? 0 : sin(t * 1.7)
      const no = doubt > 0 && doubt < 1 ? sin(doubt * PI * 5) * sin(doubt * PI) : 0
      body.position.y =
        0.003 * breath +
        (still ? 0 : joy * 0.11 * Math.abs(sin(t * 4.6))) +
        going * 0.014 * cos(beat * 2) -
        0.022 * bold
      body.position.z = -0.05 * bold * (1 - doubt)
      body.rotation.set(
        going * 0.045 - 0.12 * bold * (1 - doubt) - 0.05 * lifted + 0.05 * hold + 0.16 * nod,
        going * 0.05 * sin(beat) + 0.3 * shake,
        going * 0.045 * cos(beat) + 0.05 * bold + 0.05 * shake,
      )
      // In fog he pushes his nose out and looks about for something to look at.
      const look = still ? 0 : (0.16 * sin(t * 0.37) + fog * 0.3 * sin(t * 0.61)) * (1 - going) * (1 - bold)
      head.rotation.set(
        -0.03 +
          (still ? 0 : 0.02 * sin(t * 0.9)) -
          going * 0.03 * cos(beat * 2) +
          0.38 * bold * (1 - doubt) -
          0.3 * lifted +
          0.17 * hold +
          0.2 * nod -
          aloft,
        look * (1 - watching) + aside + 0.52 * no - 0.55 * shake,
        (still ? 0 : 0.03 * sin(t * 0.53)) - going * 0.04 * cos(beat) + 0.13 * shake,
      )
      head.position.z = 0.02 + 0.022 * fog * (1 - going)
      right.rotation.set(going * 0.1 * sin(beat) - 0.95 * lifted, 0, -0.12 * lifted - 0.1 * bold)
      pole.rotation.set(
        0.05 - going * 0.1 * sin(beat) + 1.22 * lifted + 0.1 * bold,
        0,
        0.045 + (still ? 0 : 0.012 * sin(t * 0.8)) + 0.1 * lifted + 0.12 * shake,
      )
      left.rotation.set(0.012 * breath - 0.75 * hold, 0, 0.42 * hold)
      ladder.rotation.x = 0.11 - 0.04 * hold
      const wink = still ? 0 : max(0, sin(t * 0.83 + 1)) ** 260
      const open = (1 - 0.46 * fog) * (1 - 0.3 * rain) * (1 - 0.9 * clamp(Math.abs(shake) * 4, 0, 1))
      for (const blink of blinks) blink(min(open, 1 - wink))
    },
  }
}
