import * as T from 'three'
import { action, Craft, PI, tau, sin, cos, sequence, radiance, mat, type Point } from '../../world/craft'
import {
  shell,
  cap,
  wood,
  pine,
  walnut,
  brass,
  bronze,
  ink,
  iron,
  loden,
  cloth,
  parchment,
  oxblood,
  rivet,
  strut,
  up,
  light,
  glow,
  white,
  clumps,
  rock,
} from './atelier'
import { tent } from './tent'
import { fieldInstrument, tablePosition } from './instrument'
import { lantern } from './lantern'
import { Pivot } from '../../world/motion'
import { noiseMap, skyTime } from '../../world/materials'

const campOrigin: Point = [-4.87, 1.299, 4.024]

function woodstove(parent: T.Group) {
  const c = new Craft(parent, 'Portable iron stove', [1.289, 0.017, -0.464])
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
  for (const z of [-0.124, 0, 0.124]) c.box([0, 0.574 + z, 0.449], [0.632, 0.017, 0.022], ink, mat.gold)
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
  const kettle = new Craft(c.root, 'Kettle', [-0.178, 1.034, 0.049])
  kettle.rod([0, -0.066, 0], [0, 0.118, 0], 0.186, ink, mat.gold, 0.208, 24)
  kettle.ball([0, 0.092, 0], [0.208, 0.168, 0.196], 0x6e4728, mat.gold)
  kettle.rod([0, 0.211, 0], [0, 0.237, 0], 0.149, brass)
  kettle.ball([0, 0.287, 0], [0.046, 0.045, 0.037], ink)
  kettle.ring([0, 0.216, 0], 0.206, 0.016, iron, mat.gold, [0, 0, 0], PI)
  kettle.line(
    [
      [-0.137, 0.061, 0.04],
      [-0.284, 0.115, 0.06],
      [-0.307, 0.228, 0.077],
      [-0.387, 0.265, 0.089],
    ],
    0.043,
    bronze,
    mat.gold,
  )
  action(kettle.build(), 'pan', 'Kettle')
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
    kettle.root.rotation.y = angle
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
function freight(parent: T.Group) {
  const h = new Craft(parent, 'Sledge', [-1.52, 0.128, 1.985])
  h.root.rotation.y = -0.214
  for (const s of [-1, 1]) {
    const z = 0.418 * s
    h.line(
      [
        [-1.135, 0.087, z],
        [0.843, 0.087, z],
        [1.16, 0.146, z],
        [1.342, 0.343, z],
        [1.318, 0.551, z],
        [1.139, 0.646, z],
      ],
      0.037,
      iron,
      mat.gold,
      29,
    )
    for (let i = -1; i <= 1; i++) h.rod([0.849 * i, 0.092, z], [0.849 * i, 0.324, z], 0.032, bronze)
    h.box([0, 0.267, z], [1.943, 0.082, 0.063], walnut, wood)
  }
  for (let i = 0; i < 6; i++) h.box([0, 0.337, (i - 2.5) * 0.168], [2.128, 0.071, 0.156], pine)
  for (const x of [-0.853, 0.829]) {
    h.rod([x, 0.375, -0.461], [x, 0.376, 0.466], 0.029, bronze)
    h.rod([x, 0.371, 0.439], [x, 0.562, 0.439], 0.031, iron)
  }
  const chest = new Craft(h.root, 'Field trunk', [-0.376, 0.374, -0.012])
  chest.box([0, 0.038, 0], [1.11, 0.079, 0.763], walnut, wood)
  for (const s of [-1, 1]) {
    chest.box([s * 0.525, 0.312, 0], [0.061, 0.532, 0.748], loden, shell)
    chest.box([0, 0.311, s * 0.352], [1.103, 0.53, 0.058], loden, shell)
    chest.box([0, 0.567, s * 0.352], [1.121, 0.028, 0.064], bronze, mat.gold)
    for (let j = 0; j < 3; j++) rivet(chest, [s * 0.488, 0.114 + 0.186 * j, 0.387], 0.023)
  }
  chest.box([0, 0.014, 0.393], [1.073, 0.026, 0.027], brass, mat.gold)
  for (let j = 0; j < 4; j++)
    chest.box(
      [-0.12, 0.114 + j * 0.086, 0.021],
      [0.728, 0.097, 0.452],
      [0x466969, 0x6a3b31, 0x363c56, 0x8a5731][j]!,
      cloth,
      [0, j * 0.044, 0],
      true,
    )
  for (let j = 0; j < 3; j++) {
    chest.box(
      [-0.058 + j * 0.038, 0.418 + j * 0.026, -0.016],
      [0.51, 0.023, 0.337],
      j % 2 ? parchment : 0xd9b577,
      cloth,
      [0, 0.24 * j, 0],
    )
  }
  chest.ball([0.074, 0.501, -0.106], [0.059, 0.013, 0.057], oxblood, mat.paint)
  chest.rod([0.393, 0.08, 0.014], [0.393, 0.497, 0.014], 0.095, bronze, mat.gold, 0.093, 16)
  chest.rod([0.393, 0.495, 0.014], [0.393, 0.546, 0.014], 0.067, walnut, wood, 0.069, 16)
  const lid = new Craft(chest.root, 'Lid', [0, 0.562, -0.367])
  lid.box([0, 0.097, 0.369], [1.157, 0.214, 0.804], 0x7b3727, wood, [0, 0, 0], true)
  for (const s of [-1, 1]) {
    lid.box([s * 0.386, 0.088, 0.371], [0.068, 0.233, 0.823], bronze, mat.gold)
    chest.box([s * 0.386, 0.279, 0], [0.069, 0.548, 0.778], bronze, mat.gold)
    rivet(chest, [s * 0.387, 0.439, 0.398], 0.041, brass)
    cap(lid, [s * 0.319, 0.236, 0.257], [0.231, 0.084, 0.233])
  }
  lid.box([0, -0.017, 0.366], [0.923, 0.036, 0.552], walnut, wood)
  lid.box([0, -0.039, 0.363], [0.677, 0.015, 0.435], parchment, cloth)
  for (let j = -2; j <= 2; j++)
    lid.rod(
      [-0.226, -0.049, 0.361 + j * 0.049],
      [0.18 - 0.019 * j, -0.049, 0.361 + j * 0.049],
      0.005,
      0x65503a,
    )
  lid.box([0, 0.009, 0.808], [0.119, 0.132, 0.033], brass, mat.gold)
  lid.build()
  action(chest.build(), 'bin', 'Field trunk')
  for (let j = 0; j < 3; j++) {
    const x = 0.547 + (j === 0 ? -0.139 : j === 2 ? 0.114 : 0)
    const y = j === 1 ? 0.826 : 0.551
    h.rod([x, y, -0.296], [x, y, 0.369], 0.159, j === 1 ? oxblood : 0x356257, cloth, 0.159, 16)
    for (const z of [-0.248, 0.256]) h.ring([x, y, z], 0.166, 0.03, walnut, wood)
    h.ring([x, y, 0.372], 0.114, 0.011, parchment, cloth)
  }
  h.line(
    [
      [1.14, 0.646, -0.412],
      [1.339, 0.344, -0.165],
      [1.368, 0.039, 0.056],
      [1.156, 0.596, 0.412],
    ],
    0.018,
    0xb7a473,
    wood,
  )
  action(h.build(), 'sled', 'Sledge')
  return { root: h.root, lid: lid.root }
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
    banner.computeVertexNormals()
    banner.computeBoundingSphere()
    banner.computeBoundingBox()
  }
}
export function camp(root: T.Group) {
  const h = new Craft(root, 'Expedition camp', campOrigin)
  h.root.rotation.y = 0.311
  const fly = tent(h.root),
    stove = woodstove(h.root),
    cargo = freight(h.root),
    flag = pennant(h.root)
  const instrument = fieldInstrument(h.root)
  const r = sequence(7754)
  const [cx, y, cz] = tablePosition
  for (let j = -2; j <= 2; j++)
    h.box([cx, y - 0.061, cz + 0.207 * j], [2.519, 0.122, 0.201], j % 2 ? walnut : pine)
  for (const x of [cx - 1.03, cx + 1.037]) {
    for (const s of [-1, 1])
      strut(h, [x, -0.297, cz + 0.615 * s], [x, y - 0.073, cz - 0.334 * s], 0.119, 0.088, walnut)
    h.rod([x - 0.064, 0.403, cz], [x + 0.064, 0.403, cz], 0.062, bronze)
  }
  h.rod([cx - 1.034, 0.404, cz], [cx + 1.033, 0.404, cz], 0.033, iron)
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
    trunk = new Pivot(0, 8, 38, 1.676, 0),
    pan = new Pivot(0, 5, 31, 1.33)
  const sled = new Pivot(0, 7.28, 22, 0.282, -0.288)
  return {
    root: h.root,
    fly,
    door,
    trunk,
    pan,
    sled,
    instrument,
    animate(t: number, wind: number, lit: boolean, lamp: boolean, still: boolean) {
      fly.animate(door.angle, t, lit)
      stove(t, lit, pan.angle, wind)
      cargo.lid.rotation.x = -trunk.angle
      cargo.root.position.x = -1.52 + sled.angle
      flag(t, wind)
      instrument.draw(still)
      bulb.set(t, lamp)
    },
  }
}
