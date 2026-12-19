import { contour, radius } from '../../physics/gearing'
import * as T from 'three'
import { action, brass, cos, Craft, iron, mat, PI, sin, tau, radiance, v } from '../../world/craft'
import { lanternGlass } from './finishes'
import { posts } from './rules'
import { copyPose } from '../../physics/world'
import { type Models, replace } from './assets'
import type { Harbor } from './simulation'

// One continuous swept section. Transport the profile along the curve
// without flipping and wind three shallow flutes by metres of rope, so
// the lay stays the same under tension. Outer radius is below 13.8 mm.
function warp(parent: T.Group) {
  const spans = 32,
    steps = 6,
    segments = spans * steps,
    sides = 15
  const geometry = new T.BufferGeometry(),
    indices: number[] = []
  const attribute = () =>
    new T.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3).setUsage(T.DynamicDrawUsage)
  const vertices = attribute(),
    normals = attribute()
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('normal', normals)
  geometry.setIndex(indices)
  const braid = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: 0xb1814f, roughness: 0.862 }))
  braid.name = 'Mooring line'
  braid.frustumCulled = false
  braid.castShadow = braid.receiveShadow = true
  braid.raycast = () => {}
  parent.add(braid)
  const along = v(),
    u = v(),
    w = v(),
    p = v(),
    radial = v(),
    slope = v(),
    normal = v()
  return (nodes: T.Vector3[]) => {
    let length = 0
    u.set(0, 0, 1)
    for (let i = 0; i <= segments; i++) {
      const k = Math.min(spans - 1, Math.floor(i / steps))
      const a = nodes[k]!,
        b = nodes[k + 1]!,
        t = i / steps - k
      if (i) length += nodes[Math.ceil(i / steps)]!.distanceTo(nodes[Math.ceil(i / steps) - 1]!) / steps
      p.lerpVectors(a, b, t)
      along.subVectors(b, a).normalize()
      if (i % steps === 0 && k > 0 && i < segments) along.subVectors(b, nodes[k - 1]!).normalize()
      if (Math.abs(along.dot(u)) > 0.995) u.set(0, 1, 0)
      w.crossVectors(along, u).normalize()
      u.crossVectors(w, along).normalize()
      for (let j = 0; j < sides; j++) {
        const theta = (j * tau) / sides,
          f = 3 * theta - tau * length * 13
        const r = 0.0122 + 0.00148 * cos(f)
        radial.copy(u).multiplyScalar(cos(theta)).addScaledVector(w, sin(theta))
        slope.copy(w).multiplyScalar(cos(theta)).addScaledVector(u, -sin(theta))
        normal
          .copy(radial)
          .addScaledVector(slope, (0.00444 * sin(f)) / r)
          .addScaledVector(along, -0.121 * sin(f))
          .normalize()
        const id = i * sides + j
        vertices.setXYZ(id, p.x + radial.x * r, p.y + radial.y * r, p.z + radial.z * r)
        normals.setXYZ(id, normal.x, normal.y, normal.z)
      }
    }
    vertices.needsUpdate = normals.needsUpdate = true
  }
}
export function harbor(parent: T.Group, parts: Models) {
  const pier = parts.piece('Jetty')
  const wheel = action(parts.piece('Wheel'), 'wheel', 'Wheel')
  const skiff = action(parts.piece('Skiff'), 'boat', 'Cedar skiff')
  const bell = action(parts.piece('Bell'), 'bell', 'Wind bell')
  const vane = action(parts.piece('Koi'), 'vane', 'Koi')
  const bracket = parts.piece('BellMount')
  const mast = parts.piece('Mast')
  const mount = parts.piece('MillMount')
  const lamps = posts.map((x, i) => {
    const root = action(parts.piece('Beacon'), 'lamp-' + i, 'Quay lantern')
    root.position.x = x
    const { pane, setBurn } = lanternGlass(root, x, i)
    replace(root, 'Glass', pane)
    const aura = radiance(root, [0, 0.467, 0], 1.984, 0xff8e25, 0)
    const footlight = radiance(root, [0, 0.026, 0], 1.79, 0xff8828, 0)
    footlight.scale.y = 0.36
    const focus = new T.Mesh(
      new T.TorusGeometry(0.357, 0.011, 6, 48),
      new T.MeshBasicMaterial({ color: 0xffebac }),
    )
    focus.rotation.x = PI / 2
    focus.position.y = 0.069
    focus.visible = false
    root.add(focus)
    return { root, setBurn, aura, footlight, focus }
  })
  const globes = [0x32a192, 0xcc7535, 0x3a627a, 0x3c887b].map((tint, i) => {
    const root = action(parts.piece('FishingFloat'), i === 3 ? 'buoy' : 'float-' + i, 'Fishing float')
    const glaze = new T.MeshPhysicalMaterial({
      color: tint,
      roughness: 0.166,
      metalness: 0.164,
      clearcoat: 1,
      clearcoatRoughness: 0.121,
    })
    replace(root, 'Glass', glaze)
    if (i === 3) root.scale.setScalar(0.251 / 0.134)
    return root
  })
  const gear = escapement(parent)
  const ropes = [warp(parent), warp(parent)]
  return {
    lamps,
    skiff,
    wheel,
    vane,
    bell,
    mast,
    pier,
    bracket,
    mount,
    clock: gear.dial,
    draw(sim: Harbor) {
      copyPose(sim.boat, skiff)
      sim.lake.hull?.pose(skiff.position, skiff.quaternion)
      copyPose(sim.rotor, wheel)
      copyPose(sim.fish, vane)
      copyPose(sim.bell, bell)
      sim.lines.forEach((line, i) => ropes[i]!(line.trace()))
      sim.floats.forEach((ball, i) => copyPose(ball, globes[i]!))
      copyPose(sim.buoy, globes[3]!)
      gear.draw(sim.shaft)
    },
  }
}

