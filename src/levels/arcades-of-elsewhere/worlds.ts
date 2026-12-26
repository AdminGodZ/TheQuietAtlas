import * as T from 'three'
import site from './layout.json' with { type: 'json' }

// The five worlds as a painter's notes: which colours a square is mixed from,
// where the light stands and what the sky does. The model only stores which
// paint covers a surface, so the same stone can be five different ones.
export interface World {
  sun: [number, number, number]
  // What an open sky and sunlit ground send into the shade.
  sky: [number, number, number]
  glow: [number, number, number]
  // The sky from overhead to the horizon, and the ring around the sun.
  heaven: [number, number, number]
  halo: [number, number, number]
  sea: [number, number]
}
export const worlds: World[] = [
  // Morning
  {
    sun: [2.85, 2.08, 1.46],
    sky: [0.3, 0.5, 0.6],
    glow: [1.45, 0.86, 0.66],
    heaven: [0x0b6a68, 0x63b7a0, 0xffdf94],
    halo: [0.7, 0.42, 0.16],
    sea: [0x127a78, 0x86d2ba],
  },
  // Noon
  {
    sun: [2.4, 2.22, 1.95],
    sky: [0.2, 0.38, 0.8],
    glow: [0.95, 0.6, 0.42],
    heaven: [0x0a3fa6, 0x2b80dc, 0xc4e8f6],
    halo: [0.5, 0.5, 0.45],
    sea: [0x0a55b4, 0x36a0dc],
  },
  // Storm
  {
    sun: [0.62, 0.6, 0.74],
    sky: [0.5, 0.52, 0.7],
    glow: [0.3, 0.28, 0.4],
    heaven: [0x211f38, 0x4b4870, 0xa79bb6],
    halo: [0.08, 0.07, 0.1],
    sea: [0x232844, 0x5a5d84],
  },
  // Winter
  {
    sun: [1.95, 1.5, 1.2],
    sky: [0.3, 0.5, 0.84],
    glow: [0.62, 0.72, 0.95],
    heaven: [0x74abd8, 0xb4d4ea, 0xfae8dc],
    halo: [0.5, 0.42, 0.36],
    sea: [0x9fc6dc, 0xe2eff5],
  },
  // Night
  {
    sun: [0.6, 1.12, 1.02],
    sky: [0.03, 0.105, 0.11],
    glow: [0.16, 0.34, 0.28],
    heaven: [0x010b10, 0x05282c, 0x17605a],
    halo: [0.12, 0.2, 0.18],
    sea: [0x021417, 0x0a4442],
  },
]

