import * as T from 'three'
import { sequence } from '../../world/random'
import { base, dome, halls, reach, ruin } from './house'
import { dusk, uniforms as shared } from './dusk'

// Every pane is a flat sheet that sits a little differently in its putty, so each
// one holds another piece of the sunset. "edge" is the way to the nearest break.
const { sin, cos, PI } = Math
type Corner = T.Vector3
interface Batch {
  position: number[]
  normal: number[]
  uv: number[]
  pane: number[]
  index: number[]
}
const batch = (): Batch => ({ position: [], normal: [], uv: [], pane: [], index: [] })

function sheets(seed: number) {
  const random = sequence(seed)
  const now = batch(),
    whole = batch()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3(),
    p = new T.Vector3()
  // Corners in the order lower left, lower right, upper left, upper right, seen from outside.
  function sheet(q: [Corner, Corner, Corner, Corner], state: 'whole' | 'broken' | 'gone', bare = false) {
    const [c00, c10, c01, c11] = q
    const at = (x: number, y: number) =>
      p
        .copy(c00)
        .multiplyScalar((1 - x) * (1 - y))
        .addScaledVector(c10, x * (1 - y))
        .addScaledVector(c01, (1 - x) * y)
        .addScaledVector(c11, x * y)
    a.copy(c10).sub(c00).add(c11).sub(c01)
    b.copy(c01).sub(c00).add(c11).sub(c10)
    const wide = a.length() / 2,
      high = b.length() / 2
    n.crossVectors(a, b).normalize()
    // Most lie nearly true. A few have slipped, and catch another part of the sky.
    const loose = random() < 0.2 ? 0.34 : 0.09
    n.addScaledVector(a, ((random() - 0.5) * loose) / wide).addScaledVector(
      b,
      ((random() - 0.5) * loose) / high,
    )
    n.normalize()
    const own = random(),
      dirt = random()
    const put = (to: Batch, x: number, y: number, edge: number) => {
      at(x, y)
      to.position.push(p.x, p.y, p.z)
      to.normal.push(n.x, n.y, n.z)
      to.uv.push(x * wide, y * high)
      to.pane.push(own, dirt, edge, wide)
      return to.position.length / 3 - 1
    }
    const full = (to: Batch) => {
      const k = [put(to, 0, 0, 1), put(to, 1, 0, 1), put(to, 0, 1, 1), put(to, 1, 1, 1)] as const
      to.index.push(k[0], k[1], k[3], k[0], k[3], k[2])
    }
    if (state === 'whole') return full(now)
    full(whole)
    if (state === 'gone' && (bare || random() > 0.6)) return
    const small = Math.min(wide, high)
    if (state === 'gone') {
      // Only teeth are left in the putty.
      for (let k = 0; k < 3; k++) {
        const side = Math.floor(random() * 4),
          from = 0.7 * random(),
          to = from + 0.12 + 0.25 * random(),
          deep = 0.1 + 0.32 * random(),
          tip = from + (to - from) * (0.2 + 0.6 * random())
        const on = (l: number, d: number): [number, number] =>
          side === 0 ? [l, d] : side === 1 ? [l, 1 - d] : side === 2 ? [d, l] : [1 - d, l]
        const i = [
          put(now, ...on(from, 0), 0.05),
          put(now, ...on(to, 0), 0.05),
          put(now, ...on(tip, deep), 0),
        ]
        now.index.push(i[0]!, i[1]!, i[2]!)
      }
      return
    }
    // A blow leaves a hole with a few long straight sides, and cracks that run to the frame.
    const cx = 0.25 + 0.5 * random(),
      cy = 0.3 + 0.45 * random(),
      count = 6 + Math.floor(random() * 4),
      turn = random() * 6.3
    const corners: { inner: [number, number]; outer: [number, number]; gap: number }[] = []
    for (let i = 0; i < count; i++) {
      const t = turn + ((i + 0.75 * (random() - 0.5)) / count) * 2 * PI
      const dx = cos(t) + 1e-5,
        dy = sin(t) + 1e-5
      const out = Math.min(dx > 0 ? (1 - cx) / dx : -cx / dx, dy > 0 ? (1 - cy) / dy : -cy / dy)
      const r = random() < 0.24 ? 1 : 0.22 + 0.62 * random() ** 1.3
      corners.push({
        inner: [cx + dx * out * r, cy + dy * out * r],
        outer: [cx + dx * out, cy + dy * out],
        gap: out * (1 - r) * small,
      })
    }
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % count]!
      const a = put(now, ...p.inner, 0),
        b = put(now, ...p.outer, p.gap),
        c = put(now, ...q.outer, q.gap),
        d = put(now, ...q.inner, 0)
      now.index.push(a, b, c, a, c, d)
      // Fill the corner of the frame between two rays.
      const x = Math.abs(p.outer[0] - q.outer[0]) > 1e-3 && Math.abs(p.outer[1] - q.outer[1]) > 1e-3
      if (x) {
        const ex = [p.outer[0], q.outer[0]].find((n) => n < 1e-3 || n > 0.999) ?? 0,
          ey = [p.outer[1], q.outer[1]].find((n) => n < 1e-3 || n > 0.999) ?? 0
        now.index.push(b, put(now, ex, ey, 1), c)
      }
      if (random() < 0.55 && p.gap > 0.08) {
        // A crack is a hairline that catches the light.
        const w = 0.003 / wide
        const e = [0, 1].map((k) => [
          put(now, p.inner[0] + (k - 0.5) * w, p.inner[1] + (k - 0.5) * w, 0),
          put(now, p.outer[0] + (k - 0.5) * w * 0.3, p.outer[1] - (k - 0.5) * w * 0.3, 0),
        ])
        now.index.push(e[0]![0]!, e[1]![0]!, e[1]![1]!, e[0]![0]!, e[1]![1]!, e[0]![1]!)
      }
    })
  }
  const state = (age: number) => {
    const r = random()
    return r < age * 0.72 ? 'gone' : r < age * 1.35 + 0.05 ? 'broken' : 'whole'
  }
  return { sheet, state, random, now, whole }
}

