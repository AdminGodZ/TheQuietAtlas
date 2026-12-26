import * as T from 'three'
import site from './layout.json' with { type: 'json' }
import { picture } from '../../world/detail'
import { skyTime } from '../../world/materials'
import { ground, spots } from './ground'
import { tints } from './ghost'
import { beats, stones, summit, type Nights } from './rules'
import { between, bounds, placeAt, stance, top } from './stride'

const { sin, cos, PI } = Math
// A ghost leaves a thread of moonlight where it runs, stitched in long bounds, with as
// many strands as the hare has rings on its ear. Around every place that it visits lies a mark
// for each beat it spends there. The marks go round like the shadow of the tall stone,
// so the same hour lies in the same direction everywhere on the hill.
export const bearing = (hour: number) => -(((hour / beats) * 2 - 1) * site.moon.turn * PI) / 180

const inner = (place: number) => (place === summit ? 1.3 : stones.includes(place) ? 0.93 : 1.0)
export function traces(root: T.Group) {
  const uniforms = {
    hour: { value: 0 },
    clock: skyTime,
    tall: { value: 900 },
    strength: { value: 1 },
    calm: { value: 0 },
    tints: { value: tints },
    // A ghost whose whole night is shown, and the first one that is about to be called back.
    chosen: { value: -1 },
    called: { value: -1 },
  }
  const common = {
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  }
  // time: hour of passing, and which hare, or minus one minus the hare for the way it ran
  // before it was called back. side: across the thread, and metres along it.
  const thread = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      ...common,
      vertexShader: `attribute vec3 way; attribute vec2 time, side;
uniform float tall; uniform vec3 tints[${tints.length}];
varying vec2 at; varying vec2 t; varying vec3 tone;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.);
  vec3 d = normalize((modelViewMatrix * vec4(way, 0.)).xyz);
  vec3 across = normalize(cross(d, normalize(p.xyz)));
  // At least a few pixels wide, however far away.
  float pixel = -p.z * 2. / (projectionMatrix[1][1] * tall);
  float who = time.y < -.5 ? -1. - time.y : time.y;
  float strands = time.y < -.5 ? 1.6 : who + 1.;
  float wide = max(.021 * strands, pixel * (.7 + .55 * strands));
  p.xyz += across * side.x * wide;
  at = vec2(side.x * strands, side.y); t = time;
  tone = tints[int(who + .5)];
  gl_Position = projectionMatrix * p;
}`,
      fragmentShader: `uniform float hour, clock, strength, calm, chosen, called;
varying vec2 at; varying vec2 t; varying vec3 tone;
void main() {
  // The old way of the hare that is awake is no more than a dotted line.
  if (t.y < -.5) {
    float dot_ = smoothstep(.62, .5, length(vec2(at.x / 1.6, (fract(at.y / .46) - .5) * 3.)));
    float run = mix(exp(-pow((fract((hour - t.x) * .12 + clock * .55) - .5) / .13, 2.)), .4, calm);
    gl_FragColor = vec4(mix(tone, vec3(1.), .3) * dot_ * (.3 + .6 * run) * step(hour - .02, t.x) * strength, 1.);
    #include <colorspace_fragment>
    return;
  }
  float strands = t.y + 1.;
  // Even strands with dark between them, until they are too fine to tell apart.
  float u = (at.x + strands) * .5, f = abs(fract(u) - .5) * 2.;
  float fine = clamp(fwidth(u) * 2.4, 0., 1.);
  float line = mix(smoothstep(.78, .35, f), .62, fine);
  float age = hour - t.x;
  // Only the beat just gone and the one to come are bright. The rest is a breath.
  float past = age > 0. ? .035 + .9 * exp(-age * 1.15) * smoothstep(2.6, 1., age) : 0.;
  float next = smoothstep(-1.25, -1., age) * step(age, 0.);
  float ahead = age <= 0. ? .03 + .3 * next : 0.;
  // A glint runs ahead to the next place, to show what the coming beat will bring.
  float glint = next * mix(exp(-pow((fract(clock * .42) * 1.5 - .2 + age) / .13, 2.)), .35, calm);
  float power = past + ahead + glint;
  // The night of one ghost, from dusk to dawn, with a spark that runs through it.
  float mine = step(abs(t.y - chosen), .5);
  power = mix(power, .34 + mix(1.1 * exp(-pow((mod(clock * 3.6, 13.) - 1. - t.x) / .5, 2.)), .3, calm), mine);
  // Threads that are about to be lost run back into the burrow.
  float lost = step(-.5, called) * step(called - .5, t.y);
  power = mix(power, .16 + mix(exp(-pow((12. - mod(clock * 6.5, 13.) - t.x) / .9, 2.)), .1, calm), lost);
  vec3 c = mix(tone, vec3(1.), .45 * clamp(power, 0., 1.));
  gl_FragColor = vec4(c * line * power * strength, 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  const marks = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      ...common,
      vertexShader: `attribute vec3 mark; attribute vec2 side; uniform vec3 tints[${tints.length}];
varying vec3 m, tone; varying vec2 st;
void main() {
  m = mark; st = side; tone = mark.y < 0. ? vec3(.7, .8, 1.) : tints[int(mark.y + .5)];
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
      fragmentShader: `uniform float hour, strength, chosen, called;
varying vec3 m, tone; varying vec2 st;
void main() {
  vec2 d = abs(st);
  // A pearl on the ground for each hour. Hours that follow each other lie side by side.
  float body = smoothstep(1., .72, length(d));
  float now = smoothstep(.55, .3, abs(m.x - hour));
  float past = step(m.x + .5, hour);
  // z is 1 for a visit and 0 for the faint ticks in between.
  float power = m.z > .5 ? mix(mix(.34, .1, past), 1.25, now) : mix(.045, .26, now);
  float mine = step(abs(m.y - chosen), .5) * step(.5, m.z), lost = step(-.5, called) * step(called - .5, m.y) * step(.5, m.z);
  power = mix(max(power, .85 * mine), .12, lost);
  vec3 c = mix(tone, vec3(1.), .4 * now);
  gl_FragColor = vec4(c * body * power * strength, 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  thread.name = 'Threads'
  marks.name = 'Marks'
  for (const [mesh, order] of [
    [marks, 6],
    [thread, 7],
  ] as const) {
    mesh.frustumCulled = false
    mesh.renderOrder = order
    mesh.raycast = () => {}
    root.add(mesh)
  }

  function weave(s: Nights, old: readonly number[]) {
    const at: number[] = [],
      way: number[] = [],
      time: number[] = [],
      side: number[] = [],
      index: number[] = []
    const line: T.Vector3[] = [],
      when: number[] = []
    const last = s.length - 1,
      all = [...s.slice(0, -1), old]
    all.forEach((run, hare) => {
      for (let k = hare === last ? s[last]!.length - 1 : 0; k < run.length - 1; k++) {
        const a = placeAt(run, k),
          b = placeAt(run, k + 1)
        if (a === b) continue
        const track = between(a, b),
          n = Math.ceil(track.long / 0.09),
          stitches = bounds(track.long)
        const start = stance(all, hare, k),
          end = stance(all, hare, k + 1)
        const [ax, az] = spots[a]!,
          [bx, bz] = spots[b]!
        line.length = when.length = 0
        for (let i = 0; i <= n; i++) {
          const f = i / n,
            g = f * f * (3 - 2 * f),
            p = track.at(f * track.long)
          const x = p.x + (start.x - ax) * (1 - g) + (end.x - bx) * g,
            z = p.z + (start.z - az) * (1 - g) + (end.z - bz) * g
          const gone = f * track.long
          const lift =
            top(a) * (1 - T.MathUtils.smoothstep(gone, 0.25, 1.05)) +
            top(b) * T.MathUtils.smoothstep(gone, track.long - 1.05, track.long - 0.25)
          const hop = Math.abs(sin(PI * f * stitches))
          line.push(new T.Vector3(x, ground(x, z) + lift + 0.13 + 0.36 * hop ** 0.9, z))
          when.push(k + f)
        }
        const first = at.length / 3
        line.forEach((p, i) => {
          const d = line[Math.min(n, i + 1)]!.clone().sub(line[Math.max(0, i - 1)]!)
          for (const e of [-1, 1]) {
            at.push(p.x, p.y, p.z)
            way.push(d.x, d.y, d.z)
            time.push(when[i]!, hare === last ? -1 - hare : hare)
            side.push(e, (i / n) * track.long)
          }
          if (i) {
            const q = first + i * 2
            index.push(q - 2, q - 1, q, q, q - 1, q + 1)
          }
        })
      }
    })
    replace(thread, { position: [at, 3], way: [way, 3], time: [time, 2], side: [side, 2] }, index)
  }
  function lay(s: Nights) {
    const at: number[] = [],
      mark: number[] = [],
      side: number[] = [],
      index: number[] = []
    // A curved tile on the ground.
    const tile = (place: number, hour: number, low: number, high: number, span: number, hare: number) => {
      const [cx, cz] = spots[place]!,
        first = at.length / 3,
        n = 4
      const mid = bearing(hour),
        half = ((site.moon.turn * PI) / 180 / beats) * span
      for (let i = 0; i <= n; i++)
        for (const e of [0, 1]) {
          const a = mid + half * ((i / n) * 2 - 1),
            r = low + (high - low) * e
          const x = cx + r * sin(a),
            z = cz + r * cos(a)
          // Above the tips of the grass, or the blades would cut it to pieces.
          at.push(x, ground(x, z) + 0.13, z)
          mark.push(hour, hare, +(hare >= 0))
          side.push((i / n) * 2 - 1, e * 2 - 1)
          if (i && e) {
            const q = first + i * 2
            index.push(q - 2, q - 1, q, q, q - 1, q + 1)
          }
        }
    }
    const visited = new Set<number>()
    s.slice(0, -1).forEach((run, hare) => {
      for (let hour = 0; hour <= beats; hour++) {
        const place = placeAt(run, hour)
        // The hours at the stones hang over them.
        if (place === 0 || stones.includes(place)) continue
        visited.add(place)
        const r = inner(place) + 0.13 * hare
        tile(place, hour, r, r + 0.105, placeAt(run, hour + 1) === place && hour < beats ? 1.08 : 0.86, hare)
      }
    })
    for (const place of visited)
      for (let hour = 0; hour <= beats; hour++)
        tile(place, hour, inner(place) - 0.1, inner(place) - 0.05, 0.4, -1)
    replace(marks, { position: [at, 3], mark: [mark, 3], side: [side, 2] }, index)
  }
  return {
    uniforms,
    // The old way is what the hare that is awake would do if the night ran on by itself.
    show(s: Nights, old: readonly number[]) {
      weave(s, old)
      lay(s)
    },
    draw(hour: number, still: boolean, chosen: number, called: number, strength: number) {
      uniforms.hour.value = hour
      uniforms.chosen.value = chosen
      uniforms.called.value = called
      uniforms.strength.value = strength
      uniforms.tall.value = picture.height
      uniforms.calm.value = +still
    },
  }
}
function replace(mesh: T.Mesh, parts: Record<string, [number[], number]>, index: number[]) {
  mesh.geometry.dispose()
  const g = new T.BufferGeometry()
  for (const [name, [values, size]] of Object.entries(parts))
    g.setAttribute(name, new T.Float32BufferAttribute(values, size))
  g.setIndex(index)
  mesh.geometry = g
  mesh.visible = index.length > 0
}
