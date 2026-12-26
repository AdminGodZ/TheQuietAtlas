import * as T from 'three'
import type { Lighting } from '../../game/types'
import site from './layout.json' with { type: 'json' }

const { sin, cos, PI, max } = Math
const { lerp, smoothstep } = T.MathUtils
const rad = PI / 180
// 0 for the whole long night, 1 when the sun has come. Every material looks here.
export const dawn = { value: 0 }

// The sun comes up out of the sea where the moon rose at nightfall. Its light, like that of
// the moon, reaches further round than it should, and lies low over the front of the hill.
const bearing = -(site.moon.across - 1.6) * rad
export function sunAt(d: number, to = new T.Vector3()) {
  const up = lerp(-9.5, -0.9, smoothstep(d, 0.25, 1)) * rad
  return to.set(sin(bearing) * cos(up), sin(up), -cos(bearing) * cos(up))
}
const morning: Lighting = {
  key: [0, 0, 0, 13, 0xffcf96],
  edge: [15, 7, 10, 0.7, 0xa9c6ee],
  fill: [0.5, 0xc4d6f0],
  sky: [0xc2d8f4, 0x7d8462, 1.35],
  fog: [0xb9a9a6, 0.0016],
  sea: [0x2b5266, 0x8197a5, 0xffd6a0],
  shadows: 0xb4c4ea,
  shafts: 0x000000,
  saturation: 1.05,
}
// The sky of the morning, laid over the one of the night: clear blue above, a band of pale
// green, and a glow along the sea that is strongest where the sun comes up.
export const morningGlow = `
vec3 glowing(float near, float late) {
  return mix(mix(vec3(.16, .15, .20), vec3(.42, .24, .20), pow(near, 5.)), mix(vec3(.62, .55, .52), vec3(1.15, .72, .42), pow(near, 9.)), late);
}
// The haze that lies on the sea at night, a few degrees high and silver below the moon. "off"
// is the distance from the moon along the horizon, in the breadth of the moon.
vec3 misty(float off) { return vec3(.0135, .0195, .0325) + vec3(.050, .062, .080) * exp(-off * off * .30) + vec3(.012, .016, .023) * exp(-off * .25); }
const float thick = 21.;
const vec3 darkness = vec3(.0057, .0097, .0193);
// The water far out, without the haze that lies on it.
vec3 faraway(float late) { return mix(vec3(.10, .15, .21), vec3(.275, .31, .345), late); }
// The sea of the night. The steeper the eye looks down, the less of the sky the water mirrors.
vec3 nightSea(float down) { return darkness * mix(1., .76, smoothstep(.09, .15, down)); }
`
export const morningSky = `${morningGlow}
void morning(vec3 n, float up, inout vec3 c, inout vec3 sea) {
  float near = .5 + .5 * dot(normalize(n.xz), normalize(sun.xz)), off = acos(clamp(dot(n, sun), -1., 1.));
  float early = smoothstep(0., .5, dawn), late = smoothstep(.45, 1., dawn);
  vec3 glow = glowing(near, late);
  vec3 pale = mix(vec3(.07, .11, .17), vec3(.40, .52, .57), late), top = mix(vec3(.022, .036, .072), vec3(.13, .23, .39), late);
  vec3 m = mix(glow, pale, smoothstep(.0, .17, up));
  m = mix(m, top, smoothstep(.10, .58, up));
  // Long thin clouds, lit from below, drawn with a dry brush.
  vec2 q = vec2(atan(n.x, -n.z) * .16 + up * .12, up * .95);
  q += (textureLod(grain, q * 1.7, 0.).rg - .5) * vec2(.10, .05);
  float bank = textureLod(grain, q + .37, 0.).r, comb = textureLod(grain, q * vec2(2.3, 7.), 0.).g, hair = textureLod(grain, q * vec2(7., 31.), 0.).r;
  float cloud = smoothstep(.40, .74, bank + .34 * (comb - .5) + .12 * (hair - .5)) * (.62 + .5 * comb + .3 * (hair - .5));
  cloud *= smoothstep(.02, .10, up) * smoothstep(.62, .22, up);
  m = mix(m, mix(vec3(.30, .27, .33), mix(vec3(.80, .70, .68), vec3(1.25, .78, .56), pow(near, 4.)), late), .8 * cloud);
  // The sun, half out of the sea.
  float disc = smoothstep(.0405, .0385, off);
  m += vec3(1.1, .55, .2) * (exp(-off * 9.) * .55 + exp(-off * 34.) * .6) * smoothstep(.3, 1., dawn);
  m = mix(m, vec3(2.6, 2.1, 1.35), disc * late);
  c = mix(c, m, early);
  sea = mix(sea, faraway(late), early);
  // Haze lies on the water, and hides where it ends. Its half below the horizon is part of the sea.
  c = mix(c, glow, .7 * exp(-abs(up) * 34.) * early);
}
`
const a = new T.Color(),
  b = new T.Color()
const tint = (from: number, to: number, f: number) => a.set(from).lerp(b.set(to), f).getHex()
const key = new T.Vector3()

// The light at a point of the morning. The moon goes out before the sun is up, and in
// between lies a blue moment without any shadow, in which the light can change sides.
export function daylight(night: Lighting, moon: T.Vector3, d: number): Lighting {
  if (d <= 0) return { ...night, key: [moon.x, moon.y, moon.z, night.key[3], night.key[4]] }
  const f = smoothstep(d, 0, 0.8),
    sun = smoothstep(d, 0.38, 1),
    left = 1 - smoothstep(d, 0, 0.36)
  if (left > 0) key.copy(moon)
  else {
    const way = -88 * rad,
      up = lerp(0.2, 0.47, sun)
    key.set(sin(way) * cos(up), sin(up), -cos(way) * cos(up)).multiplyScalar(30)
  }
  const mix = (m: number, n: number) => lerp(m, n, f)
  return {
    extent: night.extent,
    key: [
      key.x,
      key.y,
      key.z,
      max(0.001, left > 0 ? night.key[3] * left : morning.key[3] * sun),
      left > 0 ? night.key[4] : tint(0xff9a62, morning.key[4], sun),
    ],
    edge: [
      mix(night.edge[0], morning.edge[0]),
      mix(night.edge[1], morning.edge[1]),
      mix(night.edge[2], morning.edge[2]),
      mix(night.edge[3], morning.edge[3]),
      tint(night.edge[4], morning.edge[4], f),
    ],
    fill: [mix(night.fill[0], morning.fill[0]), tint(night.fill[1], morning.fill[1], f)],
    sky: [
      tint(night.sky[0], morning.sky[0], f),
      tint(night.sky[1], morning.sky[1], f),
      mix(night.sky[2], morning.sky[2]),
    ],
    fog: [tint(night.fog[0], morning.fog[0], f), mix(night.fog[1], morning.fog[1])],
    sea: [
      tint(night.sea[0], morning.sea[0], f),
      tint(night.sea[1], morning.sea[1], f),
      tint(night.sea[2], morning.sea[2], sun),
    ],
    shadows: tint(night.shadows, morning.shadows, f),
    shafts: night.shafts,
    saturation: mix(night.saturation, morning.saturation),
  }
}
