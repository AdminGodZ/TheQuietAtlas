import * as T from 'three'
import { v, tau, sin, cos, action, Craft, panel, type Point } from '../craft'
import { skyTime, noiseMap } from '../materials'
import { Pivot } from '../motion'

// A catenary of little nautical swallowtails and rectangular pennants.
// The fold displacement is zero across the stitched, pinned top hem.
export function flags(parent: T.Group, colors: number[], id: string) {
  const frames = new Craft(parent, 'Festival ropes'),
    twine = new T.MeshStandardMaterial({ vertexColors: true })
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.789,
  })
  const wind = { value: 0 }
  cloth.customProgramCacheKey = () => 'village-flag'
  cloth.onBeforeCompile = (s) => {
    s.uniforms.time = skyTime
    s.uniforms.breeze = wind
    s.uniforms.cells = { value: noiseMap }
    s.vertexShader =
      'uniform float time,breeze; varying vec2 sail;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       sail=uv;
       float x=time*3.61+position.x*1.741+position.z+2.043*uv.y;
       float d=sin(x)+.466*sin(x*2.32-.741*uv.x);
       transformed.z+=uv.y*(.091*d+.136*breeze+.069*sin(9.86*uv.x+time));
       transformed.y+=uv.y*uv.y*(.042*d+.071*breeze);
       transformed.x+=uv.y*(.049*d+.038*breeze);
    `,
      )
    s.fragmentShader =
      'varying vec2 sail;uniform sampler2D cells;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       float a=abs(sail.x-.5);
       float b=abs(sail.y-.423);
       float thread=texture2D(cells,sail*vec2(1.01,1.311)).g;
       float gem=abs(.736*a+b-.137);
       float line=1.-smoothstep(.009,.024,min(gem,abs(sail.y-.083)));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.77,.49),line*.862)*(.776+.176*thread+.146*cos(8.*sail.x));
    `,
      )
  }
  const pennants = new Craft(parent, 'Windblown bunting')
  return {
    line(from: Point, to: Point, sag: number, n: number, size = 0.696) {
      const a = v(...from),
        b = v(...to)
      const point = (t: number) =>
        a
          .clone()
          .lerp(b, t)
          .add(v(0, -4 * sag * t * (1 - t), 0))
      const path = Array.from({ length: 33 }, (_, j) => point(j / 32).toArray())
      frames.line(path, 0.014, 0x65402a, twine, 36)
      for (let k = 0; k < n; k++) {
        const coords: number[] = [],
          ind: number[] = [],
          uv: number[] = []
        const height = size * (0.937 + 0.081 * cos(k * 2))
        for (let j = 0; j <= 6; j++)
          for (let i = 0; i <= 7; i++) {
            const u = i / 7,
              t = j / 6
            const f = k % 3 === 0 ? 1 - 0.71 * t : 1
            const h = height * t * (k % 3 === 1 ? 1 - 0.247 * sin(Math.PI * u) : 1)
            const q = point((k + 0.5 + (u - 0.5) * f * 0.816) / n)
            const x = coords.length / 3
            coords.push(q.x, q.y - h, q.z + 0.042 * t * sin(u * tau * 1.173))
            uv.push(u, t)
            if (i && j) ind.push(x - 9, x - 1, x, x, x - 8, x - 9)
          }
        pennants.part(panel(coords, ind, uv), [0, 0, 0], [1, 1, 1], colors[k % colors.length]!, cloth)
      }
    },
    staff(p: Point, y: number) {
      frames.rod(p, [p[0], y, p[2]], 0.036, 0x476453, twine, 0.026, 10)
      frames.ball([p[0], y + 0.033, p[2]], [0.056, 0.087, 0.057], 0xd08c3c, twine)
    },
    finish() {
      frames.build()
      action(pennants.build(), id, 'Bunting')
      return (w: number) => (wind.value = w)
    },
  }
}

export function flock(
  parent: T.Group,
  id: string,
  paths: [Point, number, number][],
  white = 0xfff3db,
) {
  const birds = paths.map(([origin, width, depth], i) => {
    const feathers = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.812,
    })
    const b = new Craft(parent, 'Sea bird')
    b.ball([0, 0, 0], [0.092, 0.107, 0.227], white, feathers)
    b.ball([0, 0.056, 0.144], [0.089, 0.092, 0.091], white, feathers)
    b.rod([0, 0.042, 0.187], [0, 0.026, 0.311], 0.031, 0xe99128, feathers, 0.007, 9)
    for (const d of [-1, 1])
      b.ball([d * 0.069, 0.064, 0.184], [0.018, 0.016, 0.017], 0x1f1816, feathers)
    b.box([0, -0.013, -0.221], [0.148, 0.037, 0.206], white, feathers, [-0.17, 0, 0])
    const wings = [-1, 1].map((side) => {
      const h = new Craft(b.root, 'Feathers', [side * 0.061, 0.034, 0])
      const outline = panel(
        [
          0, 0, -0.093, 0.253, 0.112, -0.109, 0.361, 0.118, -0.124, 0.566, 0.032, -0.187, 0.478,
          0.087, -0.046, 0.302, 0.141, 0.094, 0, 0, 0.11,
        ],
        [0, 1, 6, 1, 5, 6, 1, 2, 5, 2, 4, 5, 2, 3, 4],
      )
      h.part(outline, [0, 0, 0], [side, 1, 1], white, feathers)
      for (let j = 0; j < 5; j++)
        h.ball(
          [side * (0.343 + 0.043 * j), 0.084 - 0.008 * j, -0.092 - 0.021 * j],
          [0.049, 0.014, 0.111],
          0x2e434b,
          feathers,
          [0, -0.379 * side, 0],
        )
      return h.build()
    })
    const body = action(b.build(), id, 'Sea bird')
    body.scale.setScalar(0.681 + i * 0.032)
    return { origin, width, depth, wings, body }
  })
  const rise = new Pivot(0, 4, 5, 1, 0)
  return {
    rise() {
      rise.push(2.341)
    },
    reset() {
      rise.stop()
    },
    tick(dt: number) {
      rise.advance(dt)
    },
    draw(t: number) {
      for (const [k, { origin, width, depth, body, wings }] of birds.entries()) {
        const a = 0.206 * t + 0.872 * k,
          b = 0.64 * sin(1.461 * t + 3.713 * k)
        body.position.set(
          origin[0] + width * sin(a),
          origin[1] + 0.68 * sin(1.733 * a) + rise.angle,
          origin[2] + depth * cos(a),
        )
        body.rotation.set(0.139 * cos(a), Math.atan2(width * cos(a), -depth * sin(a)), 0.176 * sin(a))
        wings.forEach(
          (w, j) =>
            (w.rotation.z =
              (j ? 1 : -1) *
              (0.113 +
                (0.169 + 0.358 * Math.max(0, b) + 0.33 * rise.angle) * cos(8.181 * t + 4.736 * k))),
        )
      }
    },
  }
}
