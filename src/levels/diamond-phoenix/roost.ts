import * as T from 'three'
import { groom } from '../../world/groom'
import { skinOf } from '../../world/pelt'
import { action, cos, sin } from '../../world/craft'
import { tint, touch } from '../../world/isles/shapes'
import { journey, phase } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { rebirth } from './rebirth'
import * as rules from './rules'
import map from './layout.json' with { type: 'json' }

const colors = [0x555e86, 0xff792b, 0x12befa, 0xef3eb1]
const notes = [131, 392, 493.883, 587.33]
const point = map.nests.map((v) => new T.Vector3().fromArray(v))
const code = (k: string) => (k.startsWith('nest-') ? Number(k.slice(5)) : -1)
function paint(mat: T.MeshStandardMaterial, hue: number, lit: number) {
  mat.color.setHex(hue)
  mat.emissive.setHex(hue)
  mat.emissiveIntensity = lit
}
// One coat for each part, shared across all 25 perches and all three ages.
function down() {
  const coats = new Map<string, T.BufferGeometry[]>()
  const board: T.Mesh[] = [],
    detail: T.Mesh[] = []
  function dress(part: T.Object3D, hairs: number) {
    const source = part.getObjectByName(part.name + 'Surface')!
    let skin: T.Mesh | undefined
    source.traverse((n) => {
      if (n instanceof T.Mesh) skin = n
    })
    let layers = coats.get(part.name)
    if (!layers) {
      part.updateWorldMatrix(true, true)
      const surface = skinOf(skin!, part)
      layers = groom(
        surface,
        [hairs / 5, hairs].map((count) => ({ fur: { hairs: count, seed: count, locks: 0.028 } })),
      )
      coats.set(part.name, layers)
    }
    layers.forEach((layer, index) => {
      const feathers = new T.Mesh(layer, skin!.material)
      feathers.name = 'ChickDown'
      feathers.receiveShadow = true
      feathers.raycast = () => {}
      part.add(feathers)
      if (index) detail.push(feathers)
      else board.push(feathers)
    })
  }
  return {
    dress,
    update(camera: T.Vector3) {
      // The whole flock changes detail together, even when the camera is low.
      const distance = camera.distanceToSquared(point[map.cradle]!)
      for (const mesh of board) mesh.visible = distance < 37 ** 2
      for (const mesh of detail) mesh.visible = distance < 18 ** 2
    },
  }
}

// The artist paints three weights instead of a fixed tint. The white breast
// and the lighter feather tips stay distinct as a chick changes colour.
function plumage(shader: T.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `
    vec3 tips = mix(sqrt(diffuse),vec3(1.,.886,.651),.089);
    diffuseColor.rgb = diffuse*vColor.r*1.09 + tips*vColor.g + vec3(1.,.847,.689)*vColor.b;
    `,
  )
}

