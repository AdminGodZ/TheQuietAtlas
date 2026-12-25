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
import { blaze } from './hoop'
import { route, site } from './flyways'
import * as rules from './rules'
import map from './layout.json' with { type: 'json' }

const { cradle, nobody } = rules
const colors = [0xff792b, 0x12befa, 0xef3eb1, 0xe3f4ff]
const notes = [392, 493.883, 587.33, 783.99]
const gate = new T.Vector3().fromArray(map.gate)
// All nests lie on one slope, facing the stairs.
const slope = new T.Vector3(0, 0.92, 0.515).normalize()
const heart = new T.Vector3().fromArray(map.heart)
const code = (k: string) => (k.startsWith('nest-') ? Number(k.slice(5)) : -1)
function paint(mat: T.MeshStandardMaterial, hue: number, lit: number) {
  mat.color.setHex(hue)
  mat.emissive.setHex(hue)
  mat.emissiveIntensity = lit
}
// One coat for each part, shared by the whole flock.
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
        [hairs / 5, hairs].map((count) => ({
          fur: { hairs: count, seed: count, locks: 0.028 },
        })),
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
      const distance = camera.distanceToSquared(site[cradle]!)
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

interface Pose {
  bird: number
  held: boolean
  // Nothing left to wish for: eyes closed, and a hum instead of a peek.
  asleep: boolean
  size: number
  lift: number
  // Where the bird is on its way, and how hard it beats its wings.
  at: T.Vector3
  yaw?: number
  flap: number
}
function chick(v: Visit, i: number, dress: ReturnType<typeof down>['dress']) {
  const { piece } = v.parts,
    node = new T.Group()
  node.name = 'Fledgling'
  const face = action(node, 'nest-' + i, rules.label(i)).userData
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
  // Eyes, eyelids and claws lie within the shadow of the body.
  node.traverse((part) => {
    if (part instanceof T.Mesh && (part.material.name !== 'Bird' || /^Lid/.test(part.parent!.name)))
      part.castShadow = false
  })
  const bits = tint(node, 'Bird')
  for (const m of bits) m.onBeforeCompile = plumage
  const base = 0.337 * sin(i * 1.797) + 0.089
  const offset = i * 2.39996
  const tempo = 1 + 0.117 * sin(3.71 * i)
  let doze = 0
  return {
    // A bird keeps its own body from nest to nest, but answers for the nest it is in.
    perch(nest: number) {
      face.action = 'nest-' + nest
      face.label = rules.label(nest)
    },
    draw({ bird, held, asleep, size, lift, at, yaw, flap }: Pose, t: number, dt: number) {
      node.visible = bird !== nobody && size > 0.0001
      if (!node.visible) return
      const still = v.world.still
      const flying = yaw !== undefined
      doze = still ? Number(asleep) : T.MathUtils.damp(doze, Number(asleep && !flying), 5.3, dt)
      node.position.copy(at)
      node.position.y += lift
      if (flying) {
        const turn = Math.atan2(Math.sin(yaw - base), Math.cos(yaw - base))
        node.rotation.set(0.167 * flap, base + turn * Math.min(1, flap * 1.4), 0)
      } else
        node.rotation.set(0, base + 0.104 * sin(1.227 * t + i), 0.017 * cos(0.943 * t + 1.461 * i))
      // Stockier with a single plume, taller with three. Keep the soles on the nest.
      const growth = rules.plumesOf(bird) - 2
      node.scale.setScalar(size * (1 + 0.047 * growth))
      const clock = (still ? 0 : t) * tempo + offset
      const beat = cos(t * 23.7 + offset)
      for (const wing of arms) {
        wing.scale.setScalar(1 + growth * 0.075)
        wing.rotation.set(
          -0.147 * flap,
          0,
          0.218 +
            0.082 * growth +
            0.063 * sin(t * 2.931 + i) * (1 - doze) +
            (held ? 0.51 : 0) +
            flap * (0.83 + 0.57 * beat),
        )
      }
      const bob = 0.016 * sin(clock * (2.144 - 0.8 * doze))
      const peek = Math.tanh(3 * sin(clock * 0.682)) * (1 - doze)
      head.position.set(
        0,
        1.004 + 0.054 * growth + bob + (held ? 0.081 : 0) - 0.027 * doze,
        0.184 + 0.033 * flap,
      )
      head.rotation.set(
        -0.28 +
          0.064 * cos(clock * 1.48) -
          (held ? 0.174 : 0) +
          0.163 * flap +
          0.247 * doze * (held ? 0.2 : 1),
        0.146 * peek * (1 - flap),
        (held ? 0.21 : 0.065) * sin(clock * 1.22) * (1 - 0.6 * doze),
        'YXZ',
      )
      const blink = still || flying ? 0 : Math.max(0, cos(clock * 1.713 + 1.2)) ** 94
      const shut = Math.max(blink, held ? 0 : doze)
      for (const { lid, rest } of lids) {
        lid.quaternion.copy(rest)
        lid.rotateX(-0.354 + shut * 2.631)
      }
      body.scale.y = 1 + 0.061 * growth + bob
      tufts.forEach((a, j) => {
        a.visible = j === growth + 1
        a.scale.setScalar(1.17)
        a.rotation.x = 0.028 * sin(clock * 2.91) - 0.15 * flap
      })
      const special = rules.coatOf(bird) === rules.royal ? 0.17 + 0.05 * sin(clock * 2.3) : 0
      const glow = 0.031 + 0.037 * (growth + 1) + special
      for (const m of bits) paint(m, colors[rules.coatOf(bird)]!, held ? 0.249 : glow)
    },
  }
}

