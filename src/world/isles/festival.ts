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
        pennants.part(
          panel(coords, ind, uv),
          [0, 0, 0],
          [1, 1, 1],
          colors[k % colors.length]!,
          cloth,
        )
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

// Curved, overlapping primaries carry a raised keel between their vanes.
// Fold the wrist on recovery without changing the bird's path.
export function pinions(
  parent: T.Group,
  fabric: T.Material,
  kind: 'swift' | 'gull' | 'fulmar' | 'ibis',
) {
  const swift = kind === 'swift',
    ibis = kind === 'ibis'
  const mantle = swift ? 0x253342 : ibis ? 0xffedd3 : kind === 'fulmar' ? 0x899bb9 : 0xb9c4cc
  const tips = swift ? 0x121c2f : 0x273647
  const wings = [-1, 1].map((side) => {
    const pivot = new T.Group()
    parent.add(pivot)
    pivot.position.set(side * 0.062, 0.04, 0)
    pivot.scale.set(side, 1, 1).multiplyScalar(ibis ? 1.87 : 1)
    const arm = new Craft(pivot, 'Secondaries')
    const hand = new Craft(arm.root, 'Primaries', [0.264, 0.085, 0.063])
    function plume(craft: Craft, start: Point, end: Point, radius: number, color: number) {
      const a = v(...start),
        b = v(...end)
      const cross = v(b.z - a.z, 0, a.x - b.x).normalize()
      const coords: number[] = [],
        faces: number[] = []
      for (let i = 0; i <= 6; i++) {
        const u = i / 6
        const r = radius * (0.017 + sin(Math.PI * u ** 1.28) ** 0.63)
        const p = a.clone().lerp(b, u)
        p.y += 0.026 * sin(Math.PI * u)
        for (const sign of [-1, 0, 1]) {
          const q = p.clone().addScaledVector(cross, r * sign)
          coords.push(q.x, q.y + (sign ? 0 : 0.337 * r), q.z)
        }
        const k = i * 3
        if (i)
          faces.push(k - 3, k - 2, k, k - 2, k + 1, k, k - 2, k - 1, k + 1, k - 1, k + 2, k + 1)
      }
      craft.part(panel(coords, faces), [0, 0, 0], [1, 1, 1], color, fabric)
    }
    arm.rod([0, 0, 0.048], [0.267, 0.084, 0.061], 0.056, mantle, fabric, 0.026, 8)
    for (let i = 0; i <= 7; i++) {
      const t = i / 7
      plume(
        arm,
        [0.231 * t, 0.078 * t, 0.064],
        [0.067 + 0.24 * t, 0.086 * t, -0.133],
        0.045,
        mantle,
      )
      const end: Point = swift
        ? [0.385 - 0.341 * t, 0.031, -0.404 + 0.244 * t]
        : [0.379 - 0.299 * t, 0.025 - 0.059 * t, -0.081 - 0.156 * t]
      plume(hand, [0, 0, -0.101 * t], end, 0.044, i < 5 ? tips : mantle)
      plume(hand, [-0.021, 0.012, -0.067 * t], [end[0] * 0.72, 0.037, end[2] * 0.71], 0.039, mantle)
    }
    return { hand: hand.build(), arm: arm.build() }
  })
  return (stroke: number, lag: number) => {
    for (const { arm, hand } of wings) {
      arm.rotation.z = stroke
      hand.rotation.z = 0.54 * lag
      hand.rotation.y = 0.34 * Math.max(0, stroke - lag)
    }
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
    const kind = id === 'flight' ? 'swift' : id === 'gulls' ? 'gull' : 'fulmar'
    const swift = kind === 'swift'
    const b = new Craft(parent, kind)
    const crown = swift ? 0x24314a : white
    b.ball([0, 0, 0], [0.086, 0.098, 0.224], crown, feathers)
    b.ball([0, -0.037, 0.042], [0.081, 0.076, 0.158], swift ? 0x617387 : white, feathers)
    b.ball([0, 0.056, 0.144], [0.084, 0.087, 0.101], crown, feathers)
    b.rod(
      [0, 0.042, 0.195],
      [0, 0.036, swift ? 0.265 : 0.321],
      0.029,
      swift ? 0x171326 : 0xf0982a,
      feathers,
      0.006,
      9,
    )
    for (const d of [-1, 1]) {
      b.ball([d * 0.068, 0.069, 0.186], [0.019, 0.019, 0.016], 0x151324, feathers)
      b.ball([d * 0.078, 0.075, 0.192], [0.006, 0.006, 0.006], white, feathers)
      for (let j = 0; j < 3; j++) {
        b.ball(
          [d * (0.026 + j * 0.018), 0.006, -0.208],
          [0.028, 0.018, swift ? 0.102 + 0.054 * j : 0.143 - 0.012 * j],
          crown,
          feathers,
          [0.136, -d * (0.047 + 0.16 * j), 0],
        )
      }
    }
    const wings = pinions(b.root, feathers, kind)
    const body = action(b.build(), id, kind)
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
        body.rotation.set(
          0.139 * cos(a),
          Math.atan2(width * cos(a), -depth * sin(a)),
          0.176 * sin(a),
        )
        const beat = (id === 'flight' ? 12.7 : 8.181) * t + 4.736 * k
        const effort = 0.169 + 0.358 * Math.max(0, b) + 0.33 * rise.angle
        wings(0.113 + effort * cos(beat), effort * cos(beat - 0.92))
      }
    },
  }
}