function chick(v: Visit, i: number, dress: ReturnType<typeof down>['dress']) {
  const { piece } = v.parts,
    node = new T.Group()
  node.name = 'Fledgling'
  action(node, 'nest-' + i, rules.label(i))
  v.world.root.add(node)
  const body = piece('Nestling', node)
  const head = piece('ChickHead', node)
  dress(body, 4850)
  dress(head, 12450)
  const lids = ['LidL', 'LidR'].map((name) => {
    const lid = head.getObjectByName(name)!
    return { lid, rest: lid.quaternion.clone() }
  })
  const tufts = [1, 2, 3].map((q) => piece('Tuft' + q, head))
  const arms = [-1, 1].map((s) => {
    const joint = new T.Group()
    joint.scale.x = s
    joint.position.set(0.375 * s, 0.796, -0.141)
    node.add(joint)
    return piece('Vane', joint)
  })
  const bits = tint(node, 'Bird')
  for (const m of bits) m.onBeforeCompile = plumage
  const base = 0.337 * sin(i * 1.797) + 0.089
  const offset = i * 2.39996
  const tempo = 1 + 0.117 * sin(3.71 * i)
  const fly = new T.Vector3()
  return (age: number, t: number, held: boolean, elevate: number, dest = -1, u = 0, scale = 1) => {
    node.visible = age !== 0 && scale > 0.0001
    if (!node.visible) return
    const flying = dest !== -1
    const flap = flying ? sin(Math.PI * u) : 0
    node.position.copy(point[i]!)
    node.scale.setScalar(scale)
    if (flying) {
      // Follow a pitched arc above the intervening nest. Start and land
      // upright, with a forward stroke through the middle of the flight.
      const end = point[dest]!
      const dir = fly.subVectors(end, node.position)
      const rise = 3.686 + 0.151 * Math.abs(dir.y)
      node.position.lerp(end, phase(u, 0.06, 0.944))
      node.position.y += rise * 4 * u * (1 - u)
      const angle = Math.atan2(dir.x, dir.z)
      const yaw = T.MathUtils.lerp(base, angle, phase(u, 0, 0.216))
      node.rotation.set(
        0.117 * flap - 0.194 * cos(Math.PI * u) * flap,
        yaw * (1 - phase(u, 0.8, 1)),
        0.139 * flap * sin(6.283 * u),
      )
    } else {
      node.position.y += elevate
      node.rotation.set(0, base + 0.104 * sin(1.227 * t + i), 0.017 * cos(0.943 * t + 1.461 * i))
    }
    // Stockier at dawn, taller at dusk. Keep the soles on the nest.
    const growth = age - 2
    head.scale.setScalar(1 - growth * 0.043)
    for (const wing of arms) {
      wing.scale.setScalar(1 + growth * 0.075)
      wing.rotation.set(
        -0.147 * flap,
        0,
        0.218 +
          0.082 * growth +
          0.063 * sin(t * 2.931 + i) +
          (held ? 0.51 : 0) +
          flap * (1.096 + 0.61 * cos(u * 20.416)),
      )
    }
    const clock = (v.world.still ? 0 : t) * tempo + offset
    const bob = 0.016 * sin(clock * 2.144)
    const peek = Math.tanh(3 * sin(clock * 0.682))
    head.position.set(0, 1.004 + 0.054 * growth + bob + (held ? 0.081 : 0), 0.184 + 0.033 * flap)
    head.rotation.set(
      -0.28 + 0.064 * cos(clock * 1.48) - (held ? 0.174 : 0) + 0.163 * flap,
      0.146 * peek * (1 - flap),
      (held ? 0.21 : 0.065) * sin(clock * 1.22),
      'YXZ',
    )
    const blink = v.world.still || flying ? 0 : Math.max(0, cos(clock * 1.713 + 1.2)) ** 94
    for (const { lid, rest } of lids) {
      lid.quaternion.copy(rest)
      lid.rotateX(-0.354 + blink * 2.631)
    }
    body.scale.y = 1 + 0.061 * growth + bob
    tufts.forEach((a, j) => {
      a.visible = age === j + 1
      a.rotation.x = 0.028 * sin(clock * 2.91) - 0.15 * flap
    })
    for (const m of bits) paint(m, colors[age]!, held ? 0.249 : 0.043)
  }
}
export function roost(v: Visit, sound: Song) {
  const {
    parts: { piece },
    world: { root },
  } = v
  let flare = 0,
    stir = 0,
    drag = -1
  const motion = journey(
    v,
    rules,
    (a, b) => (a.cursor === b.cursor ? 0 : 1.269),
    (a, b) => {
      if (a.cursor !== b.cursor) {
        sound.play('answer', b.cursor > a.cursor ? 659.26 : 329.63)
        flare = 1
      }
    },
    true,
  )
  action(piece('Trellis'), 'watch', 'The eyrie')
  action(piece('Landing'), 'watch', 'The eyrie')
  const switches = ['undo', 'redo'].map((k, i) => {
    const m = action(piece('Recall' + i), k, i ? 'Rising feather' : 'Returning feather')
    m.position.fromArray(i ? map.redo : map.undo)
    touch(m, new T.SphereGeometry(1.24, 12, 9), k, m.userData.label, [0, 0, 0])
    return tint(m, 'Shine')
  })
  const trail = rebirth(root)
  const rims = new T.TorusGeometry(1.036, 0.051, 6, 42).rotateX(Math.PI / 2)
  const platform = new T.CylinderGeometry(1.217, 1.179, 0.717, 16)
  const capsule = new T.SphereGeometry(0.932, 11, 8)
  const coats = down()
  const rings = point.map((position, i) => {
    const id = 'nest-' + i,
      label = rules.label(i)
    const nest = action(new T.Group(), id, label)
    root.add(nest)
    nest.position.copy(position)
    touch(nest, platform, id, label, [0, 0.061, 0])
    const top = touch(nest, capsule, id, label, [0, 0.986, 0])
    const glow = new T.Mesh(rims, new T.MeshStandardMaterial({ metalness: 0.43, roughness: 0.214 }))
    nest.add(glow)
    const aura = new T.Mesh(
      new T.CylinderGeometry(0.517, 0.934, 1.772, 24, 1, true),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { pulse: { value: 0 } },
        vertexShader: `varying vec2 here;
   void main(){here=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 here;uniform float pulse;
   void main(){
    float v=here.y;
    float a=pow(clamp(1.-v,0.,1.),2.83)*(.674+.263*sin(here.x*56.549+v*2.137+pulse));
    gl_FragColor=vec4(.417,.991,1.,a);
    #include <colorspace_fragment>
   }`,
      }),
    )
    aura.position.y = 0.881
    nest.add(aura)
    const draw = chick(v, i, coats.dress)
    return { top, glow, aura, draw }
  })
  function choose(s: rules.Flock) {
    const prior = motion.state
    if (prior === s || !motion.change(s)) {
      stir = 0.628
      sound.play('tap', 158)
      return
    }
    if (s.cursor !== prior.cursor) sound.play('flap')
    else sound.play(s.held < 0 ? 'tap' : 'chime', notes[rules.read(s)[s.held] ?? 0])
  }
  function hit(k: string) {
    if (v.ending) return
    const s = motion.state,
      i = code(k),
      recall = k === 'undo' || k === 'redo'
    if (k !== 'watch' && !recall && i < 0) return
    // The trellis invites a closer look. Playing on the board keeps the user's zoom.
    if ((k === 'watch' || v.view) && v.view !== 'cradle') v.move('aerie')
    if (recall) choose(rules.recall(s, k === 'undo' ? -1 : 1))
    else if (i >= 0) choose(rules.choose(s, i))
  }
  function dragNest(h: Hit) {
    const i = code(h.key)
    if (i < 0 || v.ending || !rules.read(motion.state)[i]) return false
    drag = i
    return true
  }
  return {
    hit,
    drag: dragNest,
    ready: motion.ready,
    settle: motion.settle,
    release(over?: () => Hit | undefined) {
      const start = drag
      drag = -1
      if (start < 0) return
      const end = code(over?.()?.key ?? '')
      if (end >= 0 && end !== start) {
        const s = motion.state
        const next = rules.fly(s, start, end)
        if (next !== s) choose(next)
      }
      v.world.invalidate()
    },
    reset(text: string) {
      flare = stir = 0
      drag = -1
      motion.reset(text)
    },
    tick(dt: number) {
      motion.tick(dt)
      flare = Math.max(0, flare - dt * 1.233)
      stir = Math.max(0, stir - dt * 2.449)
    },
    draw(t: number) {
      coats.update(v.world.camera)
      const a = motion.from,
        b = motion.to
      const moving = a.cursor !== b.cursor
      const retreat = b.cursor < a.cursor,
        earlier = retreat ? b : a,
        later = retreat ? a : b
      const birds = rules.read(earlier)
      const j = moving ? rules.flights[later.line[earlier.cursor]!]! : undefined
      const u = retreat ? 1 - motion.progress : motion.progress
      trail(j, u, v.world.still ? 0 : v.celebration)
      const held = moving ? -1 : drag >= 0 ? drag : b.held
      const open = rules.destinations(birds, held)
      const active = rules.flights.some((flight) => rules.canFly(birds, flight))
      for (let i = 0; i < rings.length; i++) {
        const { draw, top, glow, aura } = rings[i]!
        const selected = held === i
        const lit = open.includes(i)
        const age = birds[i]!
        top.visible = !!age || lit
        const rank = i === rules.cradle
        const tint = lit
          ? 0xa3ffff
          : selected
            ? open.length
              ? 0xfff4aa
              : 0xff5845
            : rank
              ? 0xff921f
              : !age
                ? 0xc3dcff
                : 0x7570a7
        const power = lit ? 2.816 : selected ? 1.736 : rank ? 1.41 : !age ? 0.874 : 0.116
        paint(glow.material, tint, power)
        glow.position.y = 0.031 + (lit ? 0.113 + 0.046 * cos(t * 4.17) : 0)
        glow.scale.setScalar(lit ? 1.107 : selected ? 1.07 : 1)
        aura.visible = lit
        aura.material.uniforms.pulse!.value = t * 1.746
        if (j && i === j.from) {
          const scale = 1 - 0.516 * Math.exp(-((u - 0.49) ** 2) * 122)
          draw(u < 0.5 ? age : (age % 3) + 1, t, false, 0, j.to, u, scale)
        } else if (j && i === j.over)
          draw(age, t, false, phase(u, 0.17, 0.471) * 1.314, -1, 0, 1 - phase(u, 0.168, 0.463))
        else draw(age, t, selected, selected ? 0.316 + 0.043 * sin(t * 2.389) + 0.109 * stir : 0)
      }
      for (const [i, pair] of switches.entries()) {
        const on = i ? b.cursor < b.line.length : b.cursor > 0
        pair.forEach(
          (m) => (m.emissiveIntensity = on ? (!active && !i ? 2.311 + sin(t * 2.613) : 1.07) : 0.013),
        )
      }
      return Math.max(flare, moving ? Math.sin(u * Math.PI) ** 7 : 0)
    },
  }
}