const awake = (s: rules.Flock) => Math.min(s.act, rules.acts - 1)
// Which bird goes where between two states, and along which garland.
function voyage(a: rules.Flock, b: rules.Flock) {
  const from = rules.read(a),
    to = rules.read(b)
  if (a === b || (a.act === b.act && from.every((bird, i) => bird === to[i]))) return
  const way = rules.between(a, b)
  if (way) {
    const paths = site.map((_, i) =>
      rules.wreaths(a.act)[way.wreath]!.includes(i) ? route(a.act, way, i) : undefined,
    )
    return { way, paths, ends: paths.map((path, i) => path?.to ?? i) }
  }
  // Everybody finds the nearest nest that is waiting for a bird like them.
  const free = new Set(site.keys())
  const ends = site.map((_, i) => i)
  const claim = (i: number, options: number[]) => {
    const near = (j: number) => site[i]!.distanceToSquared(site[j]!)
    const best = options.reduce((x, y) => (near(y) < near(x) ? y : x))
    ends[i] = best
    free.delete(best)
  }
  for (const [i, bird] of from.entries()) if (bird === to[i]) claim(i, [i])
  for (const [i, bird] of from.entries()) {
    if (bird === to[i]) continue
    const options = [...free]
    const twins = options.filter((j) => to[j] === bird)
    const cousins = options.filter((j) => rules.coatOf(to[j]!) === rules.coatOf(bird))
    claim(i, twins.length ? twins : cousins.length ? cousins : options)
  }
  return { way, paths: [], ends }
}
type Voyage = ReturnType<typeof voyage>
const journeyTime = (trip: Voyage) =>
  !trip ? 0 : trip.way ? 0.263 + 0.189 * Math.abs(trip.way.steps) ** 0.91 : 1.43

