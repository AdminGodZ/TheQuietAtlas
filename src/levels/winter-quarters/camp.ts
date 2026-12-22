import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, Craft, tau, sin, cos, sequence, radiance, mat, type Point } from '../../world/craft'
import {
  shell,
  cap,
  wood,
  walnut,
  brass,
  bronze,
  ink,
  iron,
  cloth,
  oxblood,
  up,
  light,
  glow,
  white,
  clumps,
  rock,
} from './atelier'
import { tent } from './tent'
import { fieldInstrument } from './instrument'
import type { Models } from '../../world/models'
import type { Workings } from './workings'
import dims from './layout.json' with { type: 'json' }
import { lantern } from './lantern'
import { Pivot } from '../../world/motion'
import { noiseMap, skyTime } from '../../world/materials'

const campOrigin = dims.camp.at as Point

function woodstove(parent: T.Group, parts: Models) {
  const c = new Craft(parent, 'Portable iron stove', dims.camp.stove as Point)
  const matFire = new T.MeshBasicMaterial()
  for (const x of [-0.267, 0.267])
    for (const z of [-0.231, 0.231]) {
      c.rod([x, 0.354, z], [x * 1.292, 0.014, z * 1.329], 0.041, iron)
      c.rod([x * 1.292, -0.125, z * 1.329], [x * 1.292, 0.032, z * 1.329], 0.068, bronze)
    }
  c.box([0, 0.572, 0], [0.862, 0.706, 0.696], 0x244348, shell, [0, 0, 0], true)
  for (const y of [0.274, 0.938]) {
    c.box([0, y, 0], [0.903, 0.066, 0.761], iron, mat.gold, [0, 0, 0], true)
    c.box([0, y - 0.041, 0], [0.894, 0.016, 0.744], bronze, mat.gold)
  }
  c.box([0, 0.581, 0.364], [0.723, 0.434, 0.056], bronze, mat.gold)
  c.box([0, 0.571, 0.407], [0.622, 0.337, 0.046], 0xffffff, matFire)
  for (const z of [-0.124, 0, 0.124])
    c.box([0, 0.574 + z, 0.449], [0.632, 0.017, 0.022], ink, mat.gold)
  for (let i = -2; i < 3; i++) c.rod([0.103 * i, 0.382, 0.446], [0.103 * i, 0.787, 0.446], 0.016, ink)
  c.rod([-0.338, 0.474, 0.414], [-0.517, 0.474, 0.472], 0.026, bronze)
  c.ball([-0.512, 0.476, 0.478], [0.054, 0.055, 0.047], walnut)
  for (let j = 0; j < 4; j++) {
    c.rod(
      [0.26, 0.918 + 0.521 * j, -0.139],
      [0.26, 1.446 + 0.521 * j, -0.139],
      0.091,
      0x242e33,
      mat.gold,
      0.091,
      16,
    )
    c.ring([0.26, 0.978 + 0.521 * j, -0.139], 0.097, 0.013, bronze, mat.gold, up)
  }
  c.rod([0.26, 3.121, -0.139], [0.26, 3.228, -0.139], 0.198, iron, mat.gold, 0.042, 18)
  for (const s of [-1, 1])
    c.rod([0.26 + 0.081 * s, 2.98, -0.139], [0.26 + 0.081 * s, 3.17, -0.139], 0.011, ink)
  c.ball([0.26, 3.229, -0.139], [0.046, 0.043, 0.046], brass)
  const kettle = action(parts.piece('CopperPot', c.root), 'pan', 'Kettle')
  const flare = radiance(c.root, [0, 0.539, 0.497], 2.596, 0xff8116, 1.55)
  const fire = light(c.root, [0, 0.558, 0.641], 6.027, 3.687, 0xff8329)
  const fume = new T.PlaneGeometry(1, 1)
  // Curling soot and condensed breath are advected up and downwind.
  const vapour = new T.InstancedMesh(
    fume,
    new T.ShaderMaterial({
      uniforms: { u: skyTime, noiseMap: { value: noiseMap } },
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;varying float f;
      void main(){
        p=uv; f=instanceMatrix[2].z;
        vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        center.xy+=position.xy*instanceMatrix[0].x;
        gl_Position=projectionMatrix*center;
      }`,
      fragmentShader: `varying vec2 p;varying float f; uniform float u;uniform sampler2D noiseMap;
      void main(){
        vec2 offset=p-.5;
        float a=texture2D(noiseMap,p*.61+vec2(f*.19,u*-.078)).r;
        float b=texture2D(noiseMap,offset*1.481+vec2(.039*u,f*.221)).g;
        float alpha=clamp(1.-length(offset)*2.+(a-.5)*.575,0.,1.);
        gl_FragColor=vec4(.51,.624,.69,alpha*f*(.104+.21*b));
      }`,
    }),
    48,
  )
  vapour.raycast = () => {}
  vapour.frustumCulled = false
  c.root.add(vapour)
  const transform = new T.Matrix4()
  action(c.build(), 'stove', 'Stove')
  return (t: number, on: boolean, angle: number, wind: number) => {
    kettle.rotation.y = angle
    fire.intensity = on ? 5.89 + 0.463 * sin(t * 6.18) + 0.34 * cos(11.168 * t) : 0
    flare.visible = on
    flare.material.opacity = 1.21 + 0.119 * sin(t * 5.139)
    matFire.color.copy(glow).multiplyScalar(on ? 0.976 + 0.122 * cos(t * 4.951) : 0.024)
    vapour.visible = on
    if (!on) return
    for (let i = 0; i < 48; i++) {
      const steam = i < 16
      const t0 = (i * 0.382 + t * (steam ? 0.625 : 0.272)) % 1
      const height = steam ? 0.98 : 2.428
      const x =
        (steam ? -0.178 - 0.372 * cos(angle) + 0.089 * sin(angle) : 0.27) +
        t0 * (0.416 + 0.234 * wind + (0.091 + 0.111 * t0) * sin(9 * t0 - t * 1.946))
      const y = (steam ? 1.307 : 3.016) + height * t0
      const z =
        (steam ? 0.048 + 0.372 * sin(angle) + 0.089 * cos(angle) : -0.139) +
        0.174 * cos(t0 * 8.1 - 0.956 * t) * t0
      const radius = (0.179 + 0.891 * t0) * (steam ? 0.567 : 1.291)
      transform.makeScale(radius, radius, Math.pow(1 - t0, 1.85) * (steam ? 0.816 : 0.386))
      transform.setPosition(x, y, z)
      vapour.setMatrixAt(i, transform)
    }
    vapour.instanceMatrix.needsUpdate = true
  }
}
function pennant(parent: T.Group) {
  const pole = new Craft(parent, 'Survey flag', [-3.023, 0.164, -1.011])
  pole.rod([0, -0.447, 0], [0, 3.531, 0], 0.049, walnut, wood, 0.023)
  pole.ball([0, 3.55, 0], [0.069, 0.079, 0.069], brass, mat.gold)
  const banner = new T.PlaneGeometry(1.192, 0.652, 22, 8)
  const pos = banner.getAttribute('position'),
    rest = pos.clone()
  const col = []
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j)
    const ink = x < -0.34 || Math.abs(y) > 0.298 || Math.abs(x + 0.039) + Math.abs(y) < 0.16
    col.push(...new T.Color(ink ? 0xf6ca81 : oxblood).toArray())
  }
  banner.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  const clothMesh = new T.Mesh(banner, cloth)
  // The pennant deforms after batching. Raycast its current vertices.
  clothMesh.raycast = (ray, hits) => T.Mesh.prototype.raycast.call(clothMesh, ray, hits)
  clothMesh.castShadow = clothMesh.receiveShadow = true
  pole.root.add(clothMesh)
  for (const y of [2.744, 3.383]) pole.ring([0, y, 0], 0.068, 0.016, brass, mat.gold, up)
  action(pole.build(), 'flag', 'Survey flag')
  return (t: number, wind: number) => {
    for (let j = 0; j < pos.count; j++) {
      const u = rest.getX(j) + 0.596,
        y = rest.getY(j)
      const a = sin(4.116 * t - u * 5.1 + 0.7 * y)
      pos.setXYZ(
        j,
        u * (0.87 + 0.079 * wind),
        3.06 + y - u * (0.136 - 0.111 * wind) + u * 0.051 * cos(6 * u - t * 3.18),
        u * (0.148 + wind * 0.091) * a,
      )
    }
    pos.needsUpdate = true
    smooth(banner)
    banner.computeBoundingSphere()
    banner.computeBoundingBox()
  }
}
export function camp(root: T.Group, parts: Models) {
  const h = new Craft(root, 'Expedition camp', campOrigin)
  h.root.rotation.y = dims.camp.heading
  const fly = tent(h.root, parts),
    stove = woodstove(h.root, parts),
    flag = pennant(h.root)
  const cargo = action(parts.piece('Sledge', h.root), 'sled', 'Sledge')
  const chest = action(cargo.getObjectByName('Trunk')!, 'bin', 'Supply chest')
  const lid = chest.getObjectByName('TrunkLid')!
  const instrument = fieldInstrument(h.root, parts)
  const r = sequence(7754)
  const bracket = new Craft(h.root, 'Storm light', [-0.046, 1.797, 1.136])
  bracket.rod([-0.198, -1.906, 0], [-0.198, 0.006, 0], 0.039, walnut)
  bracket.rod([-0.238, 0.019, 0], [0.084, 0.019, 0], 0.037, iron)
  bracket.build()
  const bulb = lantern(h.root, [-0.046, 1.804, 1.136], 0.814, 'lamp', 3.461)
  for (let j = 0; j < 16; j++) {
    const x = 2.632 + (j % 4) * 0.136,
      y = 0.159 + 0.158 * Math.floor(j / 4),
      z = -1.07
    h.rod([x, y, z - 0.213], [x + 0.041, y, z + 0.372 + r() * 0.174], 0.094, walnut, wood, 0.085, 8)
    h.rod([x + 0.041, y, z + 0.357], [x + 0.041, y, z + 0.379], 0.084, 0xb57a47, mat.paint, 0.084, 8)
  }
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21
    h.part(
      clumps[1]!,
      [1.319 + 0.739 * cos(a), 0.068, -0.497 + 0.544 * sin(a)],
      [0.117, 0.142, 0.156],
      0x695344,
      rock,
    )
  }
  cap(h, [2.841, 0.793, -1.093], [0.477, 0.174, 0.623], white)
  action(h.build(), 'camp', 'Camp')
  const door = new Pivot(0, 9, 37, 1, 0),
    pan = new Pivot(0, 5, 31, 1.33)
  return {
    root: h.root,
    fly,
    bulb: bulb.bulb,
    door,
    pan,
    instrument,
    animate(
      t: number,
      wind: number,
      lit: boolean,
      lamp: boolean,
      still: boolean,
      freight: Workings['freight'],
    ) {
      fly.animate(door.angle, t, lit)
      stove(t, lit, pan.angle, wind)
      lid.rotation.x = -(still ? freight.angle : freight.tilt)
      cargo.position.x = dims.camp.sledge[0]! + (still ? freight.target : freight.distance)
      flag(t, wind)
      instrument.draw(still)
      bulb.set(t, lamp)
    },
  }
}
