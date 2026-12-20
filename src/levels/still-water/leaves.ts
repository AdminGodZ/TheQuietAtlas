import * as T from 'three'
import { cos, sin, sequence, tau, v } from '../../world/craft'
import { clamp, g, step } from '../../world/motion'
import type { SurfaceField } from '../../world/surface'
import type { WaveField } from '../../physics/waves'
import type { Harbor } from './simulation'
import { mapleLeaf } from './maple'

// The breeze swells over several seconds and breaks up into small eddies
// around each bough. The same gust moves the leaves still on the tree.
export function breeze(t: number) {
  const swell = 0.5 + 0.298 * sin(t * 0.471 - 0.644) + 0.202 * sin(t * 0.864 - 1.398)
  return 0.074 + 0.591 * swell * swell
}

function leafPaper() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.783 })
  m.onBeforeCompile = (s) => {
    const vary = 'varying float glint, dry;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 p=instanceMatrix[3].xyz;
      vec3 up=instanceMatrix[1].xyz/max(.001,length(instanceMatrix[1].xyz));
      glint=pow(abs(dot(up,normalize(vec3(-.62,.75,.29)))),5.);
      dry=smoothstep(.06,.65,p.y);
      // Keep nearby leaves from obscuring an inspection camera.
      transformed*=smoothstep(.48,2.55,distance(p,cameraPosition));
    `,
      )
    s.fragmentShader =
      vary +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Thin maple leaves transmit warm light even in the shadow of the eaves.
      outgoingLight=outgoingLight*.66+diffuseColor.rgb*vec3(1.,.943,.684)*(.23+dry*(.575+1.53*glint));
      #include <opaque_fragment>
    `,
      )
  }
  return m
}

const colors = [0xf8520c, 0xff9420, 0xe33f12, 0xffc852, 0xf8760c, 0xe64c13, 0xfda319, 0xd82b0b]
const ambient = 99,
  burst = 69,
  resting = 148
const airborne = ambient + burst

function leaf() {
  return {
    p: v(),
    velocity: v(),
    phase: 0,
    spin: 0,
    speed: 0,
    age: 0,
    scale: 0,
    drift: 0,
    wet: false,
    life: 0,
    rotation: new T.Quaternion(),
    active: false,
  }
}