function geometry(b: Batch) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(b.normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
  g.setAttribute('pane', new T.Float32BufferAttribute(b.pane, 4))
  g.setIndex(b.index)
  return g
}

// Shrink a pane by the width of its bars.
function inset(q: [Corner, Corner, Corner, Corner], by: number) {
  const m = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25)
  return q.map((c) => c.clone().lerp(m, by / Math.max(by, c.distanceTo(m)))) as typeof q
}

type Hall = (typeof halls)[number]
function glaze(b: Hall, seed: number, age: (i: number, angle: number) => number, last = b.ribs) {
  const s = sheets(seed)
  const rows = [
    [-2, -1],
    [-1, 0],
  ]
  for (let angle = 0; angle < 176; angle += 11.3) rows.push([angle, angle + 11.3])
  const at = (i: number, v: number) =>
    v < 0 ? b.wall(i, v < -1 ? base + 0.03 : 1.6) : v === 0 ? b.wall(i, b.eaves) : b.arch(i, v)
  for (let i = -1; i < last; i++)
    for (const half of [0, 0.5]) {
      if ((i < 0 && !half) || (i === b.ribs - 1 && half)) continue
      const limit = Math.min(b.ends[Math.max(i, 0)]!, b.ends[Math.min(i + 1, b.ribs - 1)]!)
      for (const [low, high] of rows as [number, number][]) {
        if (high > limit) continue
        const a = i + half,
          c = a + 0.5
        const q = inset([at(c, low), at(a, low), at(c, high), at(a, high)], 0.024)
        const old = age(i + half, Math.max(0, high))
        s.sheet(q, s.state(old), old > 1)
      }
    }
  return s
}