export function roost(v: Visit, sound: Song) {
  const {
    parts: { piece },
    world: { root },
  } = v
  let flare = 0,
    stir = 0,
    burn = 0,
    queued = 0,
    // Seconds since the island last woke a little further.
    wake = Infinity
  let grip: { offset: T.Vector3; last: T.Vector3; hand: T.Vector3; open: boolean } | undefined
  let trip: Voyage,
    ends: [rules.Flock?, rules.Flock?] = []
  // The body in every nest, by state. A merged state can replace the one a
  // flight was started with, so bodies belong to states and not to flights.
  let bodies = new WeakMap<rules.Flock, number[]>()
  const everyone = site.map((_, i) => i)
  const inside = (s: rules.Flock) => bodies.get(s) ?? everyone
  const happy = (s: rules.Flock) =>
    rules.read(s).filter((_, i, birds) => rules.content(awake(s), birds, i)).length
  const motion = journey(
    v,
    rules,
    (a, b) => journeyTime(voyage(a, b)),
    (a, b) => {
      const path = voyage(a, b)
      if (!path) return
      queued = Math.max(0, queued - 1)
      if (a.act !== b.act) {
        wake = 0
        flare = 1
        if (!rules.complete(b)) {
          sound.play('voice', b.act === 1 ? 418 : 523)
          v.gust(1.1)
        }
      } else if (happy(b) > happy(a)) {
        flare = Math.max(flare, 0.38)
        sound.play('answer', 392 * 2 ** ((happy(b) % 12) / 12))
      }
    },
    true,
  )
  for (const name of ['Trellis', 'Garland', 'Landing']) action(piece(name), 'watch', 'The eyrie')
  const stones = ['Hoop', 'Hoopstand'].flatMap((name) =>
    tint(action(piece(name), 'watch', 'Gilded hoop'), 'Shine'),
  )
  const switches = ['undo', 'redo'].map((k, i) => {
    const m = action(piece('Recall' + i), k, i ? 'Rising feather' : 'Returning feather')
    m.position.fromArray(i ? map.redo : map.undo)
    touch(m, new T.SphereGeometry(1.24, 12, 9), k, m.userData.label, [0, 0, 0])
    return tint(m, 'Shine')
  })
  const egg = action(new T.Group(), 'nest-' + cradle, rules.label(cradle))
  egg.name = 'Royal egg'
  egg.position.copy(site[cradle]!)
  root.add(egg)
  const cup = piece('EggCup', egg),
    cap = piece('EggCap', egg)
  const pips = tint(egg, 'Shine')
  const trail = rebirth(root)
  const fire = blaze(root)
  const rims = new T.TorusGeometry(1.049, 0.069, 7, 42).rotateX(Math.PI / 2)
  const platform = new T.CylinderGeometry(1.217, 1.179, 0.717, 16)
  const capsule = new T.SphereGeometry(0.932, 11, 8)
  const beam = new T.CylinderGeometry(0.517, 0.934, 1.772, 24, 1, true)
  const coats = down()
  const flock = site.map((_, i) => chick(v, i, coats.dress))
  const rings = site.map((position, i) => {
    const id = 'nest-' + i,
      label = rules.label(i)
    const nest = action(new T.Group(), id, label)
    root.add(nest)
    nest.position.copy(position)
    touch(nest, platform, id, label, [0, 0.061, 0])
    touch(nest, capsule, id, label, [0, 0.986, 0])
    const glow = new T.Mesh(rims, new T.MeshStandardMaterial({ metalness: 0.43, roughness: 0.214 }))
    nest.add(glow)
    const aura = new T.Mesh(
      beam,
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
    gl_FragColor=vec4(.71,.963,1.,a);
    #include <colorspace_fragment>
   }`,
      }),
    )
    aura.position.y = 0.881
    aura.raycast = () => {}
    nest.add(aura)
    return { glow, aura, warmth: 0 }
  })

  function refuse() {
    stir = 0.628
    sound.play('tap', 158)
  }
  function choose(s: rules.Flock, quiet = false) {
    const prior = motion.state
    const path = prior === s ? undefined : voyage(prior, s)
    if (prior === s || !motion.change(s)) {
      if (!quiet) refuse()
      return false
    }
    const before = inside(prior)
    const after = before.slice()
    path?.ends.forEach((to, from) => (after[to] = before[from]!))
    bodies.set(s, after)
    if (path) {
      if (!v.world.still) queued++
      sound.play('flap')
    } else if (!quiet)
      sound.play(s.held < 0 ? 'tap' : 'chime', notes[rules.coatOf(rules.read(s)[s.held] ?? 0)])
    return true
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
  // Take a bird by the wing and lead it from nest to nest along its garland.
  const spot = new T.Vector3(),
    ahead = new T.Vector3(),
    behind = new T.Vector3()
  function drag(h: Hit) {
    const nest = code(h.key)
    if (nest < 0 || v.ending) return false
    // The bird has flown out of the hand. Wait for a new touch.
    if (grip && !grip.open) return true
    if (!grip) {
      if (rules.read(motion.state)[nest] === nobody) return false
      const offset = h.point.clone().sub(site[nest]!)
      grip = { offset, last: site[nest]!.clone(), hand: site[nest]!.clone(), open: true }
      if (motion.state.held !== nest) choose(rules.hold(motion.state, nest))
      else choose(rules.hold(rules.hold(motion.state, -1), nest), true)
    }
    if (h.target) grip.hand.copy(h.target).sub(grip.offset)
    follow(6)
    v.world.invalidate()
    return true
  }
  // Visit every nest the hand has passed, even if the wings are slower.
  function follow(limit: number) {
    if (!grip?.open) return
    const { last, hand } = grip
    const span = Math.ceil(last.distanceTo(hand) / 0.4)
    const start = last.clone()
    for (let i = 1; i <= span; i++) {
      if (queued >= limit) return
      spot.lerpVectors(start, hand, i / span)
      last.copy(spot)
      const next = rules.destinations(motion.state).find((to) => site[to]!.distanceTo(spot) < 1.471)
      if (next === undefined) continue
      const { act } = motion.state
      choose(rules.lead(motion.state, next), true)
      // The island has just woken. Let go and look.
      if (motion.state.act !== act) {
        grip.open = false
        return
      }
    }
  }
  return {
    hit,
    drag,
    ready: motion.ready,
    normal: (key: string) => (code(key) < 0 ? undefined : slope),
    settle() {
      queued = 0
      motion.settle()
    },
    release() {
      if (!grip) return
      follow(9)
      grip = undefined
      if (motion.state.held >= 0) choose(rules.hold(motion.state, -1), true)
      v.world.invalidate()
    },
    reset(text: string) {
      flare = stir = burn = queued = 0
      wake = Infinity
      grip = undefined
      bodies = new WeakMap()
      motion.reset(text)
    },
    tick(dt: number) {
      motion.tick(dt * (1 + 0.71 * Math.max(0, queued - 1)))
      follow(6)
      flare = Math.max(0, flare - dt * 1.233)
      stir = Math.max(0, stir - dt * 2.449)
      burn = Math.max(0, burn - dt * 2.17)
      wake += dt
    },
    draw(t: number, dt: number) {
      coats.update(v.world.camera)
      const { still } = v.world
      const a = motion.from,
        b = motion.to
      if (ends[0] !== a || ends[1] !== b) {
        ends = [a, b]
        trip = voyage(a, b)
      }
      const u = motion.progress
      const now = trip ? a : b
      const birds = rules.read(now)
      const act = awake(now)
      const ease = trip?.way
        ? T.MathUtils.lerp(u, phase(u, 0, 1), 1 / Math.abs(trip.way.steps))
        : phase(u, 0, 1)
      const since = still ? Infinity : wake
      const dawning = trip ? 0 : Math.max(0, 1 - since / 2.9)
      const held = trip ? -1 : b.held
      const open = trip ? [] : rules.destinations(b)
      const who = inside(now)

      // The egg stirs as the flock settles, and hatches once.
      const calm = birds.filter((_, i) => rules.content(act, birds, i)).length / rules.homes.length
      const hatching = act === 2 && !trip && now.act === 2 && now.cursor === 0 && since < 1.9
      egg.visible = act < 2 || hatching
      if (egg.visible) {
        const shake = hatching ? 1.7 * phase(since, 0, 0.8) : 0.13 * calm ** 4 + stir * 0.31
        const burst = hatching ? phase(since, 0.83, 1.7) : 0
        egg.rotation.set(0.074 * shake * sin(t * 21.3), 0.217, 0.091 * shake * sin(t * 25.7 + 1))
        cup.scale.setScalar(Math.max(0.001, 1 - burst))
        cap.scale.setScalar(Math.max(0.001, 1 - burst))
        cap.position.set(0.21 * burst, 1.93 * burst, -0.86 * burst)
        cap.rotation.x = -2.14 * burst
        for (const m of pips)
          paint(m, 0xffc66b, 0.05 + 0.83 * calm ** 1.6 + (hatching ? 1.4 : 0.9 * dawning))
      }

      let through: { u: number; way: number } | undefined
      for (let i = 0; i < site.length; i++) {
        const body = flock[who[i]!]!
        const path = trip?.paths[i]
        const end = trip?.ends[i] ?? i
        let bird = birds[i]!
        body.perch(trip ? end : i)
        const pose: Pose = {
          bird,
          held: held === i,
          asleep: !trip && held !== i && !dawning && rules.content(act, birds, i),
          size: i === cradle && hatching ? phase(since, 1.03, 1.76) : 1,
          lift: held === i ? 0.316 + 0.043 * sin(t * 2.389) + 0.109 * stir : 0,
          at: spot.copy(site[i]!),
          flap: 0,
        }
        if (path && bird !== nobody) {
          path.fly(Math.min(1, ease + 0.004), ahead)
          path.fly(ease, spot)
          path.fly(Math.max(0, ease - 0.004), behind)
          pose.yaw = Math.atan2(ahead.x - behind.x, ahead.z - behind.z)
          const steps = Math.abs(trip!.way!.steps)
          pose.flap = sin(Math.PI * Math.min(0.5, Math.min(ease, 1 - ease) * steps))
          if (act > 0) {
            const rounds = path.rounds(ease)
            bird = rules.coatOf(bird) * 3 + (((((bird % 3) + rounds) % 3) + 3) % 3)
            pose.bird = bird
            const near = spot.distanceTo(gate) - 0.7
            if (near < 1.6 && path.rounds(1)) through = { u: ease * steps, way: trip!.way!.steps }
            if (rounds && !path.rounds(Math.max(0, ease - 0.05))) burn = 1
          }
        } else if (trip && end !== i) {
          // Back to the morning: high arcs, each bird straight to its place.
          const go = phase(u, 0.13 * ((i * 0.618) % 1), 0.87 + 0.13 * ((i * 0.618) % 1))
          spot.lerp(site[end]!, go)
          spot.y += sin(Math.PI * go) * (2.1 + 1.9 * ((i * 0.382) % 1))
          pose.yaw = Math.atan2(site[end]!.x - site[i]!.x, site[end]!.z - site[i]!.z)
          pose.flap = sin(Math.PI * go)
          if (go > 0.5) pose.bird = rules.read(b)[end]!
        }
        body.draw(pose, t, dt)
      }

      for (const [i, ring] of rings.entries()) {
        const { glow, aura } = ring
        const selected = held === i
        const lit = open.includes(i)
        const bird = birds[i]!
        const settled = !trip?.paths[i] && rules.settled(birds, i)
        const plumes = bird === nobody ? 0 : rules.plumesOf(bird)
        // Each nest brightens for its own colour, and again for every plume that counts.
        const full = settled ? (act === 0 ? 1 : [0, 0.31, 0.56, 1][plumes]!) : 0
        ring.warmth = still ? full : T.MathUtils.damp(ring.warmth, full, 7.1, dt)
        const { warmth } = ring
        const hue = selected ? 0xfff4aa : colors[i === cradle ? rules.royal : rules.homes[i]!]!
        paint(
          glow.material,
          hue,
          selected
            ? 1.736
            : 0.27 + 2.13 * warmth + (lit ? 1.31 + 0.4 * sin(t * 4.17) : 0) + 1.3 * dawning,
        )
        glow.position.y = 0.031 + (lit ? 0.113 + 0.046 * cos(t * 4.17) : 0)
        glow.scale.setScalar(lit ? 1.107 : selected ? 1.07 : 1 + 0.02 * warmth)
        aura.visible = lit
        aura.material.uniforms.pulse!.value = t * 1.746
      }

      const lit =
        act === 0 ? 0 : act === 1 && !trip && now.cursor === 0 ? phase(since, 0.6, 2.1) : 1
      fire(t, lit, still ? 0 : burn)
      for (const m of stones) paint(m, act === 0 ? 0x8fa0c4 : 0xff9d3c, 0.04 + 0.91 * lit + burn)
      const party = v.celebration
      if (still) trail.rest()
      else if (party > 0) trail.long(site[cradle]!, heart, party)
      else if (since < 4.06 && !trip && now.act > 0 && !rules.complete(now))
        trail.long(site[cradle]!, now.act === 1 ? gate : heart, since)
      else if (through && lit) {
        const [near, far] = map.hoop.map((i) => site[i]!) as [T.Vector3, T.Vector3]
        const share = through.u % 1
        trail.short(through.way > 0 ? near : far, through.way > 0 ? far : near, share)
      } else trail.rest()

      for (const [i, pair] of switches.entries()) {
        const on = i ? b.cursor < b.line.length : b.cursor > 0
        for (const m of pair) m.emissiveIntensity = on ? 1.07 : 0.013
      }
      return Math.max(flare, 0.31 * dawning) + 0.07 * act
    },
  }
}
