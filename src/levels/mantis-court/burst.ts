import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { elevation } from '../../physics/waves'
import { sequence } from '../../world/random'

// Petals that come loose and water that is thrown up.
const petals = 190,
  drops = 170
const { sin, cos, min, max, exp, PI } = Math
interface Bit {
  at: T.Vector3
  go: T.Vector3
  age: number
  life: number
  size: number
  own: number
  wet: boolean
}
const tones = [
  [0xffc65c, 0xf7a634, 0xffe0a0],
  [0xc21f45, 0x8d0f2c, 0xe8566f],
  [0x3f9f7c, 0x86c9a4, 0xdff2d6],
  [0xfff2ee, 0xf6c6d4, 0xe9dcf2],
].map((list) => list.map((c) => new T.Color(c)))

export function bursts(models: Models, root: T.Object3D) {
  const random = sequence(9021)
  const vary = (a: number, b: number) => a + (b - a) * random()
  const host = models.piece('LoosePetal', new T.Group())
  host.updateMatrixWorld(true)
  let shape: T.BufferGeometry | undefined
  host.traverse((o) => {
    if (o instanceof T.Mesh) shape = skinOf(o, host)
  })
  const pool = (room: number, g: T.BufferGeometry, m: T.Material, name: string) => {
    const mesh = new T.InstancedMesh(g, m, room)
    mesh.name = name
    mesh.count = 0
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return { mesh, room, list: [] as Bit[] }
  }
  shape!.deleteAttribute('color')
  const flakes = pool(
    petals,
    shape!,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.55, envMapIntensity: 1.1 }),
    'Flying petals',
  )
  flakes.mesh.setColorAt(0, tones[0]![0]!)
  // Thin enough for the evening to shine through.
  const cloth = flakes.mesh.material as T.MeshStandardMaterial
  cloth.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*.34;\n#include <opaque_fragment>',
    )
  }
  const spray = pool(
    drops,
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({
      color: 0xd9b9cf,
      roughness: 0.08,
      metalness: 0.1,
      emissive: 0x8a5a78,
      emissiveIntensity: 0.55,
      envMapIntensity: 1.6,
    }),
    'Spray',
  )
  function add(p: typeof flakes, bit: Bit) {
    if (p.list.length >= p.room) p.list.shift()
    p.list.push(bit)
  }
  const paint = new Map<Bit, T.Color>()
  const place = new T.Object3D(),
    fast = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  return {
    // Petals of one colour come loose around a point and are carried along.
    petals(at: T.Vector3, count: number, colour: number, speed = 0.8, along?: T.Vector3) {
      for (let i = 0; i < count; i++) {
        const a = vary(0, 2 * PI),
          rise = vary(-0.3, 1)
        const bit: Bit = {
          at: at.clone().add(place.position.set(vary(-0.09, 0.09), vary(-0.07, 0.07), vary(-0.09, 0.09))),
          go: new T.Vector3(cos(a) * speed, rise * speed, sin(a) * speed).multiplyScalar(vary(0.4, 1)),
          age: 0,
          life: vary(5, 9),
          size: vary(0.75, 1.5),
          own: random(),
          wet: false,
        }
        if (along) bit.go.addScaledVector(along, vary(0.3, 0.8))
        const list = tones[colour]!
        paint.set(bit, list[Math.floor(random() * list.length)]!)
        if (flakes.list.length >= petals) paint.delete(flakes.list[0]!)
        add(flakes, bit)
      }
    },
    // A crown of drops around the place where something fell in.
    spray(at: T.Vector3, strength: number) {
      const count = Math.round(4 + 7 * min(1.6, strength))
      for (let i = 0; i < count; i++) {
        const a = (2 * PI * (i + random())) / count,
          out = vary(0.35, 1) * (0.45 + 0.35 * strength)
        add(spray, {
          at: at.clone().add(place.position.set(0.07 * cos(a), 0.02, 0.07 * sin(a))),
          go: new T.Vector3(cos(a) * out, vary(0.9, 2.1) * (0.6 + 0.4 * strength), sin(a) * out),
          age: 0,
          life: 1.6,
          size: vary(0.45, 1) * (0.7 + 0.3 * strength),
          own: random(),
          wet: false,
        })
      }
    },
    clear() {
      flakes.list.length = spray.list.length = 0
      paint.clear()
    },
    tick(dt: number, time: number) {
      for (const b of flakes.list) {
        b.age += dt
        const water = elevation(b.at.x, b.at.z, time) + 0.012
        if (b.wet) {
          b.at.y = water - 0.05 * max(0, b.age - b.life + 1) ** 2
          b.go.multiplyScalar(exp(-1.3 * dt))
          b.at.addScaledVector(b.go.setY(0), dt)
          continue
        }
        // They tumble and glide, never faster than a petal can fall.
        const t = 5.2 * b.age + 30 * b.own
        b.go.y -= 2.2 * dt
        b.go.x += 1.7 * sin(t) * dt
        b.go.z += 1.7 * cos(0.8 * t + 3 * b.own) * dt
        b.go.multiplyScalar(exp(-2.1 * dt))
        b.at.addScaledVector(b.go, dt)
        if (b.at.y < water) {
          b.wet = true
          b.life = b.age + vary(2.5, 5)
        }
      }
      for (const b of spray.list) {
        b.age += dt
        b.go.y -= 7.5 * dt
        b.at.addScaledVector(b.go, dt)
        if (b.at.y < elevation(b.at.x, b.at.z, time)) b.age = b.life
      }
      if (flakes.list.some((b) => b.age > b.life))
        flakes.list = flakes.list.filter((b) => b.age <= b.life || !paint.delete(b))
      if (spray.list.some((b) => b.age >= b.life)) spray.list = spray.list.filter((b) => b.age < b.life)
    },
    draw() {
      flakes.list.forEach((b, i) => {
        const t = 4.4 * b.age + 20 * b.own
        place.position.copy(b.at)
        if (b.wet) place.rotation.set(0.06 * sin(t * 0.3), 6 * b.own, 0.06 * cos(t * 0.27))
        else place.rotation.set(1.1 * sin(t), 6 * b.own + 0.8 * t, 1.2 * cos(0.7 * t))
        place.scale.setScalar(b.size * min(1, b.age * 9))
        place.updateMatrix()
        flakes.mesh.setMatrixAt(i, place.matrix)
        flakes.mesh.setColorAt(i, paint.get(b)!)
      })
      spray.list.forEach((b, i) => {
        const v = b.go.length()
        place.position.copy(b.at)
        // A drop is drawn out by its own speed.
        place.quaternion.setFromUnitVectors(up, fast.copy(b.go).divideScalar(v || 1))
        const s = 0.0125 * b.size
        place.scale.set(s, s * (1 + 0.5 * v), s)
        place.updateMatrix()
        spray.mesh.setMatrixAt(i, place.matrix)
      })
      for (const { mesh, list } of [flakes, spray]) {
        mesh.count = list.length
        mesh.visible = list.length > 0
        if (!mesh.visible) continue
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    },
  }
}
export type Bursts = ReturnType<typeof bursts>
