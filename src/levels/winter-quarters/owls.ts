import * as T from 'three'
import { action, sin, cos, type Point } from '../../world/craft'
import { smooth } from '../../world/normals'
import type { Models } from '../../world/models'
import { grow } from '../../world/pelt'
import { fledge, plumage, type Plumage } from '../../world/plumage'
import { tailor, type Tailor } from '../../world/tailor'

const { lerp } = T.MathUtils
const down = (hairs: number, locks: number) => (skin: T.BufferGeometry) =>
  grow(skin, { hairs, locks, seed: hairs })

// The disc is nearly flat. Draw each lid from the dark waterline out to the
// socket, flattening it against the disc as the eye closes.
function blink(eye: T.Object3D, lining: T.Material, adult: boolean, side: number) {
  const lens = new T.Group()
  lens.add(...eye.children)
  lens.rotation.y = -0.191 * side
  eye.add(lens)

  const columns = 40
  const profile = Array.from({ length: columns + 1 }, (_, i) => {
    const x = 0.044 * sin(Math.PI * (i / columns - 0.5))
    const edge = Math.sqrt(Math.max(0, 0.044 ** 2 - x * x))
    const arc = Math.max(0, 1 - (x / 0.0335) ** 2)
    const up = (adult ? 0.026 : 0.031) * arc ** 0.44
    return { x, edge, closed: -0.011 * arc, up, down: -0.03 * Math.sqrt(arc) }
  })
  const rows = [
    0, 0.001, 0.002, 0.004, 0.006, 0.01, 0.015, 0.021, 0.028, 0.036, 0.045, 0.056, 0.07, 0.08,
  ]
  const rim = new T.Color(0x29131b)
  const cream = new T.Color(0xcab79e)
  const socket = new T.Color(0x371f21)
  const tint = new T.Color()
  const tones: number[] = [],
    triangles: number[] = []
  for (const direction of [-1, 1]) {
    for (const distance of rows) {
      for (let i = 0; i <= columns; i++) {
        const a = tones.length / 3
        const feather = 0.93 + 0.08 * cos(i * 8.73 + distance * 1017)
        tint
          .copy(rim)
          .lerp(cream, T.MathUtils.smoothstep(distance, 0.002, 0.008))
          .multiplyScalar(feather)
          .toArray(tones, tones.length)
        if (i && distance) {
          const b = a - columns - 1
          if (direction > 0) triangles.push(b - 1, b, a, b - 1, a, a - 1)
          else triangles.push(b - 1, a, b, b - 1, a - 1, a)
        }
      }
    }
  }
  const shape = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(tones.length), 3).setUsage(
    T.DynamicDrawUsage,
  )
  shape.setAttribute('position', position)
  const color = new T.Float32BufferAttribute(tones, 3).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('color', color)
  shape.setIndex(triangles)
  const skin = new T.Mesh(shape, lining)
  eye.add(skin)
  skin.raycast = () => {}
  skin.frustumCulled = false
  skin.receiveShadow = true
  let last = -1
  return (open: number) => {
    if (Math.abs(open - last) < 0.0005) return
    last = open
    lens.position.z = -0.017 * (1 - open)
    let index = 0
    for (const sign of [-1, 1]) {
      for (const distance of rows) {
        for (const { x, edge, closed, up, down } of profile) {
          const line = lerp(closed, sign > 0 ? up : down, open)
          const y = T.MathUtils.clamp(line + sign * (distance - 0.0003), -edge, edge)
          const r = Math.hypot(x, y)
          const flat = 0.022 - 0.012 * (r / 0.044) ** 3
          const z = Math.sqrt(Math.max(0, 0.0403 ** 2 - r * r)) + lens.position.z
          const outer = T.MathUtils.smoothstep(r, 0.018, 0.03)
          tint
            .fromArray(tones, index * 3)
            .lerp(socket, open * outer)
            .lerp(rim, open * (1 - T.MathUtils.smoothstep(distance, 0.001, 0.008)))
          color.setXYZ(index, tint.r, tint.g, tint.b)
          position.setXYZ(index++, x, y, Math.max(flat, z) - (distance ? 0 : 0.001))
        }
      }
    }
    position.needsUpdate = color.needsUpdate = true
    smooth(shape)
  }
}

interface Seat {
  at: Point
  size: number
  yaw: number
  phase: number
  tilt: number
  pitch: number
  mantle?: number
  // How far the eyes are open while nothing happens.
  open: number
}

