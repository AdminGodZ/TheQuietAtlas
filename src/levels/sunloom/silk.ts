import * as T from 'three'
import { smooth } from '../../world/normals'
import { sin, cos, panel, v, action } from '../../world/craft'
import { step, g } from '../../world/motion'
import { noiseMap } from '../../world/materials'
import layout from './layout.json' with { type: 'json' }
const { machine, cloth } = layout

function damask() {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.746, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'saffron-damask'
  m.onBeforeCompile = (s) => {
    s.uniforms.fibres = { value: noiseMap }
    s.vertexShader =
      'varying vec2 loom;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n loom=uv;')
    s.fragmentShader =
      'varying vec2 loom;uniform sampler2D fibres;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 a=loom;
     float w=min(a.x,1.-a.x);
     vec2 q=(a-vec2(.5,.804))*vec2(1.,2.776);
     float d=length(q);
     float angle=atan(q.x,q.y);
     float repeatY=abs(fract(17.*a.y)-.5);
     float petals=abs(d-.203-.046*cos(9.*angle));
     float rim=abs(d-.304);
     float cut=abs(d-.116);
     float rays=abs(length(vec2(.072*sin(11.*angle),d-.23))-.041);
     vec3 ink=vec3(.014,.063,.192);
     vec3 dye=vec3(.657,.039,.023);
     vec3 silk=vec3(.927,.547,.069);
     float edge=1.-smoothstep(.007,.012,abs(w-.107));
     float zig=1.-smoothstep(.004,.01,abs(w-.061-.028*(2.*repeatY-.5)));
     float trim=1.-smoothstep(.0003,.006,min(abs(w-.021),abs(w-.127)));
     vec3 c=mix(dye,ink,1.-smoothstep(.109,.114,w));
     float arabesque=1.-smoothstep(.004,.012,min(min(rim,petals),min(rays,cut)));
     float tip=step(.09,d)*step(d,.194)*smoothstep(.621,.691,cos(12.*angle+3.*d));
     float line=1.-smoothstep(.002,.006,min(abs(a.y-.936),abs(a.y-.961)));
     float fringe=step(.972,a.y);
     float border=step(.914,a.y)*step(a.y,.972);
     c=mix(c,ink,.98*border);
     c=mix(c,silk,clamp(trim+zig+edge+arabesque+tip+line+fringe,0.,1.));
     float gem=1.-smoothstep(.082,.092,d);
     c=mix(c,vec3(.946,.841,.492),gem);
     float stamp=length((fract(vec2(6.,21.)*a)-.5));
     c=mix(c,silk,.687*step(.134,w)*step(a.y,.667)*(1.-smoothstep(.11,.14,stamp)));
     vec3 fuzz=texture2D(fibres,a*vec2(2.21,7.146)).rgb;
     diffuseColor.rgb*=c*(.838+.174*fuzz.r+.158*fuzz.g+.077*fuzz.b);
   `,
      )
  }
  return m
}
// The feed table and rounded nosing are fixed. Below that lip the world
// advances the free end at 120 Hz with structural, shear and flexural links.
export function banner(root: T.Group) {
  const N = cloth.segments[0]!,
    H = 27,
    L = cloth.segments[1]! - H
  const pins: T.Vector3[] = [],
    points: T.Vector3[] = [],
    prev: T.Vector3[] = []
  const links: { i: number; j: number; length: number; strength: number }[] = []
  const triangles: number[] = [],
    pos: number[] = [],
    uv: number[] = []
  const add = (i: number, j: number, strength: number) =>
    links.push({ i, j, length: pins[i]!.distanceTo(pins[j]!), strength })
  const flat = (z: number) => cloth.z0 + ((cloth.edge - cloth.z0) * z) / H
  for (let j = 0; j <= H + L; j++) {
    for (let i = 0; i <= N; i++) {
      const x = cloth.center + cloth.width * (i / N - 0.5)
      const p = v(x, cloth.table, flat(j))
      if (j > H) {
        const f = (j - H) / L
        const a = Math.min(Math.PI * 0.5, ((j - H) * Math.PI) / 10)
        p.z = cloth.edge + 0.367 * sin(a) + (0.023 + 0.106 * f) * sin(1.084 * i + f * 0.779) * sin(a)
        p.y -= 0.367 * (1 - cos(a)) + (Math.max(0, j - H - 5) * (cloth.drop - 0.367)) / (L - 5)
      }
      const k = points.length
      points.push(p)
      prev.push(p.clone())
      pins.push(p.clone())
      pos.push(...p.toArray())
      uv.push(i / N, j / (H + L))
      if (i && j) {
        // Leave a true feed aperture in the cloth directly over the throat plate.
        const a = machine.guide[0]!,
          b = machine.at[2]! + machine.guide[2]!
        const opening =
          j <= H &&
          x >= a - 0.023 &&
          points[k - 1]!.x <= a + 0.023 &&
          p.z >= b - 0.028 &&
          flat(j - 1) <= b + 0.028
        if (!opening) triangles.push(k - N - 2, k - 1, k, k, k - N - 1, k - N - 2)
      }
      if (j > H + 5) {
        add(k, k - N - 1, 1)
        add(k, k - 2 * N - 2, 0.447)
        if (i) {
          add(k, k - 1, 0.963)
          add(k, k - N - 2, 0.371)
        }
        if (i < N) add(k, k - N, 0.371)
        if (i >= 2) add(k, k - 2, 0.279)
      }
    }
  }
  const clothGeo = panel(pos, triangles, uv)
  ;(clothGeo.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
  const clothMesh = action(new T.Mesh(clothGeo, damask()), 'flag', 'Embroidered silk')
  clothMesh.name = 'Brocade'
  clothMesh.frustumCulled = false
  clothMesh.castShadow = clothMesh.receiveShadow = true
  root.add(clothMesh)
  const first = (N + 1) * (H + 6)
  const delta = v()
  const fringe = new T.InstancedMesh(
    new T.CylinderGeometry(0.016, 0.037, 0.17, 7),
    new T.MeshStandardMaterial({ color: 0xffb43b, roughness: 0.617 }),
    N + 1,
  )
  fringe.name = 'Gold tassels'
  fringe.raycast = () => {}
  fringe.frustumCulled = false
  root.add(fringe)
  const anchor = new T.Object3D()
  let hand = -1
  const pull = v()
  return {
    points,
    pins,
    first,
    take(point: T.Vector3, target: T.Vector3) {
      if (hand < 0) {
        let best = Infinity
        for (let i = first; i < points.length; i++) {
          const distance = points[i]!.distanceToSquared(point)
          if (distance < best) {
            hand = i
            best = distance
          }
        }
      }
      pull.copy(target)
    },
    release() {
      hand = -1
    },
    reset() {
      hand = -1
      for (let i = 0; i < points.length; i++) {
        points[i]!.copy(pins[i]!)
        prev[i]!.copy(pins[i]!)
      }
    },
    advance(t: number, gust: number) {
      for (let i = first; i < points.length; i++) {
        const p = points[i]!,
          q = prev[i]!,
          f = (i - first) / (points.length - first)
        delta.subVectors(p, q).multiplyScalar(0.971)
        q.copy(p)
        const wave = sin(2.46 * t - 5.3 * f + 0.87 * p.x) + 0.476 * cos(4.31 * t + 2.36 * p.x)
        const wind = wave * (1.03 + gust * 0.412) + 0.924 * gust
        p.add(delta)
        p.y -= g * step * step
        p.x += (0.863 + wind) * step * step
        p.z += (1.342 + wind * 1.412 - 0.731 * delta.z) * step * step
        if (hand === i) p.addScaledVector(delta.subVectors(pull, p).clampLength(0, 0.81), 0.22)
      }
      for (let j = 0; j < 6; j++) {
        for (const { i, j, length, strength } of links) {
          const a = points[i]!,
            b = points[j]!
          delta.subVectors(b, a)
          const weight = j < first ? 1 : 0.5
          delta.multiplyScalar(weight * strength * (1 - length / Math.max(0.00001, delta.length())))
          a.add(delta)
          if (j >= first) b.sub(delta)
        }
        for (let k = first; k < points.length; k++) {
          const p = points[k]!
          p.z = Math.max(p.z, 2.69)
          p.y = Math.max(p.y, 0.575)
          p.x = Math.min(-1.935, Math.max(-5.496, p.x))
        }
      }
    },
    draw() {
      const attr = clothGeo.getAttribute('position')
      for (let i = first; i < points.length; i++) {
        const p = points[i]!
        attr.setXYZ(i, p.x, p.y, p.z)
      }
      attr.needsUpdate = true
      smooth(clothGeo)
      clothGeo.computeBoundingSphere()
      for (let i = 0; i <= N; i++) {
        const p = points[points.length - 1 - i]!
        anchor.position.copy(p)
        anchor.position.y -= 0.08
        anchor.rotation.x = -0.116 * (p.z - 2.813)
        anchor.updateMatrix()
        fringe.setMatrixAt(i, anchor.matrix)
      }
      fringe.instanceMatrix.needsUpdate = true
    },
  }
}
