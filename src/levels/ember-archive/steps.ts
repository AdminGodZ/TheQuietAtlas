import * as T from 'three'
import { action, cos, sin, tau, v, PI, sequence } from '../../world/craft'
import { hearths, noiseMap, skyTime } from '../../world/materials'
import { hinge } from '../../world/isles/motion'
import { lamp, tint, touch } from '../../world/isles/shapes'
import { clamp } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { guardian } from './guardian'
import { heatMap } from './glass'
import { gateX, route } from './flow'
import { highest, s, top } from './shore'
import { complete, land, names, open, pack, recall, unpack, type Pours } from './rules'

const { trough } = s
const pace = 4.7 // metres per second for the front of a pour
const ease = (x: number) => x * x * (3 - 2 * x)
const warm = new T.Color(0xff8a2b)

const across = 11,
  along = 330
function stream() {
  const n = across * along
  const attribute = (size: number) =>
    new T.BufferAttribute(new Float32Array(n * size), size).setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  const at = attribute(3),
    lift = attribute(3),
    uv = attribute(2)
  geometry.setAttribute('position', at)
  geometry.setAttribute('lift', lift)
  geometry.setAttribute('uv', uv)
  const index: number[] = []
  for (let j = 1; j < along; j++)
    for (let i = 1; i < across; i++) {
      const a = (j - 1) * across + i,
        b = j * across + i
      index.push(a - 1, a, b, b, b - 1, a - 1)
    }
  geometry.setIndex(index)
  const uniforms = {
    time: skyTime,
    grain: { value: noiseMap },
    fire: { value: 0.6 },
    front: { value: 0 },
    tail: { value: 0 },
  }
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 lift;uniform float front,tail,time;varying vec2 p;varying vec3 n,site;
      void main(){
        p=uv;
        float head=smoothstep(.0,.42,front-uv.y-.19*uv.x*uv.x);
        float thin=smoothstep(.0,.9,uv.y-tail);
        float rip=.12*sin(23.*(uv.y-time*3.7)+5.*uv.x)+.08*sin(41.*(uv.y-time*3.1)-9.*uv.x);
        site=position+lift*head*thin*(1.+rip);
        n=normalize(lift+vec3(0.,.02,0.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
      }`,
      fragmentShader:
        `uniform float front,tail;` +
        heatMap +
        `varying vec2 p;varying vec3 n,site;
      void main(){
        float torn=.09*(texture2D(grain,vec2(p.x*.31,p.y*.21)).g-.5);
        float head=front-p.y-.19*p.x*p.x+torn;
        if(head<0.||p.y<tail+.3*p.x*p.x+torn)discard;
        float shore=abs(p.x)+1.4*torn;
        if(shore>.985)discard;
        vec2 q=vec2(p.x*.29,(p.y-time*1.9)*.34);
        vec3 col=magmaColor(q,.31*smoothstep(.2,3.,head));
        float crust=smoothstep(.71,.97,shore);
        col=mix(col,vec3(1.31,.17,.012),crust*.74);
        col+=vec3(2.4,1.31,.29)*exp(-7.*head);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Running lava'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.raycast = () => {}
  // Lay the sheet along the route and return where it reaches each column.
  function lay({ beads, reached }: ReturnType<typeof route>) {
    const curve = new T.CatmullRomCurve3(
      beads.map((b) => b.p),
      false,
      'centripetal',
    )
    const p = v(),
      last = v(),
      way = v(0, 0, 1),
      tangent = v(),
      side = v(),
      up = v()
    let length = 0
    const marks: number[] = []
    for (let j = 0; j < along; j++) {
      const u = j / (along - 1),
        k = u * (beads.length - 1),
        i = Math.min(beads.length - 2, Math.floor(k))
      curve.getPoint(u, p)
      curve.getTangent(u, tangent)
      if (j) length += p.distanceTo(last)
      last.copy(p)
      // A falling sheet keeps facing the way it was running before the edge.
      if (Math.hypot(tangent.x, tangent.z) > 0.22) way.set(tangent.x, 0, tangent.z).normalize()
      side.set(way.z, 0, -way.x)
      up.crossVectors(tangent, side).normalize()
      const w = T.MathUtils.lerp(beads[i]!.w, beads[i + 1]!.w, k - i)
      const wide = w * (1 + 0.09 * sin(length * 5.3) + 0.06 * sin(length * 11.7 + 1.3))
      for (let c = 0; c < across; c++) {
        const x = (2 * c) / (across - 1) - 1,
          dome = Math.sqrt(1 - 0.94 * x * x)
        const m = j * across + c
        at.setXYZ(m, p.x + side.x * wide * x, p.y - 0.035, p.z + side.z * wide * x)
        lift.setXYZ(m, up.x * 0.088 * dome, up.y * 0.088 * dome, up.z * 0.088 * dome)
        uv.setXY(m, x, length)
      }
      reached.forEach((bead, m) => {
        if (marks[m] === undefined && k >= bead - 1e-6) marks[m] = length
      })
    }
    at.needsUpdate = lift.needsUpdate = uv.needsUpdate = true
    marks[reached.length - 1] = length
    return { length, marks }
  }
  return { mesh, uniforms, lay }
}

// Fold the packed 16-bit positions out before placing copies of a model.
function cast(model: T.Object3D) {
  model.updateMatrixWorld(true)
  let found: T.Mesh | undefined
  model.traverse((o) => {
    if (o instanceof T.Mesh) found ??= o
  })
  const source = found!.geometry as T.BufferGeometry
  const geometry = new T.BufferGeometry().setIndex(source.index)
  for (const [name, a] of Object.entries(source.attributes)) {
    const flat = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < a.itemSize; k++) flat[i * a.itemSize + k] = a.getComponent(i, k)
    geometry.setAttribute(name, new T.BufferAttribute(flat, a.itemSize))
  }
  const place = model.matrixWorld.clone().invert().multiply(found!.matrixWorld)
  return { geometry: geometry.applyMatrix4(place), material: found!.material as T.MeshStandardMaterial }
}

const room = s.heights.reduce((n, h) => n + highest - h, 0)
// Everything the lava left behind. One layer per column and pour.
function crusts(visit: Visit) {
  const stock = visit.world.root.children.length
  const models = [0, 1].map((i) => {
    const model = visit.parts.piece('Crust' + i)
    visit.world.root.remove(model)
    return cast(model)
  })
  if (visit.world.root.children.length !== stock) throw Error('Crust models left behind')
  const material = models[0]!.material.clone()
  material.onBeforeCompile = (p) => {
    p.uniforms.grain = { value: noiseMap }
    p.vertexShader =
      'attribute float heat;varying float hot;varying vec3 here;\n' +
      p.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhot=heat;here=position+vec3(instanceMatrix[3].x,0.,instanceMatrix[3].z);',
      )
    p.fragmentShader =
      'uniform sampler2D grain;varying float hot;varying vec3 here;\n' +
      p.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec2 q=here.xz*.63+here.y*vec2(.41,.77);
        float a=texture2D(grain,q).r*.62+texture2D(grain,q*2.3+.2).g*.38;
        float crack=1.-smoothstep(.0,.03+.05*hot,abs(a-.5));
        float seam=1.-smoothstep(.0,.075,here.y);
        float blaze=clamp(hot,0.,1.);
        float rope=smoothstep(.34,.61,a+.12*sin(9.*here.x+4.*a));
        vec3 melt=mix(vec3(1.13,.071,.006),vec3(2.31,.62,.053),blaze*blaze*(.25+.75*a));
        outgoingLight+=melt*(pow(blaze,3.)*(.09+.93*rope)+crack*blaze*.93+seam*(.13+.71*blaze));
        #include <opaque_fragment>`,
      )
  }
  material.customProgramCacheKey = () => 'ember-crust'
  const meshes = models.map(({ geometry }) => {
    geometry.setAttribute(
      'heat',
      new T.InstancedBufferAttribute(new Float32Array(room), 1).setUsage(T.DynamicDrawUsage),
    )
    const mesh = new T.InstancedMesh(geometry, material, room)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count = 0
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.name = 'Lava crust'
    mesh.raycast = () => {}
    visit.world.root.add(mesh)
    return mesh
  })
  // Reserve the colours up front so the first pour needs no new shader.
  for (const mesh of meshes) mesh.setColorAt(0, new T.Color(0xffffff))
  const pose = new T.Object3D()
  const shades = Array.from({ length: highest + 1 }, (_, k) =>
    new T.Color(0x6f86a8).lerp(new T.Color(0xffd9bd), k / highest).multiplyScalar(0.62 + (1.35 * k) / highest),
  )
  return (layers: Iterable<Layer>) => {
    const used = [0, 0]
    for (const a of layers) {
      if (a.grown <= 0.001) continue
      const kind = (a.cell * 5 + a.level * 3) % 2,
        mesh = meshes[kind]!,
        i = used[kind]!++
      const [x, y, z] = top(a.cell, a.level)
      pose.position.set(x, y, z)
      pose.rotation.y = (((a.cell * 7 + a.level * 2) % 6) * PI) / 3
      const spread = 0.8 + 0.2 * Math.min(1, a.grown * 1.7)
      pose.scale.set(spread, Math.max(0.02, a.grown), spread)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, shades[a.level + 1]!)
      mesh.geometry.getAttribute('heat').setX(i, a.heat)
    }
    meshes.forEach((mesh, i) => {
      mesh.count = used[i]!
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.geometry.getAttribute('heat').needsUpdate = true
    })
  }
}