function owl(
  root: T.Group,
  models: Models,
  { dress, lining }: Tailor,
  material: T.Material,
  seat: Seat,
  adult = false,
) {
  const feathers = (look: Plumage) => (skin: T.BufferGeometry) => ({
    ...fledge(skin, look),
    material,
  })
  const name = adult ? 'Owl' : 'Owlet'
  const bird = action(models.piece(name, root), adult ? 'owl' : 'owlet', name)
  const node = (suffix: string) => bird.getObjectByName(name + suffix)!
  const head = node('Head'),
    body = node('Body')
  if (adult) {
    dress(body, feathers({ seed: 11, spots: 0.161, relief: 0.72 }))
    dress(node('Crown'), feathers({ seed: 12, spots: 0.19, drop: 'light', gap: 0.45 }))
    dress(node('Face'), down(9000, 0.012))
    for (const side of ['L', 'R'])
      dress(node('Coverts' + side), feathers({ seed: 13, spots: 0.36, drop: 'light' }))
  } else {
    dress(body, down(9000, 0.03))
    dress(node('Face'), down(8500, 0.01))
    dress(node('Crown'), down(6500, 0.025))
    for (const side of ['L', 'R'])
      dress(node('Paddle' + side), feathers({ seed: 17, spots: 0.32, drop: 'light' }))
  }
  if (seat.mantle) {
    // Keep the three chicks on the same mesh, with a different tint on their crowns.
    const shade = lining.clone()
    shade.color.setHex(seat.mantle)
    node('Crown').traverse((mesh) => {
      if (mesh instanceof T.Mesh) mesh.material = shade
    })
  }
  dress(node('Feet'), down(1800, 0.014))
  const eyes = [-1, 1].map((side) => blink(node(side < 0 ? 'EyeL' : 'EyeR'), lining, adult, side))
  bird.position.set(...seat.at)
  bird.scale.setScalar(seat.size)
  bird.rotation.y = seat.yaw
  const rest = head.position.clone()
  const wings = ['L', 'R'].map((s) => node('Wing' + s))
  let focus = 0,
    response = 0
  return {
    reset() {
      focus = response = 0
    },
    notice(still: boolean) {
      response = still && response > 0 ? 0 : 3.87
    },
    animate(time: number, dt: number, still: boolean, concert: number) {
      if (!still) response = Math.max(0, response - dt)
      const awake = Math.min(1, response + concert)
      focus += (awake - focus) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const t = still ? seat.phase : time + seat.phase
      const breath = sin(2.737 * t)
      body.scale.set(1 + 0.006 * breath, 1 + 0.008 * breath, 1 + 0.012 * breath)
      const drowsy = (1 - seat.open) * (1 - focus)
      head.position.y = rest.y + 0.006 * breath + 0.022 * focus - 0.025 * drowsy
      head.position.z = rest.z + 0.012 * drowsy
      const look = still
        ? 0.057 * sin(t)
        : 0.261 * sin(t * 0.62) + 0.105 * Math.tanh(5 * cos(1.148 * t))
      head.rotation.set(
        seat.pitch * (1 - focus) + 0.043 * cos(t * 0.89) - focus * 0.12 + 0.16 * drowsy,
        (1 - focus) * look * seat.open + focus * 0.131 * sin(t * 1.365),
        (1 - focus) * seat.tilt + 0.048 * sin(0.928 * t) + focus * 0.25 * sin(t * 1.63),
        'YXZ',
      )
      const closed = still ? 0 : Math.max(0, cos(t * 1.453)) ** 101
      eyes.forEach((open) => open(lerp(seat.open, 1, focus) * (1 - closed)))
      wings.forEach((wing, i) => {
        const flap = Math.max(0, sin(t * (adult ? 4.32 : 13))) ** (adult ? 5 : 1)
        wing.rotation.z = (i ? 1 : -1) * (0.01 + focus * (0.03 + (adult ? 0.15 : 0.37) * flap))
        wing.rotation.x = 0.02 * cos(t * 0.94 + 2 * i)
      })
    },
  }
}

export function brood(root: T.Group, parts: Models) {
  const coats = tailor(),
    material = plumage()
  const birds = [
    owl(
      root,
      parts,
      coats,
      material,
      {
        at: [1.23, 0.084, 1.93],
        size: 1.195,
        yaw: -0.24,
        phase: 1.72,
        tilt: 0.075,
        pitch: -0.187,
        open: 1,
      },
      true,
    ),
    owl(root, parts, coats, material, {
      at: [0.455, 0.075, 2.125],
      size: 1.078,
      yaw: 0.47,
      phase: 5.52,
      tilt: -0.24,
      pitch: -0.32,
      mantle: 0xe5a574,
      open: 1,
    }),
    owl(root, parts, coats, material, {
      at: [-0.219, 0.076, 2.22],
      size: 0.866,
      yaw: -0.061,
      phase: 3.19,
      tilt: 0.245,
      pitch: -0.064,
      open: 0,
    }),
    owl(root, parts, coats, material, {
      at: [-0.866, 0.079, 2.035],
      size: 1.035,
      yaw: 0.26,
      phase: 7.68,
      tilt: -0.17,
      pitch: -0.234,
      mantle: 0xbab7c8,
      open: 1,
    }),
  ]
  return {
    reset() {
      for (const b of birds) b.reset()
    },
    notice(adult: boolean, still: boolean) {
      birds.forEach((bird, i) => {
        if (adult === (i === 0)) bird.notice(still)
      })
    },
    animate(t: number, dt: number, still: boolean, concert: number) {
      for (const bird of birds) bird.animate(t, dt, still, concert)
    },
  }
}
