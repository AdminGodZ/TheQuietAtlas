import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, Craft, mat, PI, tau, cos, sin, type Point } from '../../world/craft'
import { noiseMap } from '../../world/materials'
import { Pivot } from '../../world/motion'

const cardinal = 0xa50e28,
  brass = 0xf4b45b,
  amber = 0xb36a26
function velvet() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.846, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'velvet-nap'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.weave = { value: noiseMap }
    shader.fragmentShader =
      'uniform sampler2D weave;varying vec2 pleats;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float fibres=texture2D(weave,pleats*vec2(5.11,2.966)).g;
          float mottling=texture2D(weave,pleats*vec2(1.3,.95)).r;
          diffuseColor.rgb*=.372+.571*mottling+.364*fibres;
          // Two woven borders, a scalloped braid and spaced lozenges.
          float x=pleats.x,y=pleats.y;
          float ink=min(abs(x-.032),abs(x-.045));
          ink=min(ink,min(abs(y-.893),abs(y-.923)));
          float embroidery=1.-smoothstep(.0012,.0037,ink);
          vec2 tile=vec2(fract(x*14.)-.5,(y-.84)*11.);
          float braid=abs(y-.846-.048*cos(x*87.9646));
          embroidery=max(embroidery,.734*(1.-smoothstep(.002,.004,braid)));
          float lozenge=abs(tile.x)+abs(tile.y)*.313;
          embroidery=max(embroidery,.746*(1.-smoothstep(.072,.103,lozenge)));
          float brocade=sin(pleats.x*89.)*cos(pleats.y*137.+cos(pleats.x*89.));
          diffuseColor.rgb*=.941+.112*brocade;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.769,.391,.083)*(.414+.891*fibres),embroidery);
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          float comb=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
          outgoingLight+=vec3(.109,.01,.019)*comb*(.792+fibres*.377);
          #include <opaque_fragment>
        `,
        )
    shader.vertexShader =
      'varying vec2 pleats;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npleats=uv;')
  }
  return m
}
const lintel = (x: number) => 6.779 + 0.911 * (1 - (x / 6.26) ** 2)
export function curtains(root: T.Group) {
  const h = new Craft(root, 'Scalloped pelmet')
  const cloth = velvet(),
    drive = new Pivot(0, 12.41, 46.1, 1, 0)
  for (let k = -2; k <= 2; k++) {
    const x = k * 2.176,
      points: number[] = [],
      colors: number[] = [],
      indices: number[] = [],
      uv: number[] = []
    const rows = 12,
      cols = 56,
      hem: Point[] = []
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const arch = sin(PI * u) ** 0.746
      const px = x + 2.234 * (u - 0.5)
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const wave = (21.6 * u + 0.226 * v + 0.14 * sin(11 * u + 2 * v)) * PI
        const roll = 0.089 * sin(PI * v * 2.68 + 1.22 * arch) + 0.036 * cos(wave) * (0.87 - 0.43 * v)
        const y = lintel(px) + 0.081 - (0.312 + 0.522 * arch) * v + 0.043 * sin(14.61 * u) * v
        const z = 2.31 + 0.167 * v + 0.112 * arch + roll
        const slot = points.length / 3
        points.push(px, y, z)
        colors.push(0.475 + 0.453 * v + 0.103 * cos(wave), 0.86, 0.754)
        uv.push(u, v)
        if (i * j)
          indices.push(slot - rows - 2, slot - rows - 1, slot, slot - rows - 2, slot, slot - 1)
        if (j === rows) hem.push([px, y, z])
      }
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape.setIndex(indices)
    smooth(shape)
    h.part(shape, [0, 0, 0], [1, 1, 1], cardinal, cloth)
    h.line(hem, 0.027, brass, mat.gold, 38)
    h.line(
      hem.map(([x, y, z]) => [x, y + 0.071, z - 0.013]),
      0.011,
      brass,
      mat.gold,
      42,
    )
    for (let j = 0; j <= cols; j++) {
      const [x, y, z] = hem[j]!
      h.rod(
        [x, y, z],
        [x + 0.011, y - (j % 5 ? 0.097 : 0.145), z],
        0.013,
        j % 2 ? brass : amber,
        mat.gold,
        0.008,
        4,
      )
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 5.393
    const cord: Point[] = []
    for (let j = 0; j <= 19; j++) cord.push([x + 0.02 * sin(0.143 * j), lintel(x) - j * 0.192, 2.786])
    h.line(cord, 0.019, brass, mat.gold, 23)
    const bottom = cord.at(-1)!
    h.ring(bottom, 0.124, 0.027, brass)
    h.rod(
      [x, bottom[1] - 0.11, 2.786],
      [x, bottom[1] - 0.429, 2.786],
      0.055,
      brass,
      mat.gold,
      0.114,
      14,
    )
    for (let j = 0; j < 12; j++) {
      h.rod(
        [x + 0.059 * cos((j * tau) / 12), bottom[1] - 0.316, 2.786 + 0.06 * sin((j * tau) / 12)],
        [x + 0.11 * cos((j * tau) / 12), bottom[1] - 0.498, 2.786 + 0.11 * sin((j * tau) / 12)],
        0.015,
        amber,
        mat.gold,
        0.011,
        5,
      )
    }
  }
  const group = action(h.build(), 'curtain', 'Velvet drapes')
  const sides = [-1, 1].map((sign) => {
    const geom = new T.BufferGeometry()
    const N = 96,
      M = 29
    const attr = new T.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3).setUsage(
      T.DynamicDrawUsage,
    )
    const tri: number[] = [],
      shade: number[] = [],
      uv: number[] = []
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const k = j * (N + 1) + i
        if (i * j) tri.push(k - N - 2, k - N - 1, k, k - N - 2, k, k - 1)
        const u = i / N,
          t = j / M,
          falloff = 0.701 + 0.264 * cos(54 * u + 0.53 * t)
        shade.push(0.331 * falloff, 0.0055, 0.018)
        uv.push(u, t)
      }
    geom.setAttribute('position', attr)
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
    geom.setIndex(tri)
    const curtain = new T.Mesh(geom, cloth)
    curtain.castShadow = curtain.receiveShadow = true
    curtain.name = sign < 0 ? 'Left drape' : 'Right drape'
    group.add(curtain)
    // Cloth changes shape. Pointer tests need its current bounds and vertices.
    curtain.raycast = (ray, hits) => T.Mesh.prototype.raycast.call(curtain, ray, hits)
    return (opening: number, t: number) => {
      for (let j = 0; j <= M; j++) {
        const v = j / M,
          gather = Math.exp(-((v - 0.655) ** 2) / 0.034)
        const fold = opening * (4.646 + 0.235 * gather + 0.321 * v)
        for (let i = 0; i <= N; i++) {
          const u = i / N
          const phase =
            56.547 * u + 0.437 * sin(6 * v + u * 7) + 0.201 * sin(t * 1.23 + v * 3.7 + sign)
          const roll = cos(phase) + 0.216 * sin(phase * 2)
          const x = sign * (0.014 + fold + u * (5.189 - fold))
          const y = 2.048 + (1 - v) * (lintel(x) - 2.177) + v ** 3 * (0.037 + 0.033 * cos(phase))
          const z =
            2.066 +
            0.055 * v +
            roll * (0.105 - 0.051 * opening * gather) +
            0.042 * sin(8.216 * v + 0.321 * t + sign) * opening
          attr.setXYZ(j * (N + 1) + i, x, y, z)
        }
      }
      attr.needsUpdate = true
      smooth(geom)
      geom.computeBoundingBox()
      geom.computeBoundingSphere()
    }
  })
  let opened = -1,
    previous = -1
  return {
    drive,
    reset() {
      drive.stop(0.229)
      opened = -1
    },
    animate(t: number) {
      if (Math.abs(drive.angle - opened) < 0.0005 && t > previous && t < previous + 0.078) return
      opened = drive.angle
      previous = t
      sides.forEach((side) => side(opened, t))
    },
  }
}
