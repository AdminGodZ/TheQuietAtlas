import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import type { Posture } from './rig'
import { rings, type Rings } from './coat'
import { dawn } from './day'

// A ghost is drawn like the hare in the hill: a few running lines of light around a
// soft, even body. Each has a breath of a colour of its own, and its thread has the same.
export const tints = [0xaecbff, 0xa4efd2, 0xf3e9b8, 0xf0c4e6, 0xffd6b0].map((c) => new T.Color(c))

// Lines over the haunch and the shoulder, seen from the side: along, up, breadth.
type Line = [number, number, number]
const lines: Record<Posture | 'Head', Line[]> = {
  Sit: [
    [-0.31, 0.335, 0.001],
    [-0.22, 0.385, 0.011],
    [-0.11, 0.35, 0.017],
    [-0.03, 0.265, 0.018],
    [0.012, 0.18, 0.013],
    [-0.01, 0.1, 0.001],
    [0.03, 0.62, -1],
    [-0.015, 0.55, 0.011],
    [-0.025, 0.47, 0.015],
    [0.0, 0.39, 0.012],
    [0.05, 0.32, 0.001],
  ],
  Stand: [
    [-0.2, 0.66, 0.001],
    [-0.165, 0.58, 0.012],
    [-0.15, 0.49, 0.016],
    [-0.165, 0.41, 0.012],
    [-0.2, 0.34, 0.001],
    [0.15, 0.65, -1],
    [0.095, 0.575, 0.012],
    [0.085, 0.49, 0.015],
    [0.125, 0.42, 0.011],
    [0.165, 0.36, 0.001],
  ],
  Sleep: [
    [-0.3, 0.27, 0.001],
    [-0.14, 0.31, 0.014],
    [0.0, 0.23, 0.017],
    [0.03, 0.12, 0.001],
  ],
  Head: [
    [0.02, 0.09, 0.001],
    [-0.004, 0.04, 0.008],
    [0.03, -0.025, 0.01],
    [0.1, -0.045, 0.001],
  ],
}
const most = 11
const drawn = (of: Line[]) =>
  Array.from({ length: most }, (_, i) => new T.Vector3(...(of[i] ?? ([9, 9, -1] as Line))))

const body = `varying vec3 bare, faces, vNormal, vViewPosition;
`
const bend = `
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vNormal = normalize(transformedNormal);
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vViewPosition = -mvPosition.xyz;
  bare = position; faces = normal;`
const drift = `
// The light wanders slowly along the lines, and thins out towards the ground.
float drift(vec3 p) {
  return texture2D(grain, vec2(p.z * .8 + p.x * .6, p.y * .7 - clock * .035)).r;
}
`
export function moonlight(kind: Posture | 'Head', number: number, alpha: { value: number }, ear: Rings) {
  const uniforms = {
    tint: { value: tints[number]! },
    alpha,
    ear,
    lines: { value: drawn(lines[kind]) },
    tall: air.tall,
    grain: { value: noiseMap },
    clock: skyTime,
    dawn,
  }
  const shared = { uniforms, transparent: true, depthWrite: false } as const
  // Its own depth first, so that it never shows its far side.
  const depth = new T.MeshBasicMaterial({ colorWrite: false })
  const inside = new T.ShaderMaterial({
    ...shared,
    name: 'Ghost',
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `${body}#include <common>
#include <skinning_pars_vertex>
void main() {${bend}
}`,
    fragmentShader: `${body}uniform sampler2D grain;
uniform vec3 tint, lines[${most}];
uniform float clock, alpha, dawn;
${rings}${drift}
float stroke(vec2 p) {
  float near = 0.;
  float fine = fwidth(p.x) + fwidth(p.y);
  for (int i = 1; i < ${most}; i++) {
    vec3 a = lines[i - 1], b = lines[i];
    if (b.z < 0.) continue;
    vec2 d = b.xy - a.xy;
    float f = clamp(dot(p - a.xy, d) / dot(d, d), 0., 1.);
    float wide = mix(abs(a.z) < .9 ? a.z : .001, b.z, f);
    near = max(near, smoothstep(fine * .7, -fine * .3, length(p - a.xy - d * f) - wide) * min(1., wide / .004));
  }
  return near;
}
void main() {
  float edge = max(0., 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))));
  float wander = drift(bare);
  // Lines lie on the flanks only.
  float line = stroke(bare.zy) * smoothstep(.25, .6, abs(faces.x));
  ${kind === 'Head' ? 'line = max(line, ringed(bare));' : ''}
  vec3 c = mix(tint, vec3(.62, .78, 1.), .55) * (.07 + .20 * pow(edge, 3.) + .10 * wander);
  c = mix(c, mix(tint, vec3(1.), .5) * 1.25, line * (.55 + .6 * wander));
  float cover = .42 + .3 * edge;
  // Against a bright sky a ghost is a breath of white, never a dark shape.
  c = mix(c, mix(tint, vec3(1.), .55) * (.30 + .42 * edge + .16 * wander + .55 * line), dawn);
  cover = mix(cover, .24 + .3 * edge + .4 * line, dawn);
  gl_FragColor = vec4(c, cover) * alpha;
  #include <colorspace_fragment>
}`,
  })
  // The outline: the body once more, a little larger, of which only the rim shows.
  const outline = new T.ShaderMaterial({
    ...shared,
    name: 'Ghost line',
    side: T.BackSide,
    vertexShader: `${body}uniform float tall; uniform sampler2D grain; uniform float clock;
varying float wander;
#include <common>
#include <skinning_pars_vertex>
${drift}
void main() {${bend}
  wander = drift(position);
  // A stroke of a brush swells and thins.
  float wide = ${kind === 'Head' ? '.0105' : '.0165'} * (.5 + 1.0 * smoothstep(.3, .7, texture2D(grain, vec2(position.z * .31 + position.x * .12, position.y * .27) + .17).r));
  float pixel = -mvPosition.z * 2. / (projectionMatrix[1][1] * tall);
  // The back of the material turns its normals round.
  mvPosition.xyz -= vNormal * max(wide * length(modelViewMatrix[0].xyz), pixel * 1.15);
  gl_Position = projectionMatrix * mvPosition;
}`,
    fragmentShader: `${body}uniform vec3 tint; uniform float alpha;
varying float wander;
void main() {
  gl_FragColor = vec4(mix(tint, vec3(1.), .42) * (.85 + .9 * wander), alpha);
  #include <colorspace_fragment>
}`,
  })
  return [depth, inside, outline] as const
}
// The height of the picture in pixels. Lines keep at least the breadth of a hair in it.
export const air = { tall: { value: 900 } }
