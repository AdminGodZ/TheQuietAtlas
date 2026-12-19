import type { Group, Vector3 } from 'three'
import type { Soundscape } from '../sound'
import type { Hit } from '../world/view'

export type View = 'title' | 'atlas' | 'play'

export interface WorldContext {
  root: Group
  sound: Soundscape
  readonly still: boolean
  invalidate: (shadows?: boolean) => void
  ripple: (x: number, z: number) => void
  shake: () => void
  checkpoint: (state: string, solved: boolean) => void
}

export interface Island {
  // Positions of the three ghost reflections for levels that use them.
  reflections?: [number, number, number]
  open: (state: string) => void
  animate: (time: number, dt: number) => void
  hit: (key: string, point: Vector3) => void
  drag: (hit: Hit, dx: number, dy: number) => boolean
  focus?: (key: string, visible: boolean) => void
}

export type Builder = (context: WorldContext) => Island

export interface World {
  id: string
  name: string
  load: () => Promise<Builder>
}

export interface Level extends World {
  valid: (state: string) => boolean
  solved: (state: string) => boolean
  controls: (state: string) => { id: string; label: string; pressed?: boolean }[]
}
