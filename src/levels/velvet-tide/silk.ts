import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, Craft, mat, sequence, sin, v, type Point } from '../../world/craft'
import { clamp, step } from '../../world/motion'

import { pennant } from './pennant'

export function silk(root: T.Group) {
  const textile = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.847,
    side: T.DoubleSide,
  })
  const flagsilk = textile.clone()
  flagsilk.customProgramCacheKey = () => 'silk-and-foil'
  flagsilk.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 weave;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nweave=uv;')
    s.fragmentShader =
      'varying vec2 weave;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       vec2 p=(weave-vec2(.278,.5))*vec2(3.18,1.);
       float edge=min(min(weave.x,1.-weave.x)*3.,min(weave.y,1.-weave.y));
       float line=min(edge,abs(edge-.083)*1.51);
       float radius=length(p);
       float ray=abs(p.x*p.y)*7.+radius*.413;
       float mark=min(abs(radius-.291)*.78,ray*.33);
       float foil=1.-smoothstep(.004,.031,min(line,mark));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.627,.213),foil);
    `,
      )
  }
  const h = new Craft(root, 'Festival lines')
  const flags: ReturnType<typeof pennant>[] = []
  const staffs: Point[] = [
    [-6.489, 9.901, 1.486],
    [6.489, 9.901, 1.486],
    [-8.673, 8.467, -0.572],
  ]
  for (const [i, pt] of staffs.entries()) {
    const flag = pennant(i)
    const mesh = new T.Mesh(flag.geometry, flagsilk)
    mesh.name = 'Silk pennant'
    mesh.position.set(...pt)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.raycast = (ray, hits) => T.Mesh.prototype.raycast.call(mesh, ray, hits)
    h.root.add(mesh)
    flags.push(flag)
    for (const j of [0, 0.619])
      h.ring([pt[0], pt[1] - j, pt[2]], 0.072, 0.013, 0xb07333, mat.gold, [Math.PI / 2, 0, 0])
  }
  const rand = sequence(60473)
  const streamers: T.Group[] = []
  function festoon(from: Point, to: Point, sag: number, n: number) {
    const a = v(...from),
      b = v(...to)
    const arc = (u: number) =>
      a
        .clone()
        .lerp(b, u)
        .add(v(0, -4 * sag * u * (1 - u), 0))
    h.line(
      Array.from({ length: 15 }, (_, i) => arc(i / 14).toArray()),
      0.017,
      0x8b502b,
      mat.wood,
      28,
    )
    const theta = Math.atan2(a.z - b.z, b.x - a.x)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        pt = arc(t)
      h.rod(
        pt.toArray(),
        pt
          .clone()
          .add(v(0, -0.086, 0))
          .toArray(),
        0.029,
        0x875f31,
        mat.gold,
        0.036,
        6,
      )
      h.ball(
        pt
          .clone()
          .add(v(0, -0.101, 0))
          .toArray(),
        [0.044, 0.054, 0.044],
        new T.Color(0xffc968).multiplyScalar(2.166),
        mat.glow,
      )
      if (i === 0 || i % 2 === 0) continue
      const base = new T.Group()
      const centre = arc(t + 0.5 / n)
      base.position.copy(centre)
      base.rotation.y = theta
      h.root.add(base)
      const flag = new Craft(base, 'Swallowtail')
      const w = (b.distanceTo(a) / n) * 0.643
      const height = 0.294 + 0.16 * rand()
      const cloth = new T.BufferGeometry()
      cloth.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [
            -w,
            0.024,
            0,
            w,
            0.024,
            0,
            -w * 0.59,
            -height,
            0.014,
            0,
            -height * 0.653,
            0.074,
            w * 0.59,
            -height,
            0.012,
          ],
          3,
        ),
      )
      cloth.setIndex([0, 1, 3, 0, 3, 2, 3, 1, 4])
      smooth(cloth)
      flag.part(cloth, [0, 0, 0], [1, 1, 1], i % 4 === 1 ? 0x92172b : 0xc69432, textile)
      flag.build()
      streamers.push(flag.root)
    }
  }
  festoon([-8.673, 7.206, -0.56], [-7.228, 6.886, 0.711], 0.472, 7)
  festoon([-8.673, 6.567, -0.56], [-7.206, 4.608, 0.811], 0.654, 7)
  festoon([7.354, 6.733, 1.992], [8.474, 5.003, 5.093], 0.782, 11)
  festoon([8.474, 4.716, 5.093], [8.576, 1.306, 7.621], 0.483, 9)
  action(h.build(), 'wind', 'Pennants')
  let clock = 0
  return {
    reset() {
      clock = 0
      flags.forEach((f) => {
        f.reset()
        f.draw()
      })
    },
    advance(wind: number) {
      clock += step
      flags.forEach((f) => f.tick(clock, wind))
    },
    draw(wind: number) {
      flags.forEach((f) => f.draw())
      streamers.forEach((o, i) => {
        o.rotation.x = 0.417 * clamp(0.446 + wind, 0, 1) * sin(3.39 * clock + i * 2.8)
        o.rotation.z = -0.216 - 0.112 * sin(2.66 * clock - i * 1.447)
      })
    },
  }
}