function glazeDome() {
  const s = sheets(907)
  const parts = (row: number) => (row < 4 ? 3 : row < 8 ? 2 : 1)
  for (let k = 0; k < 16; k++) {
    const whole = Math.min(reach(k), reach(k + 1))
    // The front is open. Glass thins out towards it and towards the storm side.
    const front = Math.max(0, -cos((2 * PI * (k + 0.5)) / 16)),
      side = Math.max(0, sin((2 * PI * (k + 0.5)) / 16))
    const age = 0.13 + 0.5 * front + 0.24 * side
    if (whole < 0.2) continue
    if (k !== 11 && k !== 12)
      for (let m = 0; m < 3; m++) {
        const a = k + m / 3,
          c = k + (m + 1) / 3
        for (const [low, high] of [
          [base + 0.03, 1.75],
          [1.75, dome.wall],
        ] as const) {
          const at = (i: number, y: number) => dome.ring(i, dome.radius, y)
          s.sheet(inset([at(c, low), at(a, low), at(c, high), at(a, high)], 0.024), s.state(age * 0.9))
        }
      }
    for (let row = 0; row < 12; row++) {
      if ((row + 1) / 12 > whole + 0.001) break
      const n = parts(row)
      for (let m = 0; m < n; m++) {
        const a = k + m / n,
          c = k + (m + 1) / n
        const q = inset(
          [
            dome.skin(c, row / 12),
            dome.skin(a, row / 12),
            dome.skin(c, (row + 1) / 12),
            dome.skin(a, (row + 1) / 12),
          ],
          0.024,
        )
        s.sheet(q, s.state(age + 0.012 * row))
      }
    }
  }
  // The lantern.
  const [r, y] = dome.along(1)
  const c = dome.origin
  for (let k = 0; k < 16; k++) {
    const at = (i: number, h: number) => {
      const t = (2 * PI * i) / 16
      return new T.Vector3(c.x + r * cos(t), y + h, c.z + r * sin(t))
    }
    s.sheet(inset([at(k, 0.12), at(k + 1, 0.12), at(k, 1.1), at(k + 1, 1.1)], 0.02), s.state(0.24))
  }
  return s
}

