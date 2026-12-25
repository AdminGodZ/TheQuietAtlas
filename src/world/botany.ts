import * as T from 'three'
import { panel, v } from './craft'
import { corners } from './surface'
import { skyTime, noiseMap } from './materials'

// Sample a top-down depth field directly from the authored stonework. This
// keeps bulbs rooted on newly carved ledges without shipping a second mesh.
export function groundHeight(surfaces: T.Object3D[], radius = 15, density = 20) {
  const n = radius * density * 2 + 1,
    heights = new Float32Array(n * n).fill(-10)
  for (const root of surfaces) {
    root.updateWorldMatrix(true, true)
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry,
        p = g.attributes.position,
        idx = g.index?.array
      // A coat may still be growing. The skin under it carries the shape.
      if (!p) return
      const at = corners(p, o.matrixWorld)
      for (let k = 0; k < p.count; k++) {
        at[k * 3] = (at[k * 3]! + radius) * density
        at[k * 3 + 2] = (at[k * 3 + 2]! + radius) * density
      }
      for (let i = 0; i < (idx?.length ?? p.count); i += 3) {
        const a = (idx ? idx[i]! : i) * 3,
          b = (idx ? idx[i + 1]! : i + 1) * 3,
          c = (idx ? idx[i + 2]! : i + 2) * 3
        const px = at[a]!,
          py = at[a + 1]!,
          pz = at[a + 2]!,
          qx = at[b]!,
          qz = at[b + 2]!,
          rx = at[c]!,
          rz = at[c + 2]!
        const dx = qx - px,
          dz = qz - pz,
          ex = rx - px,
          ez = rz - pz
        const denom = dx * ez - dz * ex
        if (Math.abs(denom) < 0.00001) continue
        const dy = at[b + 1]! - py,
          ey = at[c + 1]! - py
        const x0 = Math.max(0, Math.ceil(Math.min(px, qx, rx))),
          x1 = Math.min(n - 1, Math.max(px, qx, rx))
        const z0 = Math.max(0, Math.ceil(Math.min(pz, qz, rz))),
          z1 = Math.min(n - 1, Math.max(pz, qz, rz))
        for (let z = z0; z <= z1; z++)
          for (let x = x0; x <= x1; x++) {
            const u = ((x - px) * ez - (z - pz) * ex) / denom
            const w = ((z - pz) * dx - (x - px) * dz) / denom
            if (u >= 0 && w >= 0 && u + w <= 1) {
              const k = z * n + x
              heights[k] = Math.max(heights[k]!, py + u * dy + w * ey)
            }
          }
      }
    })
  }
  return (x: number, z: number) => {
    if (Math.abs(x) > radius || Math.abs(z) > radius) return -10
    return heights[Math.round((z + radius) * density) * n + Math.round((x + radius) * density)]!
  }
}

export class Leaves {
  private pos: number[] = []
  private indices: number[] = []
  private colors: number[] = []
  private tex: number[] = []
  private u = v()
  private mid = v()
  private along = v()
  private paint = new T.Color()
  constructor(readonly gust: { value: number }) {}
  blade(a: T.Vector3, b: T.Vector3, r: number, c: T.ColorRepresentation, roll = 0, camber = 0.44) {
    const k = this.pos.length / 3
    const d = this.along.subVectors(b, a).normalize()
    const axis = this.u.set(d.z, 0, -d.x)
    if (axis.lengthSq() < 0.001) axis.set(1, 0, 0)
    axis.normalize().applyAxisAngle(d, roll).multiplyScalar(r)
    if (camber < 0.25 || r > 0.077) {
      const tone = this.paint.set(c)
      for (let i = 0; i <= 4; i++) {
        const t = i * 0.25
        const w =
          i === 0
            ? 0.026
            : i === 4
              ? camber < 0.25
                ? 0.394
                : 0.031
              : Math.sin(Math.PI * t) ** (camber < 0.25 ? 0.47 : 0.873)
        const m = this.mid.lerpVectors(a, b, t)
        for (let j = -1; j <= 1; j++) {
          const at = this.pos.length / 3
          this.pos.push(
            m.x + j * w * axis.x,
            m.y + r * w * (1 - Math.abs(j)) * camber - 0.317 * r * t * (1 - t) + j * w * axis.y,
            m.z + j * w * axis.z,
          )
          const k = (0.68 + 0.403 * t) * (j === 0 ? 1.203 : 0.917)
          this.colors.push(tone.r * k, tone.g * k, tone.b * k)
          this.tex.push((j + 1) / 2, t)
          if (i && j > -1) this.indices.push(at - 4, at - 3, at, at - 4, at, at - 1)
        }
      }
      return
    }
    const m = this.mid.lerpVectors(a, b, 0.438)
    this.pos.push(
      a.x,
      a.y,
      a.z,
      m.x - axis.x,
      m.y - axis.y,
      m.z - axis.z,
      m.x,
      m.y + r * camber,
      m.z,
      m.x + axis.x,
      m.y + axis.y,
      m.z + axis.z,
      b.x,
      b.y,
      b.z,
    )
    this.indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 2, k + 2, k + 4, k + 3)
    this.tex.push(0.5, 0, 0, 0.448, 0.5, 0.448, 1, 0.448, 0.5, 1)
    const tone = this.paint.set(c)
    for (const value of [0.342, 0.886, 1.272, 0.798, 1.06])
      this.colors.push(tone.r * value, tone.g * value, tone.b * value)
  }
  finish(parent: T.Object3D, label: string, flex = 0.04) {
    const g = panel(this.pos, this.indices, this.tex)
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.734 })
    m.customProgramCacheKey = () => 'veined-leaves'
    m.onBeforeCompile = (s) => {
      const vary = 'varying vec3 gardenSite; varying vec2 leafUv;\n'
      s.uniforms.clock = skyTime
      s.uniforms.strength = this.gust
      s.uniforms.flex = { value: flex }
      s.uniforms.grain = { value: noiseMap }
      s.vertexShader =
        vary +
        'uniform float clock, strength, flex;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        leafUv=uv;
        gardenSite=(modelMatrix*vec4(position,1.)).xyz;
        float phase=clock*1.857+gardenSite.y*1.877-gardenSite.x*.579+.474*gardenSite.z;
        float breeze=sin(phase)+.335*cos(phase*2.716+gardenSite.x*1.914);
        transformed+=(.205+.795*uv.y)*flex*vec3(breeze+strength,.56*cos(phase)-.164*strength,.415*breeze)*(1.+.609*strength);
      `,
        )
      s.fragmentShader =
        vary +
        'uniform sampler2D grain;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        float vein=abs(leafUv.x-.5);
        float side=1.-smoothstep(.0,.09,abs(fract(leafUv.y*6.1-vein*1.797)-.5));
        float n=texture2D(grain,gardenSite.xz*1.39+gardenSite.y).g;
        diffuseColor.rgb*=.837+.238*n+.113*side+.304*(1.-smoothstep(.008,.039,vein));
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
         vec3 outside=transformDirectionByInverseViewMatrix(normal,viewMatrix);
         vec3 eye=normalize(cameraPosition-gardenSite);
         float edge=pow(1.-abs(clamp(dot(outside,eye),-1.,1.)),2.);
         outgoingLight+=diffuseColor.rgb*vec3(.681,.593,.318)*(.18+.537*edge);
         #include <opaque_fragment>
      `,
          )
    }
    const mesh = new T.Mesh(g, m)
    mesh.name = label
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}
