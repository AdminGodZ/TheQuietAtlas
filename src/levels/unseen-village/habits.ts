import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { phase } from '../../world/isles/travel'
import { weather } from './air'
import type { Bits } from './bits'
import { weathered } from './surfaces'

// What the others do when somebody taps them, and what they do all day.
export function habits(
  v: Visit,
  audio: Song,
  bits: Bits,
  here: { cat: T.Object3D; gull: T.Object3D; hedgehog: T.Object3D; washing: T.Object3D },
) {
  const { cat, gull, hedgehog, washing } = here
  const names = { cat: 'Cat', gull: 'Gull', hedgehog: 'Hedgehog', washing: 'Washing', well: 'Well' }
  const pail = action(v.parts.piece('Pail'), 'well', names.well)
  const rope = v.parts.piece('PailRope')
  const reach = new T.Mesh(
    new T.CylinderGeometry(0.62, 0.62, 1.6, 12),
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  )
  reach.position.copy(pail.position).add(new T.Vector3(0, -0.6, 0))
  reach.renderOrder = -10
  v.world.root.add(action(reach, 'well', names.well))
  action(cat, 'cat', names.cat)
  action(gull, 'gull', names.gull)
  action(hedgehog, 'hedgehog', names.hedgehog)
  hedgehog.position.set(-11.25, 1.3, 4.5)
  hedgehog.rotation.set(0, 0.5, 0)
  action(washing, 'washing', names.washing)

  // The washing hangs in the wind, which comes a little harder when it is tapped.
  const wind = { value: 0 }
  washing.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.name !== 'Cloth') return
    const m = o.material.clone() as T.MeshStandardMaterial
    m.name = 'Cloth'
    m.side = T.DoubleSide
    o.material = weathered(m, {
      key: 'washing',
      soak: 0.2,
      uniforms: { wind },
      head: 'uniform float clock,wind;',
      vertex: `
  float hang=abs((mapTransform*vec3(uv,1.)).y)*.2;
  // The file keeps its numbers small, and the model matrix makes them metres.
  float grown=length(modelMatrix[0].xyz);
  float x_=(modelMatrix*vec4(position,1.)).x;
  float air=sin(clock*1.7+x_*1.9)+.5*sin(clock*3.1+x_*4.7+hang*5.);
  transformed.z+=hang*((.16+.3*wind)*air+.7*wind)/grown;
  transformed.y+=hang*hang*.5*wind/grown;`,
    })
  })

  // How long ago each of them was tapped.
  const since: Record<string, number> = { cat: 99, gull: 99, hedgehog: 99, well: 99, washing: 99 }
  const perch = gull.position.clone(),
    looks = gull.rotation.y,
    hole = hedgehog.position.clone(),
    nose = hedgehog.rotation.y,
    axle = pail.position.y,
    lying = cat.scale.y
  let splashed = true
  return {
    hit(key: string) {
      if (!(key in since)) return false
      if (since[key]! < 1.2) return true
      since[key] = 0
      if (key === 'cat') audio.play('voice', 520)
      if (key === 'gull') audio.play('flap')
      if (key === 'hedgehog') audio.play('leaf')
      if (key === 'washing') audio.play('cloth')
      if (key === 'well') {
        audio.play('wood')
        splashed = false
      }
      return true
    },
    draw(t: number, dt: number) {
      const { still } = v.world
      for (const k in since) since[k]! += dt
      if (still) for (const k in since) since[k] = 99
      // Asleep, she breathes. Woken, she arches her back and lies down again.
      const stretch = Math.sin(Math.PI * clamp(since.cat! / 1.5, 0, 1))
      cat.scale.y = lying * (1 + (still ? 0 : 0.018 * Math.sin(t * 1.5)) + 0.34 * stretch)
      cat.scale.x = lying * (1 - 0.1 * stretch)
      // The gull goes up, looks round from there, and comes down facing the other way.
      const g = since.gull!
      const up = phase(g, 0, 0.6) - phase(g, 1.1, 1.8)
      gull.position.set(perch.x + 0.5 * up, perch.y + 1.1 * up, perch.z + 0.35 * Math.sin(Math.PI * up))
      gull.rotation.y = looks + Math.PI * 2 * phase(g, 0.1, 1.7) + (still ? 0 : 0.5 * Math.sin(t * 0.31) ** 5)
      gull.rotation.z = up * 0.3 * Math.sin(t * 13)
      // The hedgehog trots round in a small circle and sniffs the air.
      const h = clamp(since.hedgehog! / 2.2, 0, 1)
      const round = Math.PI * 2 * phase(h, 0, 1)
      const trot = h < 1 ? Math.sin(Math.PI * h) : 0
      hedgehog.position.set(
        hole.x + 0.24 * (1 - Math.cos(round)),
        hole.y + trot * 0.03 * Math.abs(Math.sin(t * 17)),
        hole.z + 0.24 * Math.sin(round),
      )
      hedgehog.rotation.set(still ? 0 : -0.05 * Math.max(0, Math.sin(t * 0.7)) ** 6, nose + round, 0)
      const w = since.well!
      const down = phase(w, 0, 0.9) - phase(w, 1.5, 2.6)
      pail.position.y = axle - 1.15 * down
      rope.scale.y = 1 + (1.15 * down) / 0.18
      pail.rotation.y = down * 2
      pail.rotation.z = still ? 0 : 0.03 * Math.sin(t * 1.3)
      if (!splashed && w > 0.85) {
        splashed = true
        audio.play('splash')
        const drops = { count: 26, up: 2.6, out: 0.7, wide: 0.12, size: 0.045, life: 0.8 }
        const at = { x: pail.position.x, y: axle - 0.9, z: pail.position.z }
        bits.burst(at, { ...drops, heavy: 9, drag: 1, colours: [0xcfe9f2, 0x8fc6d6] })
      }
      // Rain comes with a wind of its own.
      const flapping = Math.exp(-since.washing! * 1.6) * Math.min(1, since.washing! * 6)
      wind.value = still ? 0 : Math.max(0.32 * weather.value.y, 0.9 * flapping, 0.5 * Math.min(1, v.wind))
    },
  }
}
