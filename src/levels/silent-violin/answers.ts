import * as T from 'three'
import { hz } from '../../world/isles/sound'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import { skyTime } from '../../world/materials'
import { brushed } from './coats'
import type { Voices } from './belly'
import type { Lagoon } from './sea'
import type { Moorings } from './moorings'
import { open } from './melody'

const pines: Record<string, [number, number]> = { 'pine-north': [4.62, -3.62], 'pine-south': [4.95, 3.5] }

// Whatever is touched on the island gives an answer, even where nothing can be
// done with it.
export function answers(
  v: Visit,
  violin: T.Group,
  { voice, mooring, lagoon }: { voice: Voices; mooring: Moorings; lagoon: Lagoon },
  play: Song['play'],
) {
  const p = new T.Vector3()
  const quiver = [0, 0, 0, 0]
  let plucked = 0
  // A knuckle on the wood. The ring of dust runs outwards from there.
  function knock(x: number, z: number, hard = 0.5) {
    if (v.world.still) return
    voice.knock.value.set(x, z, skyTime.value, hard)
  }
  function brush(x: number, z: number, hard: number) {
    violin.localToWorld(p.set(x, 0, z))
    brushed.value.set(p.x, p.z, skyTime.value, hard)
  }
  return {
    knock,
    quiver,
    reset() {
      quiver.fill(0)
      brushed.value.set(0, 0, -100, 0)
      voice.knock.value.set(0, 0, -100, 0)
      lagoon.reset()
      mooring.reset()
    },
    tick(dt: number) {
      for (let i = 0; i < 4; i++) quiver[i]! *= Math.exp(-1.9 * dt)
      mooring.tick(dt)
    },
    // Says whether the key belongs to something here. "at" is in the frame of
    // the violin, or undefined when it was reached from the keyboard.
    hit(key: string, at?: T.Vector3) {
      if (key in pines) {
        const [x, z] = pines[key]!
        brush(at?.x ?? x, at?.z ?? z, 1)
        play('leaf')
      } else if (key === 'coils') {
        // Every touch plucks the next of the four.
        const i = plucked++ % 4
        if (!v.world.still) quiver[i] = 1
        play('wire', hz(open[i]!))
      } else if (key === 'crack') {
        knock(at?.x ?? 3.1, at?.z ?? 8.1, 0.6)
        play('wood')
      } else if (key === 'landing' || key === 'nest' || key === 'lagoon') {
        const east = key === 'nest' || (key === 'lagoon' && (at?.x ?? 0) > 0)
        const [x, z] = at ? [at.x, at.z] : east ? [1.75, 0.9] : [-1.8, 1.8]
        lagoon.touch(x, z)
        if (key === 'nest') mooring.rock()
        play(key === 'landing' ? 'wood' : 'water')
        v.move(east ? 'right' : 'left')
      } else if (key === 'boat') {
        if (mooring.sail()) play('boat')
      } else if (key === 'hermit') {
        mooring.knock()
        play('tap')
      } else return false
      return true
    },
  }
}