type Layer = { cell: number; level: number; grown: number; heat: number }

// Three tongues of fire share one shape and one program.
function blaze(parent: T.Object3D) {
  const heat = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { clock: skyTime, grain: { value: noiseMap }, heat },
    vertexShader: `uniform float clock,heat;varying vec2 p;varying float salt;
     void main(){
       salt=instanceMatrix[0].w;p=uv;
       float y=position.y;
       vec3 q=position;
       q.xz*=1.-.79*pow(y,.8);
       q.x+=.2*y*y*sin(6.9*clock+5.*y+salt);
       q.z+=.14*y*sin(6.1*clock-6.*y+salt*2.);
       q.y*=heat*(1.+.21*sin(5.1*clock+salt));
       mat4 m=instanceMatrix;m[0].w=0.;
       gl_Position=projectionMatrix*modelViewMatrix*m*vec4(q,1.);
     }`,
    fragmentShader: `uniform float clock,heat;uniform sampler2D grain;varying vec2 p;varying float salt;
     void main(){
       float f=texture2D(grain,p*vec2(.61,.83)+vec2(salt,clock*-.53)).r;
       float y=p.y+.38*(.7-f);
       vec3 col=mix(vec3(4.1,1.73,.29),vec3(2.4,.19,.014),smoothstep(.13,.87,y));
       gl_FragColor=vec4(col,min(1.,heat)*(1.-smoothstep(.12,.98,y))*(.4+.46*f));
       #include <colorspace_fragment>
     }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const body = new T.CylinderGeometry(0.04, 0.3, 1, 11, 14, true).translate(0, 0.5, 0)
  const tongues = new T.InstancedMesh(body, material, 9)
  const r = sequence(921)
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      d = j ? 0.13 + 0.2 * r() : 0
    const m = new T.Matrix4().makeScale(0.5 + 0.25 * r(), 1.19 - 1.7 * d + 0.24 * r(), 0.5 + 0.2 * r())
    m.setPosition(d * cos(a), 0.05, d * sin(a))
    m.elements[3] = tau * r()
    tongues.setMatrixAt(j, m)
  }
  tongues.frustumCulled = false
  tongues.raycast = () => {}
  tongues.name = 'Bowl fire'
  tongues.renderOrder = 4
  parent.add(tongues)
  return (power: number) => {
    heat.value = power
    tongues.visible = power > 0.01
  }
}

export function causeway(visit: Visit, sound: Song, dragon: ReturnType<typeof guardian>) {
  const { world, parts } = visit,
    { root } = world,
    { piece } = parts
  action(piece('Causeway'), 'steps', 'Basalt steps')
  action(piece('Channel'), 'steps', 'Lava channel')
  action(piece('Warhorn'), 'horn', 'Dragon horn')
  touch(root, new T.SphereGeometry(0.67, 14, 9), 'horn', 'Dragon horn', [
    s.horn[0]!,
    s.horn[1]! + 0.17,
    s.horn[2]!,
  ])
  const uniforms = { time: skyTime, grain: { value: noiseMap }, fire: { value: 0.5 } }
  const feed = new T.Mesh(
    (() => {
      const line = [
        [-2.62, trough.y + 0.84],
        [-2.3, trough.y + 0.79],
        [-1.87, trough.y + 0.62],
        [-1.32, trough.y + 0.37],
        [-0.94, trough.y + 0.17],
        [trough.from, trough.y + 0.12],
        [trough.to - 0.02, trough.y + 0.1],
      ] as const
      const at: number[] = [],
        tri: number[] = [],
        tex: number[] = []
      let d = 0
      const n = 90
      const curve = new T.CatmullRomCurve3(
        line.map(([x, y]) => v(x, y, trough.z)),
        false,
        'centripetal',
      )
      const points = curve.getSpacedPoints(n)
      points.forEach((p, j) => {
        if (j) d += p.distanceTo(points[j - 1]!)
        for (const e of [-1, 1]) {
          at.push(p.x, p.y, trough.z + 0.265 * e)
          tex.push(e, d)
        }
        if (j) {
          const a = 2 * j - 2
          tri.push(a, a + 1, a + 3, a + 3, a + 2, a)
        }
      })
      const geometry = new T.BufferGeometry().setIndex(tri)
      geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
      return geometry
    })(),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        heatMap +
        `varying vec2 p;
        void main(){
          vec3 col=magmaColor(vec2(p.x*.17,(p.y-time*.83)*.41),.19);
          col=mix(col,vec3(1.19,.13,.01),smoothstep(.62,1.,abs(p.x))*.8);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  feed.name = 'Lava channel'
  feed.userData.studioWater = 0xff7121
  feed.userData.studioGlow = true
  action(feed, 'steps', 'Lava channel')
  root.add(feed)
  const gates = names.map((label, i) => {
    const id = 'sluice-' + i,
      x = gateX[i]!
    const blade = action(piece('Sluice'), id, label)
    blade.position.set(x, trough.y - 0.015, trough.z + 0.355)
    const wheel = action(piece('Valve'), id, label)
    wheel.position.set(x, trough.y + 0.7, trough.z + 0.66)
    touch(root, new T.BoxGeometry(0.86, 1.36, 0.6), id, label, [x, trough.y + 0.36, trough.z + 0.62])
    return { blade, wheel, turn: hinge(0, 1.08, 0, 15, 90) }
  })
  const run = stream()
  root.add(run.mesh)
  const showCrust = crusts(visit)
  const bowls = s.bowls.map((cell) => {
    const frame = action(piece('Brazier'), 'steps', 'Fire bowl')
    const beads = tint(frame, 'Opal')
    const cold = beads.map((m) => ({ color: m.color.clone(), glow: m.emissive.clone() }))
    const flame = blaze(frame)
    const light = lamp(root, top(cell, 0), 0xff7a26, 0, 4.9)
    return { cell, frame, beads, cold, flame, light, power: 0 }
  })
  const glow = lamp(root, [0, 0, 0], 0xff5a17, 0, 5.6)
  const count = 74,
    r = sequence(4417)
  const sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial(),
    count,
  )
  const seeds = Array.from({ length: count }, (_, i) => {
    sparks.setColorAt(i, new T.Color(i % 3 ? 0xff6a1b : 0xffd283).multiplyScalar(2.1))
    return { from: r(), late: r(), x: r() - 0.5, z: r() - 0.5, arc: 0.6 + 1.7 * r(), size: 0.021 + 0.034 * r() }
  })
  sparks.name = 'Drawn embers'
  sparks.frustumCulled = false
  sparks.raycast = () => {}
  sparks.visible = false
  root.add(sparks)

  let state: Pours = [],
    layers: Layer[] = [],
    leaving: Layer[] = [],
    lit = s.bowls.map(() => false)
  // A pour in progress. The land already counts it; this only shows it.
  let flow:
    | { gate: number; t: number; length: number; marks: number[]; fresh: Layer[]; bowl: number; caught: boolean }
    | undefined
  let breath = Infinity
  const shift = v(),
    maw = v()

  function rebuild() {
    layers = []
    const at = land(state)!
    const height = s.heights.slice()
    at.pours.forEach(({ path }, i) => {
      for (const cell of path.slice(1))
        layers.push({ cell, level: height[cell]!++, grown: 1, heat: i === at.pours.length - 1 ? 0.2 : 0 })
    })
    lit = at.lit
  }
  function finish() {
    if (flow) {
      for (const a of flow.fresh) {
        a.grown = 1
        a.heat = Math.max(a.heat, 0.2)
      }
      flow = undefined
    }
    run.mesh.visible = false
    lit = land(state)!.lit
  }
  function save() {
    visit.save(pack(state), complete(state) ? pack(state, true) : '')
  }
  function release(i: number) {
    const next = open(state, i)
    if (next === state) {
      // The column below is walled in. The wheel gives a little and falls back.
      gates[i]!.turn.p.push(3.1)
      sound.play('strike')
      return
    }
    finish()
    for (const a of layers) a.heat = Math.min(a.heat, 0.05)
    const before = land(state)!
    state = next
    const at = land(state)!,
      { path, bowl } = at.pours.at(-1)!
    const { length, marks } = run.lay(route(i, path, before.heights))
    const fresh = path
      .slice(1)
      .map((cell) => ({ cell, level: before.heights[cell]!, grown: 0, heat: 1.15 }))
    layers.push(...fresh)
    flow = { gate: i, t: 0, length, marks: marks.slice(1), fresh, bowl, caught: false }
    sound.play('valve')
    if (world.still) finish()
    save()
  }
  function inhale() {
    dragon.throat.toggle()
    visit.gust()
    sound.play('horn')
    if (!state.length || complete(state)) return
    finish()
    const { path } = land(state)!.pours.at(-1)!
    state = recall(state)
    leaving = layers.splice(layers.length - path.length + 1).map((a) => ({ ...a, heat: 1.2 }))
    lit = land(state)!.lit
    for (const a of layers.slice(-(land(state)!.pours.at(-1)?.path.length ?? 1) + 1)) a.heat = 0.2
    breath = 0
    dragon.throat.p.target = 0.41
    if (world.still) settle()
    save()
  }
  function settle() {
    finish()
    rebuild()
    leaving = []
    breath = Infinity
    gates.forEach((a) => a.turn.settle())
    bowls.forEach((b, i) => (b.power = Number(lit[i])))
  }
  return {
    reset(text: string) {
      state = unpack(text)
      flow = undefined
      leaving = []
      breath = Infinity
      gates.forEach((a) => a.turn.reset())
      settle()
      if (complete(state)) save()
    },
    settle,
    after: () => !flow && bowls.every((b, i) => Math.abs(b.power - Number(lit[i])) < 0.05),
    hit(key: string) {
      if (key === 'horn' || key === 'dragon') {
        if (visit.ending) return false
        if (key === 'horn') visit.move('steps')
        inhale()
        return true
      }
      if (!key.startsWith('sluice-')) return false
      visit.move('steps')
      if (!visit.ending) release(Number(key.slice(7)))
      return true
    },
    tick(dt: number) {
      if (flow) {
        flow.t += dt
        const front = pace * Math.max(0, flow.t - 0.24),
          tail = pace * 1.24 * (flow.t - 0.24 - flow.length / pace - 0.16)
        flow.fresh.forEach((a, j) => {
          // Lava stands on a column for a moment, then rises into a crust.
          const age = (tail - flow!.marks[j]! + 1.1) / (pace * 0.94)
          a.grown = ease(clamp(age, 0, 1))
          a.heat = 1.15
        })
        gates[flow.gate]!.turn.p.target = tail > -0.5 ? 0 : 1
        if (!flow.caught && front > flow.length) {
          flow.caught = true
          sound.play(flow.bowl < 0 ? 'steam' : 'ignition')
          if (flow.bowl >= 0) {
            lit = land(state)!.lit
            sound.play('chime', [329.628, 440, 554.365][lit.filter(Boolean).length - 1]!)
          }
        }
        if (flow.fresh.every((a) => a.grown >= 1) && tail > flow.length) {
          flow = undefined
          run.mesh.visible = false
        }
      }
      const running = flow ? new Set(flow.fresh) : undefined
      const recent = land(state)!.pours.at(-1)?.path.length ?? 1
      layers.forEach((a, i) => {
        if (running?.has(a)) return
        const rest = i >= layers.length - recent + 1 ? 0.2 : 0
        a.heat += (rest - a.heat) * (1 - Math.exp(-dt * 0.94))
      })
      if (breath < 4) {
        breath += dt
        leaving.forEach((a, i) => (a.grown = 1 - ease(clamp(breath * 1.31 - 0.06 * i, 0, 1))))
        if (breath > 1.7) {
          leaving = []
          dragon.throat.p.target = 0.097
          breath = Infinity
        }
      }
      gates.forEach((a) => a.turn.tick(dt))
      bowls.forEach((b, i) => {
        const goal = Number(lit[i])
        b.power += (goal - b.power) * (1 - Math.exp(-dt * (goal ? 2.7 : 5.9)))
        if (Math.abs(goal - b.power) < 0.004) b.power = goal
      })
    },
    draw(t: number) {
      const party = Math.min(1, visit.celebration)
      uniforms.fire.value = 0.45 + 0.12 * sin(t * 1.9) + 0.4 * party
      gates.forEach(({ blade, wheel, turn }) => {
        const x = Math.max(0, turn.value)
        blade.position.y = trough.y - 0.015 + 0.29 * Math.min(1, x)
        wheel.rotation.z = -x * PI * 1.5
      })
      showCrust(leaving.length ? [...layers, ...leaving] : layers)
      const rise = (cell: number) => {
        let y = top(cell, s.heights[cell]!)[1]
        for (const a of layers) if (a.cell === cell) y += a.grown * s.step
        for (const a of leaving) if (a.cell === cell) y += a.grown * s.step
        return y
      }
      bowls.forEach((b, i) => {
        const [x, , z] = top(b.cell, 0),
          y = rise(b.cell)
        b.frame.position.set(x, y, z)
        const flicker = 1 + 0.07 * sin(t * 7.3 + i * 2) + 0.05 * sin(t * 12.7 + i)
        b.flame(b.power * flicker * (0.86 + 0.5 * party))
        b.light.position.set(x, y + 0.73, z)
        b.light.intensity = b.power * flicker * (9.4 + 6 * party)
        b.beads.forEach((m, k) => {
          m.color.copy(b.cold[k]!.color).lerp(warm, b.power)
          m.emissive.copy(b.cold[k]!.glow).lerp(warm, b.power)
          m.emissiveIntensity = 1 + 1.9 * b.power
        })
      })
      const near = hearths.value[2]!
      if (flow) {
        const front = pace * Math.max(0, flow.t - 0.24),
          tail = pace * 1.24 * (flow.t - 0.24 - flow.length / pace - 0.16)
        run.mesh.visible = true
        run.uniforms.front.value = front
        run.uniforms.tail.value = tail
        run.uniforms.fire.value = 0.62 + 0.1 * sin(t * 11)
        const reached = flow.marks.findIndex((m) => m > front)
        const at = flow.fresh[reached < 0 ? flow.fresh.length - 1 : reached]!
        const [x, y, z] = top(at.cell, at.level)
        shift.set(x, y + 0.74, z)
        if (glow.intensity < 0.1) glow.position.copy(shift)
        else glow.position.lerp(shift, 0.13)
        glow.intensity += (15.7 - glow.intensity) * 0.16
        near.set(glow.position.x, glow.position.y, glow.position.z, 0.6)
      } else {
        glow.intensity *= 0.93
        near.set(glow.position.x, glow.position.y, glow.position.z, glow.intensity * 0.04)
      }
      sparks.visible = breath < 1.7
      if (sparks.visible) {
        maw.set(0, -0.62, 2.1)
        dragon.head.localToWorld(maw)
        const pose = new T.Object3D()
        seeds.forEach((a, i) => {
          const from = leaving[Math.floor(a.from * leaving.length)]!
          const u = clamp((breath - 0.55 * a.late) / 1.05, 0, 1),
            k = u * u * (1.6 - 0.6 * u)
          const [x, y, z] = top(from.cell, from.level)
          shift.set(x + a.x * 0.9, y + 0.2, z + a.z * 0.9)
          pose.position.lerpVectors(shift, maw, k)
          pose.position.y += a.arc * sin(PI * k)
          pose.position.x += 0.35 * sin(9 * u + i) * (1 - k)
          pose.scale.setScalar(u <= 0 || u >= 1 ? 0 : a.size * (1 - 0.5 * k))
          pose.updateMatrix()
          sparks.setMatrixAt(i, pose.matrix)
        })
        sparks.instanceMatrix.needsUpdate = true
      }
    },
  }
}
