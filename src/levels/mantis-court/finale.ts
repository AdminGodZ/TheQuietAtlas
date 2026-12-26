import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Lighting } from '../../game/types'
import { glide, phase } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import type { Growth } from './growth'
import type { Cast } from './cast'
import { uniforms } from './dusk'
import { dome } from './house'
import { pad } from './stands'
import { queen } from './queen'
import { moths } from './moths'
import { evening, light, thanks } from './tour'

// When the last court is won: the mantis grows its own sword, a single thorn, and lays it
// down in front of the visitor. Then the house heals, night falls, and the queen opens.
export const span = 7.2
const laid = 2.95,
  enough = 3.75
const mixed = (() => {
  const a = new T.Color(),
    b = new T.Color()
  const tone = (p: number, q: number, f: number) => a.set(p).lerp(b.set(q), f).getHex()
  const plain = (p: number, q: number, f: number) => p + (q - p) * f
  type Row = readonly number[]
  // Rows of a setup end in a colour or hold nothing else.
  const lamp = (p: Row, q: Row, f: number) =>
    p.map((n, i) => (i === p.length - 1 ? tone(n, q[i]!, f) : plain(n, q[i]!, f)))
  return (f: number): Lighting =>
    ({
      ...light,
      key: lamp(light.key, evening.key, f),
      edge: lamp(light.edge, evening.edge, f),
      fill: lamp(light.fill, evening.fill, f),
      sky: [
        tone(light.sky[0], evening.sky[0], f),
        tone(light.sky[1], evening.sky[1], f),
        plain(light.sky[2], evening.sky[2], f),
      ],
      fog: [tone(light.fog[0], evening.fog[0], f), plain(light.fog[1], evening.fog[1], f)],
      sea: light.sea.map((c, i) => tone(c, evening.sea[i]!, f)),
      shafts: tone(light.shafts, evening.shafts, f),
      shadows: tone(light.shadows, evening.shadows, f),
    }) as Lighting
})()

export function finale(
  v: Visit,
  copies: Growth['copies'],
  actors: Cast,
  heal: (share: number, from: T.Vector3) => void,
  audio: Song,
) {
  const { root } = v.world
  const open = queen(root),
    fly = moths(v.parts, root)
  const sword = copies(root, 'sword', 1, dome.site(-1, 1, 4))
  const at = new T.Vector3(),
    way = new T.Vector3(),
    place = new T.Object3D(),
    source = new T.Vector3()
  let clock = -1,
    healed = -1,
    stirred = Infinity,
    dark = -1,
    told = 0
  const passed = (t: number, dt: number) => clock >= t && clock - dt < t
  function shade(f: number) {
    if (Math.abs(f - dark) < 0.02 && !(f === 1 && dark < 1) && !(f === 0 && dark > 0)) return
    if (dark < 0 && f === 0) return void (dark = 0)
    dark = f
    uniforms.night.value = 0.78 * f
    v.world.setLight?.(f ? mixed(f) : light)
  }
  // The sword lies across both its hands, later on the pad at the visitor's feet.
  function carry(time: number) {
    const { root: own, blade } = actors.host
    const grown = phase(clock, 0.95, 1.45)
    sword.count = clock > 0.95 ? 1 : 0
    sword.visible = sword.count > 0
    if (!sword.count) return
    own.updateMatrixWorld()
    const big = own.scale.x
    way.set(1, 0, 0).transformDirection(own.matrixWorld)
    at.copy(own.localToWorld(blade(1).position.clone()))
      .add(own.localToWorld(source.copy(blade(-1).position)))
      .multiplyScalar(0.5)
    const raft = actors.raft()
    source
      .set(0.1, 0.06, 0.86)
      .multiplyScalar(raft.size / pad)
      .applyAxisAngle(new T.Vector3(0, 1, 0), own.rotation.y)
    source.add(raft.at).setY(own.position.y + 0.045)
    const down = v.world.still ? 1 : phase(clock, laid - 0.75, laid)
    place.position.copy(at).lerp(source, down)
    place.position.y += 0.03 * (1 - down) * Math.sin(time * 3)
    // Its long axis along the hands, its edge up, and flat once it lies.
    place.rotation.set(0, own.rotation.y - 0.14 * down, 0)
    place.rotateZ(-Math.PI / 2)
    place.rotateY(-Math.PI / 2 + 1.35 * down)
    const s = big * 0.98
    place.scale.set(s, s * Math.max(0.02, grown), s)
    place.translateY(-0.25 * s)
    place.updateMatrix()
    sword.setMatrixAt(0, place.matrix)
    sword.instanceMatrix.needsUpdate = true
  }
  return {
    reset() {
      clock = healed = -1
      stirred = Infinity
      told = 0
      shade(0)
      heal(0, source)
      open(0)
      fly(0, 0, true)
      sword.count = 0
      sword.visible = false
    },
    begin() {
      if (clock >= 0) return
      clock = 0
      if (v.world.still) {
        clock = enough
        return
      }
      actors.gather()
      if (!v.view) v.world.inspect(thanks())
    },
    stir() {
      if (healed < 0 && !v.world.still) stirred = 0
      audio.play('leaf')
    },
    ready: () => clock >= enough,
    heal() {
      if (healed < 0) healed = 0
    },
    settle() {
      if (clock < 0) return
      clock = Math.max(clock, enough)
      healed = span
    },
    tick(dt: number) {
      stirred += dt
      if (clock < 0) return
      clock += dt
      if (passed(0.72, dt)) actors.actor.perform('offer')
      if (passed(1.0, dt)) audio.play('grow', 1)
      if (passed(laid - 0.08, dt)) audio.play('lay')
      if (healed < 0) return
      healed += dt
      for (const [k, t] of [0.5, 1.9, 3.4].entries())
        if (told === k && healed > t) {
          told++
          audio.play(k === 2 ? 'flutter' : 'heal', k)
        }
    },
    draw(time: number) {
      if (clock < 0) {
        const f = stirred < 1.6 ? Math.sin((Math.PI * stirred) / 1.6) : 0
        open(0.3 * f * f)
        return
      }
      carry(time)
      const t = v.world.still && healed >= 0 ? span : healed
      if (t < 0) return
      source.copy(actors.raft().at)
      heal(glide(clamp((t - 0.35) / 3.6, 0, 1)) * 0.6 + 0.4 * clamp((t - 0.35) / 3.6, 0, 1), source)
      shade(phase(t, 0.9, 4.9))
      open(phase(t, 2.1, 5.6))
      fly(t - 2.6, time, v.world.still)
    },
  }
}