export function glass(root: T.Object3D) {
  const uniforms = { ...shared, heal: { value: 0 }, source: { value: new T.Vector3() } }
  // The panes as they are, and once more all of them whole, which only the end shows.
  const paint = (healed: boolean) =>
    new T.ShaderMaterial({
      uniforms,
      defines: healed ? { HEALED: 1 } : {},
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 pane;varying vec4 own;varying vec3 site,up;varying vec2 flat_;
    void main(){
      own=pane;up=normal;flat_=uv;
      vec4 p=modelMatrix*vec4(position,1.);site=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `${dusk}
    varying vec4 own;varying vec3 site,up;varying vec2 flat_;uniform float heal;uniform vec3 source;
    void main(){
      // A wave of light goes out from the sword. Behind it the glass is whole again.
      float behind=heal*25.-distance(site,source)-.5*own.x;
      float passed=smoothstep(0.,1.1,behind),flash=heal>0.?exp(-sq((behind-.7)*1.15)):0.;
      #ifdef HEALED
        if(passed<=0.)discard;
      #endif
      // Seen from its edge a sheet is thinner than a pixel, and what is
      // interpolated across it runs past both ends.
      float broken=clamp(own.z,0.,2.),rim=clamp(min(min(flat_.x,own.w-flat_.x),flat_.y),0.,2.);
      vec3 eye=normalize(cameraPosition-site);
      vec2 q=flat_+own.x*vec2(7.3,3.1);
      vec3 slow=texture2D(grain,q*.23).rgb,fine=texture2D(grain,q*vec2(1.7,.9)).rgb;
      // Old glass is not flat. The sky in it swims.
      vec3 n=normalize(up+.07*(vec3(slow.r,slow.g,fine.r)-.5));
      if(dot(n,eye)<0.)n=-n;
      float facing=clamp(dot(n,eye),0.,1.);
      vec3 r=reflect(-eye,n);
      vec3 mirrored=r.y>0.?dusk(r,.6)+disc(r):heaven(vec3(r.x,.02,r.z))*vec3(.2,.17,.24);
      float shine=.035+.96*pow(1.-facing,3.2);
      float through=pow(max(0.,dot(-eye,setting)),7.);
      // A long gleam that slides over the pane as one walks past.
      float slide=flat_.x*.8+flat_.y*.55+own.x*3.+dot(eye,vec3(1.7,.6,-.9))*1.3+.12*slow.r;
      float f=fract(slide*.55);
      float gleam=(smoothstep(.36,.4,f)-smoothstep(.55,.6,f))+.6*(smoothstep(.64,.66,f)-smoothstep(.69,.71,f));
      gleam*=smoothstep(.45,.75,own.y)*(.6+.8*fine.r)*(1.-.6*facing*facing);
      // Dust in the corners, tears of rain, and a tide line where two panes lap.
      float dirt=.02*own.y+.26*exp(-rim*30.)+.12*smoothstep(.6,.88,texture2D(grain,q*vec2(2.6,.21)).r)*slow.g;
      dirt+=.07*smoothstep(.62,.85,slow.r)*fine.g;
      vec3 dust=heaven(vec3(-eye.x,.12,-eye.z))*(.4+1.5*through)+vec3(.05,.04,.05);
      // The thicker one looks through it, the more of its sea green it shows.
      float depth=.075+.04*own.x+.1*(1.-facing)+.2*exp(-rim*34.)+.4*exp(-rim*150.);
      vec3 body=vec3(.12,.62,.56)*(.42+1.2*through+.4*own.y)*(1.-.75*night);
      float cover=clamp(depth+dirt*.5,0.,.8);
      vec3 c=body*depth+dust*dirt*.5+mirrored*shine*1.1+vec3(.72,.62,.66)*gleam*.15;
      // A break shows the green heart of the glass and splits the light.
      float px=max(fwidth(own.z),1e-4);
      float line=.0065/max(.0065,px*1.1);
      float cut=(1.-smoothstep(.5,1.2,broken/max(px*1.1,.0065)))*line;
      vec3 split=.5+.5*cos(6.2831*(broken*17.+facing*2.3+flat_.x*1.7)+vec3(0.,2.1,4.2));
      float fringe=exp(-broken*21.);
      c+=split*fringe*(.035+.34*through);
      c=mix(c,vec3(.42,.8,.76)*(.5+1.3*through)+.3*split+mirrored*.2,cut*.75);
      cover=max(cover*(1.-.3*fringe),cut*.6);
      #ifdef HEALED
        c*=passed;cover*=passed;
      #endif
      // At night the warm damp air behind them holds the light of the lamps.
      c+=vec3(1.,.5,.27)*night*passed*(.06+.58*exp(-.27*site.y))*(.45+1.1*slow.r);
      c+=vec3(1.,.66,.46)*flash*(.55+.7*slow.g);
      gl_FragColor=vec4(c,cover);
      #include <colorspace_fragment>
    }`,
    })
  const material = paint(false),
    healing = paint(true)
  const house = [
    glaze(halls[0]!, 311, (i, a) => 0.17 + 0.0052 * Math.max(0, a - 40) + (i < 0 ? 0.2 : 0)),
    glaze(halls[1]!, 523, (_i, a) => 0.12 + 0.0052 * Math.max(0, a - 46), halls[1]!.ribs - 1),
    glazeDome(),
    // The far hall keeps a few panes in its wall, where there are bars to hold them.
    glaze(ruin as unknown as Hall, 77, (i, a) => (i < 0 || i > 1 || a > 0 ? 2 : 0.4), 2),
  ]
  const sheetsOf = (b: Batch, m: T.Material, order: number) => {
    const mesh = new T.Mesh(geometry(b), m)
    mesh.name = 'Panes'
    mesh.renderOrder = order
    mesh.raycast = () => {}
    root.add(mesh)
    return mesh
  }
  const mended = house.map((part) => {
    sheetsOf(part.now, material, 3)
    return sheetsOf(part.whole, healing, 3.5)
  })
  return (share: number, from: T.Vector3) => {
    uniforms.heal.value = share
    uniforms.source.value.copy(from)
    for (const m of mended) m.visible = share > 0
  }
}