function escapement(parent: T.Group) {
  const housing = new Craft(parent, 'Tide clock', [0, 1.79, -1.977])
  housing.root.rotation.y = PI
  housing.rod([0, 0, -0.109], [0, 0, 0.002], 0.716, 0x563a2c, mat.wood, 0.716, 52)
  housing.rod([0, 0, 0], [0, 0, 0.098], 0.804, iron, mat.gold, 0.804, 52)
  housing.ring([0, 0, 0.105], 0.793, 0.04, brass)
  for (let i = 0; i < 32; i++) {
    const t = (tau * i) / 32,
      r = i % 4 ? 0.69 : 0.621
    housing.rod(
      [cos(t) * r, sin(t) * r, 0.117],
      [cos(t) * 0.744, sin(t) * 0.744, 0.117],
      0.011,
      0xf1c276,
    )
  }
  const dial = action(housing.build(), 'wheel', 'Turn the tide clock')
  function cog(x: number, y: number, r: number, teeth: number) {
    const h = new Craft(dial, 'Gear', [x, y, 0.169])
    const scale = r / radius(teeth)
    const gear = new T.Shape(contour(teeth).map(([x, y]) => new T.Vector2(x * scale, y * scale)))
    const inside = new T.Path()
    inside.absarc(0, 0, r * 0.703, 0, tau, true)
    gear.holes.push(inside)
    h.part(
      new T.ExtrudeGeometry(gear, {
        depth: 0.052,
        bevelThickness: 0.002,
        bevelSegments: 1,
        bevelSize: 0.0006,
        curveSegments: 30,
      }),
      [0, 0, -0.026],
      [1, 1, 1],
      0xc58d42,
      mat.gold,
    )
    h.ring([0, 0, 0.029], r * 0.743, 0.006, brass)
    h.rod([0, 0, -0.076], [0, 0, 0.066], 0.055, brass)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      h.rod([0, 0, 0], [cos(a) * r * 0.736, sin(a) * r * 0.736, 0], 0.015, brass)
      h.ball([cos(a) * r * 0.739, sin(a) * r * 0.739, 0.032], [0.014, 0.014, 0.009], 0x5c3921, mat.gold)
    }
    return h.build()
  }
  const big = cog(-0.19, 0, 0.36, 24),
    small = cog(0.35, 0, 0.18, 12)
  const dialHand = new Craft(dial, 'Tide indicator', [-0.19, 0, 0.246])
  dialHand.rod([0, 0, -0.028], [0, 0, 0.06], 0.041, brass)
  dialHand.rod([-0.14, 0, 0.054], [0.521, 0, 0.054], 0.026, 0xffcd80, mat.glow, 0.002)
  dialHand.ring([-0.155, 0, 0.054], 0.048, 0.009, brass)
  dialHand.ball([0, 0, 0.074], [0.045, 0.045, 0.025], 0xffd065, mat.gold)
  dialHand.build()
  return {
    dial,
    draw(angle: number) {
      dialHand.root.rotation.z = angle
      big.rotation.z = angle
      small.rotation.z = -angle * 2 + PI / 12
    },
  }
}
