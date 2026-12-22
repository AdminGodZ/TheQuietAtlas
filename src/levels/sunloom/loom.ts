import * as T from 'three'
import { action, Craft, PI } from '../../world/craft'
import { Pivot, clamp } from '../../world/motion'
import { noiseMap } from '../../world/materials'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { lamp, touch } from '../../world/isles/shapes'
import {
  initial,
  pack,
  unpack,
  tieUp,
  cloth,
  thread,
  brocade,
  legX,
  toggle,
  matches,
  unpick,
  throwShuttle,
  type Weave,
} from './rules'
import layout from './layout.json' with { type: 'json' }

const { mill: s } = layout
const ease = (t: number) => t * t * (3 - 2 * t)
const side = (n: number) => (n % 2 ? 1 : -1)
const color = (up: boolean) => (up ? 0xffb827 : 0x21376b)

function linen() {
  const m = new T.MeshStandardMaterial({ roughness: 0.72, vertexColors: false })
  m.customProgramCacheKey = () => 'woven-velvet'
  m.onBeforeCompile = (f) => {
    f.uniforms.grain = { value: noiseMap }
    f.vertexShader =
      'varying vec2 yarnUv;\n' +
      f.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n yarnUv=uv;')
    f.fragmentShader =
      'uniform sampler2D grain;varying vec2 yarnUv;\n' +
      f.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float a=texture2D(grain,yarnUv*vec2(.146,.721)).g;
      float cord=abs(sin((yarnUv.y+.014*a)*21.991));
      diffuseColor.rgb*=.526+.431*cord+.28*a;
   `,
      )
  }
  return m
}
export function loom(v: Visit, sound: Song) {
  const { parts, world } = v
  const mill = action(new T.Group(), 'weave', 'Textile mill')
  mill.name = 'Textile mill'
  mill.position.fromArray(s.at)
  mill.rotation.y = PI
  world.root.add(mill)
  parts.piece('Mill', mill)
  parts.piece('LoomAwning', mill)
  const brass = new T.MeshStandardMaterial({ metalness: 0.469, vertexColors: true, roughness: 0.266 })
  const levers = tieUp.map((mask, i) => {
    const key = 'finger-' + i,
      label = 'Wooden treadle ' + (i + 1)
    const lever = action(parts.piece('Lever', mill), key, label)
    lever.position.set(legX(i), s.leversY, s.controlZ)
    const pins = new Craft(lever, 'Treadle studs')
    for (let k = 0; k < s.columns; k++) {
      const x = (k - 3) * 0.087
      const high = thread(mask, k)
      pins.rod(
        [x, 0.283, 0.124],
        [x, 0.283, 0.154],
        0.034,
        high ? 0xffc361 : 0x14223f,
        brass,
        undefined,
        10,
      )
      if (high) pins.ring([x, 0.283, 0.157], 0.032, 0.007, 0xffe8b3, brass)
    }
    pins.build()
    const plaque = new T.Mesh(
      new T.BoxGeometry(0.481, 0.153, 0.019),
      new T.MeshStandardMaterial({ color: 0x813628 }),
    )
    plaque.position.set(0, 0.065, 0.168)
    lever.add(plaque)
    touch(lever, new T.BoxGeometry(0.792, 0.986, 0.114), key, label, [0, 0, 0.031])
    return { lever, plaque, spring: new Pivot(0, 22, 162, 1, 0) }
  })
  const shuttle = action(parts.piece('Shuttle', mill), 'shuttle', 'Shuttle')
  const wheel = action(parts.piece('WeftCrank', mill), 'unpick', 'Return crank')
  touch(shuttle, new T.BoxGeometry(1.491, 0.781, 0.271), 'shuttle', 'Shuttle', [0, 0, 0.019])
  touch(
    wheel,
    new T.CylinderGeometry(0.547, 0.547, 0.111, 21).rotateX(PI / 2),
    'unpick',
    'Return crank',
    [0, 0, 0],
  )
  const fabric = linen()
  const dark = new T.Color(0x181f33)
  const yarn = [new T.Color(color(false)), new T.Color(color(true))]
  const spot = new T.Mesh(
    new T.SphereGeometry(0.063, 9, 6),
    new T.MeshBasicMaterial({ color: 0xffdeb0 }),
  )
  spot.scale.y = 2.017
  mill.add(spot)
  const block = new T.BoxGeometry(0.368, 0.364, 0.122)
  // A pair of woven panels, with one open course held by the heddles.
  const clothPanels = [s.origin, s.sample].map((origin, j) => {
    const mesh = action(
      new T.InstancedMesh(block, fabric, s.rows * s.columns),
      j === 1 ? 'sample' : 'threading',
      j === 1 ? 'Pattern' : 'Work in progress',
    )
    mesh.name = j === 1 ? 'Pattern' : 'Damask'
    mill.add(mesh)
    mesh.castShadow = mesh.receiveShadow = true
    const cursor = spot.clone()
    cursor.position.set(origin[0]! - 1.52, origin[1]!, 0.384)
    mill.add(cursor)
    const indicators = Array.from({ length: s.rows }, (_, k) => {
      const pearl = new T.Mesh(
        new T.SphereGeometry(0.061, 12, 7),
        new T.MeshStandardMaterial({ color: 0x5b3e1e, metalness: 0.31 }),
      )
      pearl.position.set(origin[0]! + 1.441, origin[1]! + s.patch * k, 0.339)
      mill.add(pearl)
      return pearl
    })
    return { mesh, cursor, origin, indicators }
  })
  spot.visible = false
  const shade = lamp(mill, [0.14, 4.266, 2.447], 0xffd397, 4.217, 7.124)
  let state = initial(),
    previous = state,
    time = 1,
    phase = 0
  let held = false
  function save() {
    v.save(pack(state), matches(state) ? pack(state, true) : '')
  }
  function stroke(next: Weave) {
    if (state === next) {
      sound.play('foot')
      return
    }
    previous = state
    state = next
    if (previous.rows.length !== state.rows.length) {
      time = world.still ? 1 : 0
      sound.play(state.rows.length > previous.rows.length ? 'shuttle' : 'wood')
    } else sound.play('tap')
    save()
  }
  function hit(id: string) {
    if (!id.startsWith('finger-') && !['shuttle', 'unpick', 'sample', 'threading'].includes(id))
      return false
    v.move('weave')
    if (time < 1 || v.ending) return true
    if (id === 'unpick') stroke(unpick(state))
    else if (id === 'shuttle') stroke(throwShuttle(state))
    else if (id.startsWith('finger-')) stroke(toggle(state, Number(id.slice(7))))
    else sound.play('cloth')
    return true
  }
  const place = new T.Object3D(),
    tint = new T.Color()
  function pressed(i: number) {
    return (state.treadles >> i) & 1
  }
  return {
    hit,
    after: () => time === 1,
    drag(h: Hit) {
      if (h.key !== 'shuttle' && h.key !== 'unpick' && !h.key.startsWith('finger-')) return false
      if (!held) {
        held = true
        hit(h.key)
      }
      return true
    },
    release() {
      held = false
    },
    reset(text: string) {
      state = previous = unpack(text)
      phase = 0
      time = 1
      held = false
      levers.forEach(({ spring }, i) => spring.stop(pressed(i)))
      if (matches(state)) save()
    },
    settle() {
      time = 1
      levers.forEach(({ spring }, i) => spring.stop(pressed(i)))
    },
    tick(dt: number) {
      phase += dt
      levers.forEach(({ spring }, i) => {
        spring.target = pressed(i)
        spring.advance(dt)
      })
      if (time === 1) return
      time = clamp(time + dt * 1.021, 0, 1)
      if (time === 1) sound.play('tap')
    },
    draw() {
      const last = previous.rows.length,
        now = state.rows.length
      const u = ease(time)
      shuttle.position.set(
        s.shuttleX * (side(last) * (1 - u) + side(now) * u),
        s.shuttleY,
        s.z + 0.137,
      )
      wheel.rotation.z = (last + (now - last) * u) * PI * 0.731
      levers.forEach(({ lever, plaque, spring }) => {
        lever.position.z = s.controlZ - s.throw * spring.angle
        lever.position.y = s.leversY + 0.082 * spring.angle
        plaque.material.color.setHex(spring.angle > 0.5 ? 0xe88624 : 0x82342b)
        plaque.material.emissive.setHex(spring.angle > 0.5 ? 0xd56511 : 0x110700)
      })
      const current = Math.min(time < 1 ? Math.min(last, now) : now, s.rows)
      clothPanels.forEach(({ mesh, origin, cursor, indicators }, k) => {
        let idx = 0
        for (let y = 0; y < s.rows; y++) {
          const row = state.rows[y]
          const finished = row !== undefined && y < current
          const live = now < s.rows && y === current && time === 1
          const ok = finished && cloth(row) === brocade[y]
          const indicator = indicators[y]!.material
          indicator.color.setHex(finished ? (ok ? 0x87ffc8 : 0xf85a30) : 0xaa7641)
          indicator.emissive.setHex(finished ? (ok ? 0x168d74 : 0xe21c0c) : 0x190c00)
          const pattern = k ? brocade[y]! : row !== undefined ? cloth(row) : cloth(state.treadles)
          for (let x = 0; x < s.columns; x++) {
            const raised = thread(pattern, x)
            const crossed =
              time < 1 &&
              y === current &&
              ((x - 3) * s.patch + origin[0]! - shuttle.position.x) * side(last) > 0
            const present =
              k || finished || live || (now > last ? crossed : time < 1 && y === current && !crossed)
            tint.copy(present ? yarn[Number(raised)]! : dark)
            if (!k && live) tint.multiplyScalar(1.086 + 0.084 * Math.sin(3.18 * phase))
            if (!k && !present) tint.multiplyScalar(0.617)
            mesh.setColorAt(idx, tint)
            place.position.set(
              origin[0]! + (x - 3) * s.patch,
              origin[1]! + y * s.patch,
              0.207 + (!k && raised && live ? 0.09 : 0),
            )
            place.scale.set(1, present ? 1 : 0.94, 1)
            place.updateMatrix()
            mesh.setMatrixAt(idx++, place.matrix)
          }
        }
        mesh.instanceColor!.needsUpdate = true
        mesh.instanceMatrix.needsUpdate = true
        cursor.visible = current < s.rows
        cursor.position.y = origin[1]! + s.patch * current
      })
      shade.intensity = 4.27 + Math.min(1, v.celebration) * 6
    },
  }
}
