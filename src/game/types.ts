import type { WaveField } from '../physics/waves'
import type { Camera, Group, Texture, Vector3, WebGLRenderer } from 'three'
import type { Soundscape, SoundEnvironment } from '../sound'
import type { Hit } from '../world/view'

export type View = 'title' | 'atlas' | 'play'
export type CameraMove = 'tour' | 'orbit'

export interface Framing {
  target: [number, number, number]
  yaw: number
  pitch: number
  distance?: number
  flyover?: number
  panBounds?: [[number, number, number], [number, number, number]]
  width: number
  height: number
  // The camera stays with this target after it has arrived, wherever it moves.
  follow?: boolean
}

export interface Opening extends Framing {
  // A closer home for play when the full island dwarfs its puzzle.
  playView?: Framing
  // The same for a phone held upright, where a wide board leaves much of the
  // height to fill. See board.ts for when it is used.
  tallView?: Framing
  // And for a phone held sideways, which has hardly any height.
  lowView?: Framing
}

export interface WorldContext {
  root: Group
  lake: WaveField
  sound: Soundscape
  readonly still: boolean
  readonly software: boolean
  invalidate: (shadows?: boolean) => void
  setLight?: (setup: Lighting) => void
  ripple: (x: number, z: number) => void
  shake: () => void
  inspect: (view?: Framing) => void
  readonly camera: Vector3
  readonly target: Vector3
  checkpoint: (state: string, solved: boolean) => void
}

// Directional and ambient lights, plus the chromatic response of the
// surface and the air. Color constants in a level are sRGB.
export interface Lighting {
  extent?: number
  // How far shadows are moved off a surface. A wide island needs a little more.
  bias?: number
  key: [number, number, number, number, number]
  edge: [number, number, number, number, number]
  fill: [number, number]
  sky: [number, number, number]
  fog: [number, number]
  sea: [number, number, number]
  shafts: number
  shadows: number
  saturation: number
  // How far the finest ripples have died down, from 0 to 1. They tear the edges
  // of what the water mirrors.
  glassy?: number
}

// Something an island draws over its finished picture, with the depth at hand:
// colour is added, and alpha tells how much of the scene still shines through.
export interface Veil {
  texture: Texture
  draw: (
    renderer: WebGLRenderer,
    camera: Camera,
    depth: Texture,
    width: number,
    height: number,
  ) => boolean
}

export interface Island {
  framing?: Opening
  probe?: [number, number, number]
  light?: 'afternoon' | 'twilight' | 'autumn' | 'sunset' | 'morning' | Lighting
  cutaway?: { weight: number; previous: () => void; current: () => void }
  tour?: (seconds: number) => Framing | undefined
  orbit?: (seconds: number) => Framing
  maxDelta?: number
  ambience?: SoundEnvironment
  waterSound?: (point: Vector3) => void
  ownWeather?: boolean
  submerged?: boolean
  ownHorizon?: boolean
  // No drifting motes, where they could be taken for something that matters.
  clearAir?: boolean
  optics?: { bloom: number; defocus: number; haze: number; vignette?: number; veil?: Veil }
  dragNormal?: (key: string) => Vector3
  constrainCamera?: (eye: Vector3, target: Vector3) => void
  overview?: () => void
  dispose?: () => void
  // Positions of the three ghost reflections for levels that use them.
  reflections?: [number, number, number]
  open: (state: string) => void
  animate: (time: number, dt: number) => void
  hit: (key: string, point: Vector3) => void
  drag: (hit: Hit, dx: number, dy: number) => boolean
  // A finger has come down on something. It may lift again, move, or stay there.
  press?: (hit: Hit) => void
  release?: (over?: () => Hit | undefined) => void
  focus?: (key: string, visible: boolean) => void
  // A mouse pointer or the keyboard rests on something without using it, or a finger
  // is held on it. The key is empty when it leaves.
  notice?: (key: string, point: Vector3, held?: boolean) => void
  // A finger rests on something. Whoever answers true takes it, and it is no touch any more.
  rest?: (key: string, point: Vector3) => boolean
  // An island may answer to a key before the camera does.
  key?: (code: string) => boolean
}

// Work that hands control back between its steps, so that the page can draw a
// frame while an island is being built.
export type Steps<T> = Generator<void, T, void>
export type Builder = (context: WorldContext) => Island | Steps<Island>

export interface World {
  id: string
  name: string
  load: () => Promise<Builder>
}

export interface Level extends World {
  views?: { id: string; label: string }[]
  upgrade?: (state: string) => string
  // A long island can start over without giving up what it has already granted.
  restart?: (state: string) => string
  valid: (state: string) => boolean
  solved: (state: string) => boolean
  controls: (
    state: string,
  ) => { id: string; label: string; pressed?: boolean; description?: string }[]
}
