import * as T from 'three'
import { away, moonAt, shoreless } from './heaven'
import { beats } from './rules'

// The path of the moon with a pearl for every beat, the same picture that stands small over
// the stones. It appears while somebody turns the moon or looks at another hour. An empty
// ring keeps the place of the real hour, so that nobody takes the one for the other.
const wide = 0.34,
  bits = 12,
  tail = 4
export function path(root: T.Group) {
  const uniforms = {
    clear: { value: 0 },
    apart: { value: 0 },
    hour: { value: 0 },
    real: { value: 0 },
    moon: { value: moonAt(0) },
  }
  const common = { transparent: true, depthWrite: false, side: T.DoubleSide, uniforms }
  const at: number[] = [],
    way: number[] = [],
    next: number[] = [],
    index: number[] = []
  // A little longer than the night at both ends, so that the outer pearls are round as well.
  // Past its end the real path turns down into the sea.
  const along = (h: number) => {
    const end = T.MathUtils.clamp(h, 0, beats),
      p = moonAt(end)
    return end === h ? p : p.lerp(moonAt(end === 0 ? 0.1 : beats - 0.1), -Math.abs(h - end) / 0.1)
  }
  for (let i = -tail; i <= beats * bits + tail; i++) {
    const h = i / bits
    for (const s of [-1, 1]) {
      at.push(h, s, 0)
      way.push(...along(h - 0.01).toArray())
      next.push(...along(h + 0.01).toArray())
    }
    const n = at.length / 3
    if (n > 2) index.push(n - 4, n - 3, n - 2, n - 2, n - 3, n - 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('way', new T.Float32BufferAttribute(way, 3))
  g.setAttribute('next', new T.Float32BufferAttribute(next, 3))
  g.setIndex(index)
  const line = new T.Mesh(
    g,
    new T.ShaderMaterial({
      ...common,
      vertexShader: `attribute vec3 way, next;
varying vec3 dir; varying vec2 st; varying float beat_;
${away}
void main() {
  // Everything is measured in half moons.
  vec2 unit = breadth() * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.);
  vec4 p = aloft(way), q = aloft(next);
  vec2 run = (q.xy / q.w - p.xy / p.w) / unit;
  beat_ = length(run) / .02;
  run = normalize(run);
  p.xy += vec2(-run.y, run.x) * position.y * ${wide} * unit * p.w;
  st = vec2(position.x, position.y * ${wide});
  dir = way;
  gl_Position = p;
}`,
      fragmentShader: `varying vec3 dir; varying vec2 st; varying float beat_;
uniform float clear, real;
${shoreless}
void main() {
  float h = clamp(floor(st.x + .5), 0., ${beats}.), pixel = fwidth(st.y);
  float d = length(vec2((st.x - h) * beat_, st.y));
  // Beats that have been played are small. The ones to come are pearls.
  float to_come = step(real + .5, h), big = max(mix(.05, .085, to_come), pixel * 1.8);
  float pearl = smoothstep(big + pixel, big - pixel, d);
  // The glow is gone before the ribbon ends, and so is the thread behind the outer pearls.
  float edge = min(${wide}, ${tail / bits} * beat_), over = max(-st.x, st.x - ${beats}.);
  float halo = exp(-max(0., d - big) * 16.) * .3 * to_come * smoothstep(edge, edge * .4, d);
  float thin = max(.011, pixel * .7), thread = smoothstep(thin + pixel, thin - pixel, abs(st.y)) * .4 * smoothstep(${tail / bits}, 0., over);
  float cover = max(max(pearl * mix(.62, 1., to_come), halo), thread) * clear * clearOf(dir);
  gl_FragColor = vec4(mix(vec3(.62, .72, .9), vec3(.98, 1.02, 1.08), pearl * to_come), cover);
  #include <colorspace_fragment>
}`,
    }),
  )
  const ring = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      ...common,
      vertexShader: `varying vec2 st; varying vec3 dir;
uniform vec3 moon;
${away}
void main() {
  st = position.xy * 1.2;
  vec4 p = aloft(moon);
  p.xy += st * breadth() * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.) * p.w;
  dir = moon;
  gl_Position = p;
}`,
      fragmentShader: `varying vec2 st; varying vec3 dir;
uniform float apart;
void main() {
  float r = length(st), pixel = fwidth(r), thin = max(.022, pixel);
  float rim = smoothstep(thin + pixel, thin - pixel, abs(r - 1.04));
  // Dark beside the line, so that it also shows in front of the moon.
  float shade = smoothstep(.12, .03, abs(r - 1.04)) * .5;
  gl_FragColor = vec4(vec3(.80, .90, 1.1) * rim, max(rim, shade) * apart);
  #include <colorspace_fragment>
}`,
    }),
  )
  line.name = 'Path of the moon'
  line.renderOrder = -1.5
  ring.name = 'The real hour'
  ring.renderOrder = -0.5
  for (const o of [line, ring]) {
    o.frustumCulled = false
    o.raycast = () => {}
    root.add(o)
  }
  return (hour: number, real: number, clear: number) => {
    const apart = T.MathUtils.smoothstep(Math.abs(hour - real), 0.05, 0.5) * clear
    line.visible = clear > 0.004
    ring.visible = apart > 0.004
    uniforms.clear.value = clear
    uniforms.apart.value = apart
    uniforms.hour.value = hour
    uniforms.real.value = real
    moonAt(real, uniforms.moon.value)
  }
}