// sRGB for morning, noon, storm, winter and night. A single colour serves all.
type Mix = number | [number, number, number, number, number]
const tins: Record<string, Mix> = {
  wall: [0xfbdacb, 0xfdfaf2, 0x8d90a6, 0xd3e0ec, 0x7fa196],
  trim: [0xfff2e6, 0xffffff, 0xa6a8bb, 0xeaf2f8, 0x93b4a7],
  soffit: [0xd98f6d, 0xd5e2ea, 0x5b5b78, 0x93afc9, 0x3f625c],
  floor: [0xf0b98a, 0xcb6a40, 0x5d5f74, 0xdbe6f0, 0x47695f],
  border: [0xf6d9b8, 0xecbd98, 0x6e7089, 0xc9d8e5, 0x5d8176],
  step: [0xf8dfc6, 0xf6e9da, 0x7c7e96, 0xdce7f0, 0x6e9186],
  rock: [0xcf9a72, 0xe2d8c8, 0x55576d, 0xa5b8c9, 0x3f5f59],
  brick: [0xb23f27, 0xc8452a, 0x6a3644, 0x9a5a5a, 0x4c2f33],
  course: [0xf2cdb0, 0xf7ead8, 0x86818f, 0xdfe6ec, 0x86a093],
  tile: [0xbb5a3a, 0xc9532f, 0x57404f, 0x8f6a6c, 0x3b3a3c],
  fresh: [0xd98a63, 0xe08a5e, 0x87707e, 0xb99a98, 0x5f6f66],
  mortar: [0xe9dcc6, 0xf3eee2, 0x8f8f9d, 0xdfe5ea, 0x7f998e],
  marble: [0xf6efe4, 0xffffff, 0xb9bccb, 0xeaf1f7, 0xb4cfc4],
  shutter: [0x3f7d6c, 0x2f7f86, 0x35495a, 0x5c8a94, 0x1f4540],
  pane: [0x2c4a4c, 0x27476a, 0x2a2c40, 0x54718a, 0xffc46a],
  dark: [0x2f2426, 0x33303c, 0x1b1a26, 0x35455a, 0x0a1a1c],
  iron: [0x33403f, 0x2f3944, 0x24262f, 0x3b4855, 0x15282a],
  brass: 0xd9a441,
  wood: [0x8b5a3a, 0x95603c, 0x4d3f48, 0x7a6a66, 0x3d3a34],
  dial: [0xfaf3e2, 0xffffff, 0xc4c6d2, 0xf2f6f9, 0xffe9b0],
  pot: [0xc8683f, 0xcf6338, 0x6a4a55, 0x9d7470, 0x4f3f3a],
  leaf: [0x3f7a55, 0x4d8a3a, 0x35524c, 0x8fa9a8, 0x1f4a3f],
  bark: [0x7d5a44, 0x86614a, 0x453e4a, 0x5d5a62, 0x2f3b38],
  flag: [0xd9502f, 0xe0472a, 0x7a3b52, 0xc2555a, 0x8a3b38],
  engine: [0x2a3234, 0x2a2e36, 0x1f2028, 0x333c48, 0x101c1e],
  crimson: [0xc23a2a, 0xd23b27, 0x74304a, 0xb0484c, 0x6b2a2c],
  carriage: [0x3f6f66, 0x2f6f86, 0x3a4458, 0x5a7f92, 0x1f4744],
  plume: [0xfff4e2, 0xffffff, 0xb7b6c6, 0xf3f8fc, 0xb8d6cb],
  snow: 0xf4f9ff,
  ice: 0xbfe3f5,
  water: [0x8fd0c4, 0x5fb0d8, 0x7f86a6, 0xcfe6f2, 0x4fd6c0],
  feather: [0xe8dfd2, 0xe9ebec, 0xd8dbea, 0xeef4fa, 0xcfe4dc],
  quill: [0xf3e2c4, 0xf5ecd8, 0xc9c8d4, 0xe6eaf0, 0xb9cfc4],
  horn: [0xe2b98f, 0xe8c39c, 0xa8929c, 0xd8bfb4, 0x9aa08c],
  eye: 0x15161f,
  blade: 0xffe9c0,
  gold: 0xf2b53a,
  silver: 0xdfe9f2,
  star: 0x6fb4ff,
  rail: [0x8d7a6c, 0x9a8f84, 0x5d5f70, 0x9fb0bd, 0x4a5f5a],
  earth: [0xd9b478, 0xe0b184, 0x4f5268, 0xe6eef5, 0x3b5a52],
  fruit: [0xf08a24, 0xf7c531, 0xb0673f, 0xd99a5a, 0xa8662c],
  cloth: [0xd8543a, 0xf0b429, 0x5a4a78, 0x7fa4c4, 0x2f6a66],
  cable: 0x2a2a2e,
  iris: 0x3f6fa8,
  claw: [0x9a7a66, 0x9c8070, 0x6f6470, 0x8f8480, 0x5f6a60],
  cheek: [0xf6cdb4, 0xf8d6c4, 0xc8b0b8, 0xeccfca, 0xb4b8a4],
  pearl: [0xe6f0e8, 0xe4f2f6, 0xccd2e8, 0xdcf0fa, 0xbfe8dc],
  opal: [0xf3d9b0, 0xf4dfb8, 0xc4b2cc, 0xeed6c8, 0xd4dcae],
  lagoon: [0xb4d3cb, 0xa8cfe2, 0xa0a4cc, 0xb0cfe2, 0x86cbbd],
}
// How much a paint shines, and whether it is a metal.
const polish: Record<string, number> = {
  marble: 0.32,
  pane: 0.7,
  iron: 0.35,
  brass: 0.95,
  gold: 0.97,
  silver: 0.96,
  star: 0.94,
  dial: 0.3,
  engine: 0.55,
  crimson: 0.4,
  carriage: 0.4,
  eye: 0.85,
  water: 0.8,
  ice: 0.75,
  tile: 0.16,
  fruit: 0.3,
  horn: 0.25,
  iris: 0.8,
  claw: 0.4,
  pearl: 0.1,
  opal: 0.12,
  lagoon: 0.14,
}
export const paint = (name: string) => site.paints.indexOf(name)

// One row of paints for every world. The alpha channel keeps the polish.
export function palette() {
  const wide = 64
  const data = new Float32Array(wide * worlds.length * 4)
  const c = new T.Color()
  site.paints.forEach((name, i) => {
    const mix = tins[name] ?? 0xff00ff
    worlds.forEach((_, w) => {
      c.set(typeof mix === 'number' ? mix : mix[w]!)
      data.set([c.r, c.g, c.b, polish[name] ?? 0], (w * wide + i) * 4)
    })
  })
  const map = new T.DataTexture(data, wide, worlds.length, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}

const all = (pick: (w: World) => [number, number, number]) => ({
  value: worlds.map((w) => new T.Vector3(...pick(w))),
})
const tones = (pick: (w: World) => number) => ({ value: worlds.map((w) => new T.Color(pick(w))) })
export const climate = {
  sunAt: { value: site.suns.map((s) => new T.Vector3(...s).normalize()) },
  sunCol: all((w) => w.sun),
  skyCol: all((w) => w.sky),
  glowCol: all((w) => w.glow),
  halo: all((w) => w.halo),
  zenith: tones((w) => w.heaven[0]),
  middle: tones((w) => w.heaven[1]),
  horizon: tones((w) => w.heaven[2]),
  deep: tones((w) => w.sea[0]),
  shallow: tones((w) => w.sea[1]),
}
export const climateCode = `
// The sea is not as wide as it looks, so its edge lies a little below eye level.
float edgeDip(){return cameraPosition.y/99.;}
uniform vec3 sunAt[5],sunCol[5],skyCol[5],glowCol[5],halo[5],zenith[5],middle[5],horizon[5],deep[5],shallow[5];
vec3 heaven(int w,vec3 d){
  float y=max(d.y+edgeDip(),0.);
  vec3 c=mix(horizon[w],middle[w],smoothstep(.0,.2,y));
  c=mix(c,zenith[w],smoothstep(.12,.72,y));
  float s=max(0.,dot(d,sunAt[w]));
  return c+halo[w]*(.55*pow(s,6.)+.9*pow(s,40.));
}
`
