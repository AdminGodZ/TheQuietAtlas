import * as T from 'three'
import { sequence } from '../../world/random'
import type { Visit } from '../../world/isles/stage'
import { shared } from './noon'
import { calls, type Herd } from './rules'
import { type Beat } from './phrase'
import { shelf } from './herd'
import site from './layout.json' with { type: 'json' }

const { sin, cos, min, max } = Math
const { smoothstep, clamp } = T.MathUtils
// The petals of the flowers at the foot of each stone, see flowers.py.
export const petals = [0xd8232f, 0xffffff, 0xffcb25, 0x3e77c6, 0x9a55e0, 0xf0681c]
// Where the wind goes through each stone, above its foot.
const holes = [1.12, 1.82, 0.7, 1.02, 1.06, 0.78]
export const mouth = (stone: number) => {
  const [x, y, z] = site.stones[stone]!.at as [number, number, number]
  return new T.Vector3(x, y + holes[stone]!, z)
}
// The echo comes back out of the sea cave.
const cave = new T.Vector3(-5.85, 0.95, 3.1)

const strands = 3,
  ribbons = 6,
  carried = 26,
  swarm = 110

// Air can be seen by what it carries. A call runs as a ribbon of wind from its
// stone to the goat that it is meant for. A call that waits for the next one
// keeps turning around its stone, with petals and pale streaks of dust in it.
export function wind(v: Visit) {
  const root = new T.Group()
  v.world.root.add(root)
  const r = sequence(41)

  // A strip that the shader lays along a curve, always facing the eye.
  const steps = 60
  const strip = new T.BufferGeometry()
  {
    const at: number[] = [],
      faces: number[] = []
    for (let k = 0; k < strands; k++)
      for (let i = 0; i <= steps; i++) {
        for (const edge of [-1, 1]) at.push(i / steps, edge, k)
        const n = (k * (steps + 1) + i) * 2
        if (i) faces.push(n - 2, n - 1, n, n - 1, n + 1, n)
      }
    strip.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    strip.setIndex(faces)
  }
  const flow = (circling: boolean) =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        clock: shared.clock,
        noises: shared.noises,
        tint: { value: new T.Color() },
        path: { value: [0, 1, 2, 3].map(() => new T.Vector3()) },
        // The stretch of the curve that is lit, and how much of it is there.
        head: { value: 0 },
        tail: { value: 0 },
        force: { value: 1 },
        way: { value: 1 },
      },
      vertexShader: `
      uniform vec3 path[4];uniform float clock,way;varying vec2 at;varying float strand;
      vec3 curve(float t,float k){
        ${
          circling
            ? `float a=way*(t*10.7+k*2.1),r=(.86+.24*k)*(.8+.35*t);
        return vec3(cos(a)*r,-.75+1.7*t+.12*sin(3.*a)+.16*k,sin(a)*r*.86);`
            : `float u=1.-t;
        vec3 p=u*u*u*path[0]+3.*u*u*t*path[1]+3.*u*t*t*path[2]+t*t*t*path[3];
        float a=t*8.5+k*2.1-clock*3.4,r=(.2+.13*k)*sin(3.14159*min(1.,t*1.04+.03));
        return p+vec3(cos(a)*r,sin(a)*r,sin(a+1.)*r*.6);`
        }
      }
      void main(){
        strand=position.z;at=vec2(position.x,position.y);
        vec3 p=curve(at.x,strand),q=curve(at.x+.012,strand);
        vec4 a=modelViewMatrix*vec4(p,1.),b=modelViewMatrix*vec4(q,1.);
        vec2 side=normalize((b.xy-a.xy).yx*vec2(-1.,1.)+vec2(1e-5));
        a.xy+=side*position.y*${circling ? '.13' : '.125'}*(1.+.35*strand);
        gl_Position=projectionMatrix*a;
      }`,
      fragmentShader: `
      varying vec2 at;varying float strand;
      uniform float clock,head,tail,force;uniform sampler2D noises;uniform vec3 tint;
      void main(){
        float thin=1.-at.y*at.y;
        float t=at.x*1.7-clock*.55;
        float streak=texture2D(noises,vec2(t*.21+strand*.37,at.y*.11+.3)).g*.6+texture2D(noises,vec2(t*.6,at.y*.31+strand*.2)).b*.4;
        float span=${circling ? 'smoothstep(0.,.18,at.x)*smoothstep(1.,.7,at.x)' : 'smoothstep(tail-.02,tail+.16,at.x)*smoothstep(head+.02,head-.10,at.x)'};
        float a=thin*span*smoothstep(${circling ? '.34,.72' : '.22,.62'},streak)*force;
        // White wind with the colour of the stone at its edges.
        gl_FragColor=vec4(mix(vec3(1.75),tint*1.7,.58+.4*at.y*at.y),a*.95);
        #include <colorspace_fragment>
      }`,
    })
  const lines = Array.from({ length: ribbons }, () => {
    const mesh = new T.Mesh(strip, flow(false))
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.visible = false
    mesh.renderOrder = 3
    root.add(mesh)
    return mesh
  })
  // Only two of the calls wait: the one that turns round and the one for all.
  const waiting = [3, 4].map((stone) => {
    const mesh = new T.Mesh(strip, flow(true))
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.position.copy(mouth(stone))
    mesh.name = 'Held' + stone
    mesh.material.uniforms.tint!.value.set(petals[stone]!)
    mesh.visible = false
    mesh.renderOrder = 3
    root.add(mesh)
    return { stone, mesh, shown: 0, want: 0, way: 1 }
  })

  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, -0.05, -0.028, 0.008, 0, 0.028, 0.008, 0, 0, 0, 0.055], 3),
  )
  leaf.setIndex([0, 1, 2, 1, 3, 2])
  leaf.computeVertexNormals()
  const total = ribbons * carried + 2 * swarm
  const drift = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.7,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
    }),
    total,
  )
  drift.frustumCulled = false
  drift.castShadow = true
  drift.raycast = () => {}
  drift.setColorAt(0, new T.Color())
  root.add(drift)
  const seeds = Array.from({ length: total }, () => [r(), r(), r(), r()] as const)
  const color = new T.Color(),
    pale = new T.Color(0xf4e3b4),
    m = new T.Matrix4(),
    at = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = new T.Vector3()
  const paint = (i: number, stone: number) =>
    drift.setColorAt(
      i,
      color
        .set(petals[stone]!)
        .lerp(pale, seeds[i]![3] > 0.72 ? 0.85 : 0)
        .multiplyScalar(0.8 + 0.4 * seeds[i]![2]),
    )
  waiting.forEach(({ stone }, k) => {
    for (let i = 0; i < swarm; i++) paint(ribbons * carried + k * swarm + i, stone)
  })
  const dyed = lines.map(() => -1)
  // A curve from the stone up in front of the cliff and in to the goat.
  // Wind never goes straight: it leaves to one side and comes in from the other.
  function lead(line: (typeof lines)[number], from: T.Vector3, to: T.Vector3, past?: T.Vector3, bend = 0.2) {
    const p = line.material.uniforms.path!.value as T.Vector3[]
    p[0]!.copy(from)
    p[3]!.copy(to)
    const dx = to.x - from.x,
      dy = to.y - from.y
    p[1]!.copy(past ?? from).lerp(to, past ? 0 : 0.26)
    if (!past) {
      p[1]!.x -= dy * bend * 1.5
      p[1]!.y += dx * bend * 1.5
    }
    p[1]!.y = max(p[1]!.y + (past ? 0.9 : 0.2), 0.6)
    p[1]!.z = max(p[1]!.z, from.z) + (past ? 0.4 : 1.2)
    p[2]!.copy(from).lerp(to, 0.74)
    p[2]!.x += dy * bend
    p[2]!.y += 0.5 - dx * bend
    p[2]!.z = max(p[2]!.z, to.z + 1.9)
  }
  const along = (line: (typeof lines)[number], t: number, out: T.Vector3) => {
    const [a, b, c, d] = line.material.uniforms.path!.value as T.Vector3[]
    const u = 1 - t
    return out
      .set(0, 0, 0)
      .addScaledVector(a!, u * u * u)
      .addScaledVector(b!, 3 * u * u * t)
      .addScaledVector(c!, 3 * u * t * t)
      .addScaledVector(d!, t * t * t)
  }
  const crown = new T.Vector3()
  let last = 0
  return {
    root,
    // Which calls are still in the air, and whether to show it at once.
    hold(h: Herd | null, at_once: boolean) {
      waiting.forEach((w) => {
        w.want = h && (w.stone === 3 ? h.back : h.all) ? 1 : 0
        w.way = w.stone === 3 ? -1 : 1
        if (at_once) w.shown = w.want
      })
    },
    get held() {
      return waiting.filter((w) => w.want).map((w) => w.stone)
    },
    // The ribbons of the running call, "t" seconds after it was made.
    blow(plan: Beat[], t: number) {
      let used = 0
      const send = (
        stone: number,
        from: T.Vector3,
        to: T.Vector3,
        f: number,
        past?: T.Vector3,
        bend = 0.2,
      ) => {
        const line = lines[used]
        if (!line || f <= 0 || f >= 1) return
        const u = line.material.uniforms
        lead(line, from, to, past, bend)
        u.head!.value = clamp(f / 0.42, 0, 1) * 1.12
        u.tail!.value = clamp((f - 0.34) / 0.6, 0, 1) * 1.15 - 0.17
        u.tint!.value.set(petals[stone]!)
        u.force!.value = 1 - smoothstep(f, 0.75, 1)
        line.visible = true
        if (dyed[used] !== stone) {
          dyed[used] = stone
          for (let i = 0; i < carried; i++) paint(used * carried + i, stone)
          drift.instanceColor!.needsUpdate = true
        }
        used++
      }
      for (const line of lines) line.visible = false
      if (plan[0]?.echo) send(calls.length - 1, mouth(5), cave, t / 1.0)
      for (const beat of plan) {
        const from = beat.echo ? cave : mouth(beat.stone)
        const held = beat.before.back ? mouth(3) : beat.before.all ? mouth(4) : undefined
        for (const goat of beat.ears) {
          // In a shared call the wind reaches one after the other.
          const step = beat.steps.find((s) => s.goat === goat)
          const f = (t - beat.voice - (step ? step.begin - beat.act : 0)) / 0.85
          if (f <= 0 || f >= 1) continue
          const to = shelf(beat.before.at[goat]!)
          to.y += 0.95
          to.z += 0.25
          send(beat.stone, from, to, f, held, goat % 2 ? -0.2 : 0.2)
        }
      }
      for (let k = used; k < ribbons; k++) lines[k]!.visible = false
    },
    // At the end all six sing at once, up to the crown of the cliff.
    hymn(c: number) {
      lines.forEach((line, k) => {
        const f = ((c - 0.2 - 0.32 * k) % 3.1) / 3.1
        line.visible = c > 0.2 + 0.32 * k && c < 9.6
        if (!line.visible) return
        const u = line.material.uniforms
        crown.set(-6.4 + 2.5 * k, 12.6 + 0.7 * sin(2 * k), -1.2)
        lead(line, mouth(k), crown, undefined, k % 2 ? -0.34 : 0.34)
        const p = u.path!.value as T.Vector3[]
        p[1]!.z += 2
        p[2]!.z += 2.6
        u.head!.value = clamp(f / 0.6, 0, 1) * 1.12
        u.tail!.value = clamp((f - 0.42) / 0.55, 0, 1) * 1.15 - 0.17
        u.tint!.value.set(petals[k]!)
        u.force!.value = 1 - smoothstep(f, 0.85, 1)
        if (dyed[k] !== k) {
          dyed[k] = k
          for (let i = 0; i < carried; i++) paint(k * carried + i, k)
          drift.instanceColor!.needsUpdate = true
        }
      })
    },
    // How strongly the air turns in a stone. The stone hums along with it.
    hum: (stone: number) => waiting.find((w) => w.stone === stone)?.shown ?? 0,
    draw(time: number) {
      const dt = clamp(time - last, 0, 0.1)
      last = time
      for (const w of waiting) {
        w.shown = v.world.still ? w.want : clamp(w.shown + (w.want ? 1.9 : -2.6) * dt, 0, 1)
        const u = w.mesh.material.uniforms
        w.mesh.visible = w.shown > 0.01
        u.force!.value = w.shown * (0.85 + 0.15 * sin(time * 3.1))
        u.way!.value = w.way
        w.mesh.rotation.y = w.way * time * 0.9
        const swell = (0.55 + 0.45 * w.shown) * (1 + 0.05 * sin(time * 2.3))
        w.mesh.scale.setScalar(swell)
      }
      for (let i = 0; i < total; i++) {
        const [a, b, c, d] = seeds[i]!
        let grow = 0
        if (i < ribbons * carried) {
          const line = lines[Math.floor(i / carried)]!
          if (line.visible) {
            const u = line.material.uniforms
            const f = u.tail!.value + (u.head!.value - u.tail!.value) * a
            if (f > 0.01 && f < 0.99) {
              along(line, f, at)
              const swirl = time * 5 + 40 * b
              at.x += cos(swirl) * 0.22 * c
              at.y += sin(swirl) * 0.22 * c
              at.z += sin(swirl + 1) * 0.16 * c
              grow = (1.1 + 0.9 * d) * min(1, 7 * f, 7 * (1 - f)) * u.force!.value
            }
          }
        } else {
          const w = waiting[Math.floor((i - ribbons * carried) / swarm)]!
          if (w.shown > 0.01) {
            const f = (a + time * (0.045 + 0.03 * b)) % 1
            const angle = w.way * (time * (1.5 + 0.7 * c) + a * 60),
              radius = (0.72 + 0.62 * b + 0.12 * sin(time + 9 * c)) * (0.4 + 0.6 * w.shown)
            at.set(cos(angle) * radius, -0.85 + 1.95 * f + 0.1 * sin(5 * angle), sin(angle) * radius * 0.86)
            at.add(w.mesh.position)
            grow = min(1, 6 * f, 6 * (1 - f)) * (1.5 + 1.1 * d) * w.shown
          }
        }
        e.set(time * 2.1 * (c - 0.3) + 9 * a, time * 1.7 * b + 5 * c, 7 * d)
        drift.setMatrixAt(i, m.compose(at, q.setFromEuler(e), s.setScalar(grow)))
      }
      drift.instanceMatrix.needsUpdate = true
      drift.visible = used(lines) || waiting.some((w) => w.shown > 0.01)
    },
  }
  function used(all: typeof lines) {
    return all.some((l) => l.visible)
  }
}
