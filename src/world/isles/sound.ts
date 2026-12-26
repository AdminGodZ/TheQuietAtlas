import type { SoundEnvironment } from '../../sound'
import type { SceneAudio } from '../../audio/mix'
import type { Cue } from '../../audio/effects'
import type { Vector3 } from 'three'
import { clamp } from '../motion'

export const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
export type Song = Omit<ReturnType<typeof music>, 'mood'>

// Keep the listener relative to the island's principal sound source. An
// atlas miniature must never bind its actions to the active audio graph.
export function music([x, y, z]: [number, number, number]) {
  let scene: SceneAudio | undefined
  let pan = 0,
    near = 0.2,
    wind = 0,
    weather = 0,
    indoors = false
  const environment: SoundEnvironment = (_ctx, _out, _noise, stage) => {
    scene = stage
    scene.mood = weather
    scene.perspective(pan, near, wind, indoors)
    return () => {
      scene = undefined
    }
  }
  return {
    environment,
    play(kind: Cue, value = 0) {
      scene?.play(kind, value)
    },
    // Which of its own weathers an island has now, for the sounds far away.
    mood(kind: number) {
      weather = kind
      if (scene) scene.mood = kind
    },
    mix(eye: Vector3, target: Vector3, gust: number, inside: boolean) {
      const bearing = Math.atan2(eye.x - target.x, eye.z - target.z)
      pan = clamp(
        ((x - target.x) * Math.cos(bearing) - (z - target.z) * Math.sin(bearing)) * 0.127,
        -0.81,
        0.81,
      )
      near = clamp(6.78 / (1 + Math.hypot(eye.x - x, eye.y - y, eye.z - z)), 0.073, 1)
      wind = gust
      indoors = inside
      scene?.perspective(pan, near, wind, indoors)
    },
  }
}