export function leafFall(parent: T.Group, sites: T.Vector3[], surface: SurfaceField, water: WaveField) {
  const leaves = Array.from({ length: airborne + resting }, leaf)
  const mesh = new T.InstancedMesh(mapleLeaf, leafPaper(), leaves.length)
  mesh.name = 'Loose leaves'
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  mesh.receiveShadow = true
  const palette = colors.map((c) => new T.Color(c))
  for (let i = 0; i < leaves.length; i++) mesh.setColorAt(i, palette[i % palette.length]!)
  parent.add(mesh)
  // Use actual twig tips. Prefer exposed twigs with a clear path down the
  // front of the house, but also shed onto the tiles and the far shore.
  const clear = sites.filter((p) => p.y - surface.sample(p.x, p.z) > 0.23)
  const outer = clear.filter((p) => p.z > 2.03 && p.y > 4.02)
  const edge = clear.filter((p) => p.x < -6.91 && p.z > -0.31)
  const high = clear.filter((p) => p.y > 5.72 && p.x > -1.649 && p.z > 0.66)
  const interior = clear.filter((p) => p.z < 1.76)
  const pools = [outer, edge, outer, interior, outer, clear, edge, high, outer, high].map((a) =>
    a.length ? a : sites,
  )
  const relative = v(),
    normal = v(),
    up = v(0, 1, 0),
    dummy = new T.Object3D(),
    tilt = new T.Quaternion()
  let rand = sequence(3628),
    slot = 0,
    lastRipple = 0
  function spawn(i: number, delay = 0) {
    const a = leaves[i]!
    const origins = pools[i % pools.length]!
    a.active = true
    a.p.copy(origins[Math.floor(rand() * origins.length)]!)
    a.age = -delay
    // The outer foliage shelters a return eddy on the west bank.
    a.drift =
      origins === edge
        ? -0.51 + 0.994 * rand()
        : origins === high
          ? 0.916 + 0.663 * rand()
          : 0.48 + rand() * 0.739
    a.phase = rand() * tau
    a.spin = (rand() - 0.5) * 3.587
    a.speed = 0.64 + rand() * 0.423
    a.scale = 0.061 + rand() * 0.065 + (i % 8 === 0 ? 0.039 : 0)
    a.velocity.set(0.21 + rand() * 0.62, -0.117, 0.25 + rand() * 0.46)
  }
  function height(p: T.Vector3, sim?: Harbor) {
    const fixed = surface.sample(p.x, p.z)
    if (
      sim &&
      ((p.x > 3.48 && p.x < 9 && p.z > -2.26 && p.z < 6.126) ||
        (p.y > 4 && p.x > 2.16 && p.x < 4.091 && Math.abs(p.z) < 0.986) ||
        (p.y < 2.73 && p.x < -3 && p.x > -4.57 && p.z > 2.294 && p.z < 2.845))
    ) {
      return Math.max(fixed, sim.physics.surface(p.x, p.z))
    }
    return fixed
  }
  function land(i: number, time: number, y: number, wet: boolean, live: boolean) {
    const a = leaves[i]!,
      j = airborne + slot,
      b = leaves[j]!
    slot = (slot + 1) % resting
    b.active = true
    b.wet = wet
    b.age = 0
    b.life = wet ? 3.947 + rand() * 3.48 : 1.12 + rand() * 1.67
    b.scale = a.scale
    b.p.copy(a.p)
    b.p.y = y + (wet ? 0.011 : 0.019)
    b.phase = a.phase + a.age * a.spin
    b.velocity.copy(a.velocity).multiplyScalar(0.157)
    mesh.setColorAt(j, palette[i % palette.length]!)
    mesh.instanceColor!.needsUpdate = true
    if (wet) {
      // Reserve the disturbance budget for the boat and the player's taps.
      if (
        live &&
        time - lastRipple > 0.74 &&
        !water.events.some((e) => e.gain > 0.15 && time - e.at < 2.5)
      ) {
        water.strike(b.p.x, b.p.z, 0.048)
        lastRipple = time
      }
    } else {
      const { x, z } = b.p,
        d = 0.054
      normal
        .set(
          surface.sample(x - d, z) - surface.sample(x + d, z),
          2 * d,
          surface.sample(x, z - d) - surface.sample(x, z + d),
        )
        .normalize()
      b.rotation.setFromUnitVectors(up, normal)
    }
  }

  function advance(dt: number, time: number, wind: number, sim?: Harbor) {
    for (let i = 0; i < leaves.length; i++) {
      const a = leaves[i]!
      if (!a.active) continue
      a.age += dt
      if (a.age < 0) continue
      const { p, velocity } = a
      if (i >= airborne) {
        if (a.wet) {
          const carry = Math.exp(-a.age * 1.7)
          p.x += dt * (0.087 + 0.065 * cos(a.phase + time) + carry * velocity.x)
          p.z += dt * (0.039 + 0.062 * sin(0.426 * time + a.phase) + carry * velocity.z)
          const lake = water.height(p.x, p.z, time)
          // A zero height-field sample means open water, including at a trough.
          if (height(p, sim) > Math.max(0.031, lake + 0.016)) {
            a.active = false
            continue
          }
          p.y = lake + 0.011
        }
        if (a.age >= a.life) a.active = false
        continue
      }
      const flutter = a.phase + a.age * (2.113 + 0.66 * a.speed)
      const roll = cos(flutter * 0.773 + p.x * 0.372)
      // Relative airflow drives quadratic drag. Light leaves bank on each
      // change of direction and lose height faster on the return stroke.
      relative
        .set(
          (0.798 + 1.43 * wind) * a.drift + 0.79 * cos(flutter) + 0.48 * sin(0.746 * time + 0.678 * p.z),
          0.281 * roll + 0.151 * sin(2 * flutter) + wind * 0.41,
          (0.519 + 0.52 * wind) * Math.max(0.39, a.drift) +
            0.59 * sin(flutter * 0.737) -
            0.366 * cos(0.739 * time + p.x),
        )
        .sub(velocity)
      const drag = Math.min(0.87, (g * dt * relative.length()) / (a.speed * a.speed))
      velocity.addScaledVector(relative, drag)
      velocity.y -= g * dt
      p.addScaledVector(velocity, dt)
      const ground = height(p, sim)
      const wet = ground < 0.031,
        y = wet ? water.height(p.x, p.z, time) : ground
      if (p.y <= y + 0.024 + a.scale * 0.31 || Math.abs(p.x) > 13.4 || p.z > 13.9 || a.age > 17) {
        // A side contact is not a landing on top of the object.
        if (
          Math.abs(p.y - y) < 0.102 &&
          Math.abs(p.x) < 12 &&
          p.z < 12 &&
          (wet || y <= surface.sample(p.x, p.z) + 0.003)
        )
          land(i, time, y, wet, !!sim)
        if (i < ambient) spawn(i)
        else a.active = false
      }
    }
  }

  return {
    mesh,
    reset() {
      rand = sequence(3628)
      lastRipple = -1
      slot = 0
      leaves.forEach((a) => (a.active = false))
      for (let i = 0; i < ambient; i++) spawn(i, rand() * 5.91)
      // Warm up only the light debris so the opening frame has the same
      // distribution as a running scene. No advances to the gameplay clock.
      for (let k = 294; k > 0; k--) advance(1 / 30, -k / 30, breeze(-k / 30))
    },
    release() {
      for (let i = ambient; i < airborne; i++) if (!leaves[i]!.active) spawn(i, rand() ** 2 * 0.889)
    },
    advance(sim: Harbor, wind: number) {
      advance(step, sim.physics.time, wind, sim)
    },
    draw() {
      leaves.forEach((a, i) => {
        dummy.position.copy(a.p)
        if (!a.active || a.age < 0) dummy.scale.setScalar(0)
        else if (i >= airborne) {
          dummy.scale.setScalar(a.scale * clamp((a.life - a.age) * 1.6, 0, 1))
          if (a.wet) {
            const { x, z } = a.p
            normal
              .set(
                water.height(x - 0.057, z) - water.height(x + 0.057, z),
                0.114,
                water.height(x, z - 0.057) - water.height(x, z + 0.057),
              )
              .normalize()
            tilt.setFromUnitVectors(up, normal)
          } else tilt.copy(a.rotation)
          dummy.quaternion.setFromAxisAngle(up, a.phase + (a.wet ? 0.131 * a.age : 0)).premultiply(tilt)
        } else {
          const beat = a.phase + a.age * (2.113 + 0.66 * a.speed)
          const edge = clamp(Math.min(13.4 - Math.abs(a.p.x), 13.9 - a.p.z, 17 - a.age), 0, 1)
          dummy.scale.setScalar(a.scale * edge * Math.min(1, a.age * 4.2))
          dummy.rotation.set(
            0.932 * cos(beat) + 0.218 * sin(beat * 1.64),
            a.phase + a.age * a.spin,
            0.768 * sin(beat * 0.913),
            'YXZ',
          )
        }
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
